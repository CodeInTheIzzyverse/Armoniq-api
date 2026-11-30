import {
	BadRequestException,
	ForbiddenException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { OrderStatus, PaymentMethod, PaymentStatus, UserRole } from '../enums';
import {
	CancelOrderDto,
	CreateOrderDto,
	OrderResponseDto,
	OrdersQueryDto,
	UpdateOrderStatusDto,
	UpdateOrderTrackingDto,
} from '../dto/orders';
import { PaginatedResponseDto } from '../dto/paginated-response.dto';
import {
	AddressSnapshotModel,
	OrderItemModel,
	OrderModel,
} from '../models/order.model';
import { OrderRepository } from '../repositories/order.repository';
import { CartService } from './cart.service';
import { ProductRepository } from '../repositories/product.repository';
import { AddressRepository } from '../repositories/address.repository';

@Injectable()
export class OrdersService {
	private readonly allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
		[OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
		[OrderStatus.CONFIRMED]: [
			OrderStatus.PROCESSING,
			OrderStatus.CANCELLED,
		],
		[OrderStatus.PROCESSING]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
		[OrderStatus.SHIPPED]: [OrderStatus.DELIVERED, OrderStatus.CANCELLED],
		[OrderStatus.DELIVERED]: [],
		[OrderStatus.CANCELLED]: [],
	};

	constructor(
		private readonly orderRepository: OrderRepository,
		private readonly cartService: CartService,
		private readonly productRepository: ProductRepository,
		private readonly addressRepository: AddressRepository,
	) {}

	async createOrder(
		userId: string,
		dto: CreateOrderDto,
	): Promise<OrderResponseDto> {
		const shippingAddress = await this.resolveShippingAddress(userId, dto);

		const cartValidation = await this.cartService.validateCart(userId);
		if (!cartValidation.isValid) {
			const errorMessages = cartValidation.issues
				.map((issue) => issue.message)
				.join('; ');
			throw new BadRequestException(
				`Cannot create order: Cart validation failed. ${errorMessages}`,
			);
		}

		const cart = cartValidation.cart;
		if (!cart.items || cart.items.length === 0) {
			throw new BadRequestException(
				'Cannot create order with an empty cart',
			);
		}

		for (const item of cart.items) {
			const product = await this.productRepository.findById(
				item.productId,
			);
			if (!product || product.stock < item.quantity) {
				throw new BadRequestException(
					`Insufficient stock for product "${item.name}". Available: ${product?.stock ?? 0}, requested: ${item.quantity}`,
				);
			}
		}

		for (const item of cart.items) {
			const product = await this.productRepository.findById(
				item.productId,
			);
			if (product) {
				await this.productRepository.update(product.id, {
					stock: product.stock - item.quantity,
				});
			}
		}

		const orderItems: OrderItemModel[] = cart.items.map((item) => ({
			productId: item.productId,
			name: item.name,
			price: item.price,
			quantity: item.quantity,
			image: item.image,
			subtotal: item.subtotal,
		}));

		const subtotal = cart.subtotal;
		const shippingCost = 0;
		const total = Math.round((subtotal + shippingCost) * 100) / 100;

		const order = await this.orderRepository.create({
			userId,
			items: orderItems,
			subtotal,
			shippingCost,
			total,
			status: OrderStatus.PENDING,
			paymentMethod: dto.paymentMethod,
			paymentStatus: PaymentStatus.PENDING,
			shippingAddress,
			notes: dto.notes,
		});

		await this.cartService.clearCart(userId);

		const populatedOrder = await this.orderRepository.findById(order.id);
		return this.mapToResponseDto(populatedOrder ?? order);
	}

	async getOrderById(
		orderId: string,
		userId: string,
		role?: UserRole,
	): Promise<OrderResponseDto> {
		const order = await this.orderRepository.findById(orderId);
		if (!order) {
			throw new NotFoundException(`Order with ID "${orderId}" not found`);
		}

		if (order.userId !== userId && role !== UserRole.ADMIN) {
			throw new ForbiddenException(
				'You do not have permission to view this order',
			);
		}

		return this.mapToResponseDto(order);
	}

	async getCustomerOrders(
		userId: string,
		query: OrdersQueryDto,
	): Promise<PaginatedResponseDto<OrderResponseDto>> {
		const {
			page = 1,
			limit = 10,
			status,
			paymentStatus,
			paymentMethod,
			search,
			sortBy,
			sortOrder,
		} = query;

		const { items, total } = await this.orderRepository.findAll(
			{
				userId,
				status,
				paymentStatus,
				paymentMethod,
				search,
			},
			page,
			limit,
			sortBy,
			sortOrder,
		);

		const pages = Math.ceil(total / limit) || 1;

		return {
			data: items.map((item) => this.mapToResponseDto(item)),
			meta: {
				total,
				page,
				limit,
				pages,
				hasNextPage: page < pages,
				hasPreviousPage: page > 1,
			},
		};
	}

	async getAdminOrders(
		query: OrdersQueryDto,
	): Promise<PaginatedResponseDto<OrderResponseDto>> {
		const {
			page = 1,
			limit = 10,
			status,
			paymentStatus,
			paymentMethod,
			userId,
			search,
			sortBy,
			sortOrder,
		} = query;

		const { items, total } = await this.orderRepository.findAll(
			{
				userId,
				status,
				paymentStatus,
				paymentMethod,
				search,
			},
			page,
			limit,
			sortBy,
			sortOrder,
		);

		const pages = Math.ceil(total / limit) || 1;

		return {
			data: items.map((item) => this.mapToResponseDto(item)),
			meta: {
				total,
				page,
				limit,
				pages,
				hasNextPage: page < pages,
				hasPreviousPage: page > 1,
			},
		};
	}

	async updateStatus(
		orderId: string,
		dto: UpdateOrderStatusDto,
	): Promise<OrderResponseDto> {
		const order = await this.orderRepository.findById(orderId);
		if (!order) {
			throw new NotFoundException(`Order with ID "${orderId}" not found`);
		}

		this.validateStatusTransition(order.status, dto.status);

		const updateData: Partial<OrderModel> = {
			status: dto.status,
		};

		if (dto.notes) {
			updateData.notes = dto.notes;
		}

		if (dto.status === OrderStatus.CANCELLED) {
			await this.restoreOrderInventory(order);
			updateData.cancelledReason =
				dto.notes ?? 'Cancelled by administrator';
		}

		if (
			dto.status === OrderStatus.DELIVERED &&
			order.paymentMethod === PaymentMethod.CASH_ON_DELIVERY &&
			order.paymentStatus === PaymentStatus.PENDING
		) {
			updateData.paymentStatus = PaymentStatus.COMPLETED;
		}

		const updated = await this.orderRepository.update(orderId, updateData);
		return this.mapToResponseDto(updated ?? order);
	}

	async cancelOrder(
		orderId: string,
		userId: string,
		dto: CancelOrderDto,
		role?: UserRole,
	): Promise<OrderResponseDto> {
		const order = await this.orderRepository.findById(orderId);
		if (!order) {
			throw new NotFoundException(`Order with ID "${orderId}" not found`);
		}

		if (order.userId !== userId && role !== UserRole.ADMIN) {
			throw new ForbiddenException(
				'You cannot cancel another customer order',
			);
		}

		if (
			role !== UserRole.ADMIN &&
			order.status !== OrderStatus.PENDING &&
			order.status !== OrderStatus.CONFIRMED
		) {
			throw new BadRequestException(
				`Order cannot be cancelled in "${order.status}" status. Only PENDING or CONFIRMED orders may be cancelled by customer.`,
			);
		}

		this.validateStatusTransition(order.status, OrderStatus.CANCELLED);

		await this.restoreOrderInventory(order);

		const reason = dto.reason ?? 'Cancelled by customer';
		const updated = await this.orderRepository.update(orderId, {
			status: OrderStatus.CANCELLED,
			cancelledReason: reason,
		});

		return this.mapToResponseDto(updated ?? order);
	}

	async updateTracking(
		orderId: string,
		dto: UpdateOrderTrackingDto,
	): Promise<OrderResponseDto> {
		const order = await this.orderRepository.findById(orderId);
		if (!order) {
			throw new NotFoundException(`Order with ID "${orderId}" not found`);
		}

		const updateData: Partial<OrderModel> = {
			trackingNumber: dto.trackingNumber,
			shippingCarrier: dto.shippingCarrier,
		};

		if (
			order.status === OrderStatus.CONFIRMED ||
			order.status === OrderStatus.PROCESSING
		) {
			updateData.status = OrderStatus.SHIPPED;
		}

		const updated = await this.orderRepository.update(orderId, updateData);
		return this.mapToResponseDto(updated ?? order);
	}

	private validateStatusTransition(
		currentStatus: OrderStatus,
		newStatus: OrderStatus,
	): void {
		const allowed = this.allowedTransitions[currentStatus] ?? [];
		if (!allowed.includes(newStatus)) {
			throw new BadRequestException(
				`Invalid order status transition from "${currentStatus}" to "${newStatus}". Allowed transitions: [${allowed.join(', ')}]`,
			);
		}
	}

	private async restoreOrderInventory(order: OrderModel): Promise<void> {
		for (const item of order.items) {
			const product = await this.productRepository.findById(
				item.productId,
			);
			if (product) {
				await this.productRepository.update(product.id, {
					stock: product.stock + item.quantity,
				});
			}
		}
	}

	private async resolveShippingAddress(
		userId: string,
		dto: CreateOrderDto,
	): Promise<AddressSnapshotModel> {
		if (dto.shippingAddressId) {
			const address = await this.addressRepository.findById(
				dto.shippingAddressId,
			);
			if (!address || address.userId !== userId) {
				throw new BadRequestException(
					`Shipping address with ID "${dto.shippingAddressId}" not found or does not belong to you`,
				);
			}

			return {
				name: address.name,
				address: address.address,
				details: address.details,
				city: address.city,
				state: address.state,
				country: address.country,
				postalCode: address.postalCode,
				latitude: address.latitude,
				longitude: address.longitude,
			};
		}

		if (dto.shippingAddress) {
			return {
				name: dto.shippingAddress.name,
				address: dto.shippingAddress.address,
				details: dto.shippingAddress.details,
				city: dto.shippingAddress.city,
				state: dto.shippingAddress.state,
				country: dto.shippingAddress.country,
				postalCode: dto.shippingAddress.postalCode,
				latitude: dto.shippingAddress.latitude,
				longitude: dto.shippingAddress.longitude,
			};
		}

		throw new BadRequestException(
			'Either shippingAddressId or shippingAddress object must be provided',
		);
	}

	private mapToResponseDto(order: OrderModel): OrderResponseDto {
		return {
			id: order.id,
			userId: order.userId,
			customer: order.customer
				? {
						id: order.customer.id,
						firstName: order.customer.firstName,
						lastName: order.customer.lastName,
						email: order.customer.email,
						phone: order.customer.phone,
					}
				: undefined,
			items: order.items.map((item) => ({
				productId: item.productId,
				name: item.name,
				price: item.price,
				quantity: item.quantity,
				image: item.image,
				subtotal: item.subtotal,
			})),
			subtotal: order.subtotal,
			shippingCost: order.shippingCost,
			total: order.total,
			status: order.status,
			paymentMethod: order.paymentMethod,
			paymentStatus: order.paymentStatus,
			shippingAddress: {
				name: order.shippingAddress.name,
				address: order.shippingAddress.address,
				details: order.shippingAddress.details,
				city: order.shippingAddress.city,
				state: order.shippingAddress.state,
				country: order.shippingAddress.country,
				postalCode: order.shippingAddress.postalCode,
				latitude: order.shippingAddress.latitude,
				longitude: order.shippingAddress.longitude,
			},
			trackingNumber: order.trackingNumber,
			shippingCarrier: order.shippingCarrier,
			notes: order.notes,
			cancelledReason: order.cancelledReason,
			createdAt: order.createdAt,
			updatedAt: order.updatedAt,
		};
	}
}
