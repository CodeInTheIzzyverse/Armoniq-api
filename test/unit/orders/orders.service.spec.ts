import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
	BadRequestException,
	ForbiddenException,
	NotFoundException,
} from '@nestjs/common';
import { OrdersService } from '../../../src/services/orders.service';
import { OrderRepository } from '../../../src/repositories/order.repository';
import { CartService } from '../../../src/services/cart.service';
import { ProductRepository } from '../../../src/repositories/product.repository';
import { AddressRepository } from '../../../src/repositories/address.repository';
import {
	OrderStatus,
	PaymentMethod,
	PaymentStatus,
	UserRole,
} from '../../../src/enums';
import { OrderModel } from '../../../src/models/order.model';
import { ProductModel } from '../../../src/models/product.model';

describe('OrdersService', () => {
	let service: OrdersService;
	let orderRepository: {
		create: ReturnType<typeof vi.fn>;
		findById: ReturnType<typeof vi.fn>;
		findAll: ReturnType<typeof vi.fn>;
		update: ReturnType<typeof vi.fn>;
	};
	let cartService: {
		validateCart: ReturnType<typeof vi.fn>;
		clearCart: ReturnType<typeof vi.fn>;
	};
	let productRepository: {
		findById: ReturnType<typeof vi.fn>;
		update: ReturnType<typeof vi.fn>;
	};
	let addressRepository: {
		findById: ReturnType<typeof vi.fn>;
	};

	const mockUserId = '507f1f77bcf86cd799439099';
	const mockOrderId = '507f1f77bcf86cd799439088';
	const mockProductId = '507f1f77bcf86cd799439011';
	const mockAddressId = '507f1f77bcf86cd799439022';

	const mockProduct: ProductModel = {
		id: mockProductId,
		name: 'Fender Jazz Bass',
		slug: 'fender-jazz-bass',
		price: 1350,
		stock: 5,
		images: [{ url: 'https://bass.jpg', publicId: 'b1', order: 0 }],
		categoryId: '507f1f77bcf86cd799439033',
		rating: 4.9,
		reviewCount: 8,
		isFeatured: true,
		isActive: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockAddress = {
		id: mockAddressId,
		userId: mockUserId,
		name: 'Home Studio',
		address: 'Calle 100 #15-20',
		city: 'Bogotá',
		state: 'Cundinamarca',
		country: 'Colombia',
		postalCode: '110221',
		isDefault: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockOrder: OrderModel = {
		id: mockOrderId,
		userId: mockUserId,
		items: [
			{
				productId: mockProductId,
				name: 'Fender Jazz Bass',
				price: 1350,
				quantity: 2,
				image: 'https://bass.jpg',
				subtotal: 2700,
			},
		],
		subtotal: 2700,
		shippingCost: 0,
		total: 2700,
		status: OrderStatus.PENDING,
		paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
		paymentStatus: PaymentStatus.PENDING,
		shippingAddress: {
			name: 'Home Studio',
			address: 'Calle 100 #15-20',
			city: 'Bogotá',
			state: 'Cundinamarca',
			country: 'Colombia',
		},
		customer: {
			id: mockUserId,
			firstName: 'Marcus',
			lastName: 'Miller',
			email: 'marcus@bass.com',
		},
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(() => {
		orderRepository = {
			create: vi.fn(),
			findById: vi.fn(),
			findAll: vi.fn(),
			update: vi.fn(),
		};
		cartService = {
			validateCart: vi.fn(),
			clearCart: vi.fn(),
		};
		productRepository = {
			findById: vi.fn(),
			update: vi.fn(),
		};
		addressRepository = {
			findById: vi.fn(),
		};

		service = new OrdersService(
			orderRepository as unknown as OrderRepository,
			cartService as unknown as CartService,
			productRepository as unknown as ProductRepository,
			addressRepository as unknown as AddressRepository,
		);
	});

	describe('createOrder', () => {
		it('should throw BadRequestException if neither addressId nor address object provided', async () => {
			await expect(
				service.createOrder(mockUserId, {
					paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
				}),
			).rejects.toThrow(BadRequestException);
		});

		it('should throw BadRequestException if shippingAddressId does not belong to user', async () => {
			addressRepository.findById.mockResolvedValue({
				...mockAddress,
				userId: 'another-user',
			});

			await expect(
				service.createOrder(mockUserId, {
					shippingAddressId: mockAddressId,
					paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
				}),
			).rejects.toThrow(BadRequestException);
		});

		it('should throw BadRequestException if cart validation fails', async () => {
			addressRepository.findById.mockResolvedValue(mockAddress);
			cartService.validateCart.mockResolvedValue({
				isValid: false,
				issues: [{ message: 'Product out of stock' }],
				cart: { items: [] },
			});

			await expect(
				service.createOrder(mockUserId, {
					shippingAddressId: mockAddressId,
					paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
				}),
			).rejects.toThrow(BadRequestException);
		});

		it('should throw BadRequestException if cart has no items', async () => {
			addressRepository.findById.mockResolvedValue(mockAddress);
			cartService.validateCart.mockResolvedValue({
				isValid: true,
				issues: [],
				cart: { items: [], subtotal: 0 },
			});

			await expect(
				service.createOrder(mockUserId, {
					shippingAddressId: mockAddressId,
					paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
				}),
			).rejects.toThrow(BadRequestException);
		});

		it('should throw BadRequestException if product stock is insufficient', async () => {
			addressRepository.findById.mockResolvedValue(mockAddress);
			cartService.validateCart.mockResolvedValue({
				isValid: true,
				issues: [],
				cart: {
					items: [
						{
							productId: mockProductId,
							name: 'Fender Jazz Bass',
							quantity: 10,
							price: 1350,
							subtotal: 13500,
						},
					],
					subtotal: 13500,
				},
			});
			productRepository.findById.mockResolvedValue({
				...mockProduct,
				stock: 2,
			});

			await expect(
				service.createOrder(mockUserId, {
					shippingAddressId: mockAddressId,
					paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
				}),
			).rejects.toThrow(BadRequestException);
		});

		it('should create order, decrement product stock, clear cart and return order response', async () => {
			addressRepository.findById.mockResolvedValue(mockAddress);
			cartService.validateCart.mockResolvedValue({
				isValid: true,
				issues: [],
				cart: {
					items: [
						{
							productId: mockProductId,
							name: 'Fender Jazz Bass',
							quantity: 2,
							price: 1350,
							subtotal: 2700,
						},
					],
					subtotal: 2700,
				},
			});
			productRepository.findById.mockResolvedValue(mockProduct);
			orderRepository.create.mockResolvedValue(mockOrder);
			orderRepository.findById.mockResolvedValue(mockOrder);

			const result = await service.createOrder(mockUserId, {
				shippingAddressId: mockAddressId,
				paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
				notes: 'Leave at front desk',
			});

			expect(result).toBeDefined();
			expect(result.id).toBe(mockOrderId);
			expect(productRepository.update).toHaveBeenCalledWith(
				mockProductId,
				{ stock: 3 },
			);
			expect(cartService.clearCart).toHaveBeenCalledWith(mockUserId);
		});

		it('should accept inline shippingAddress object', async () => {
			cartService.validateCart.mockResolvedValue({
				isValid: true,
				issues: [],
				cart: {
					items: [
						{
							productId: mockProductId,
							name: 'Fender Jazz Bass',
							quantity: 1,
							price: 1350,
							subtotal: 1350,
						},
					],
					subtotal: 1350,
				},
			});
			productRepository.findById.mockResolvedValue(mockProduct);
			orderRepository.create.mockResolvedValue(mockOrder);
			orderRepository.findById.mockResolvedValue(mockOrder);

			const result = await service.createOrder(mockUserId, {
				shippingAddress: {
					name: 'Direct delivery',
					address: 'Carrera 7 #72-10',
					city: 'Bogotá',
					state: 'Cundinamarca',
					country: 'Colombia',
				},
				paymentMethod: PaymentMethod.WOMPI,
			});

			expect(result).toBeDefined();
			expect(orderRepository.create).toHaveBeenCalled();
		});
	});

	describe('getOrderById', () => {
		it('should throw NotFoundException if order does not exist', async () => {
			orderRepository.findById.mockResolvedValue(null);

			await expect(
				service.getOrderById(mockOrderId, mockUserId, UserRole.CLIENT),
			).rejects.toThrow(NotFoundException);
		});

		it('should throw ForbiddenException if order belongs to another user and caller is not admin', async () => {
			orderRepository.findById.mockResolvedValue({
				...mockOrder,
				userId: 'another-user',
			});

			await expect(
				service.getOrderById(mockOrderId, mockUserId, UserRole.CLIENT),
			).rejects.toThrow(ForbiddenException);
		});

		it('should allow customer to get their own order', async () => {
			orderRepository.findById.mockResolvedValue(mockOrder);

			const result = await service.getOrderById(
				mockOrderId,
				mockUserId,
				UserRole.CLIENT,
			);
			expect(result.id).toBe(mockOrderId);
		});

		it('should allow admin to get any customer order', async () => {
			orderRepository.findById.mockResolvedValue({
				...mockOrder,
				userId: 'another-user',
			});

			const result = await service.getOrderById(
				mockOrderId,
				'admin-id',
				UserRole.ADMIN,
			);
			expect(result.id).toBe(mockOrderId);
		});
	});

	describe('getCustomerOrders', () => {
		it('should return paginated customer orders', async () => {
			orderRepository.findAll.mockResolvedValue({
				items: [mockOrder],
				total: 1,
			});

			const result = await service.getCustomerOrders(mockUserId, {
				page: 1,
				limit: 10,
				sortBy: 'createdAt',
				sortOrder: 'desc',
			});

			expect(result.data).toHaveLength(1);
			expect(result.meta.total).toBe(1);
			expect(result.meta.pages).toBe(1);
		});
	});

	describe('getAdminOrders', () => {
		it('should return paginated orders for admin', async () => {
			orderRepository.findAll.mockResolvedValue({
				items: [mockOrder],
				total: 1,
			});

			const result = await service.getAdminOrders({
				page: 1,
				limit: 10,
				status: OrderStatus.PENDING,
				sortBy: 'createdAt',
				sortOrder: 'desc',
			});

			expect(result.data).toHaveLength(1);
			expect(result.meta.total).toBe(1);
		});
	});

	describe('updateStatus', () => {
		it('should throw NotFoundException if order not found', async () => {
			orderRepository.findById.mockResolvedValue(null);

			await expect(
				service.updateStatus(mockOrderId, {
					status: OrderStatus.CONFIRMED,
				}),
			).rejects.toThrow(NotFoundException);
		});

		it('should throw BadRequestException on invalid status transition', async () => {
			orderRepository.findById.mockResolvedValue({
				...mockOrder,
				status: OrderStatus.PENDING,
			});

			// PENDING cannot jump directly to DELIVERED
			await expect(
				service.updateStatus(mockOrderId, {
					status: OrderStatus.DELIVERED,
				}),
			).rejects.toThrow(BadRequestException);
		});

		it('should transition to CANCELLED and restore inventory', async () => {
			orderRepository.findById.mockResolvedValue({
				...mockOrder,
				status: OrderStatus.CONFIRMED,
			});
			productRepository.findById.mockResolvedValue(mockProduct);
			orderRepository.update.mockResolvedValue({
				...mockOrder,
				status: OrderStatus.CANCELLED,
				cancelledReason: 'Out of area',
			});

			const result = await service.updateStatus(mockOrderId, {
				status: OrderStatus.CANCELLED,
				notes: 'Out of area',
			});

			expect(result.status).toBe(OrderStatus.CANCELLED);
			expect(productRepository.update).toHaveBeenCalledWith(
				mockProductId,
				{
					stock: mockProduct.stock + 2,
				},
			);
		});

		it('should transition to DELIVERED and mark COD as COMPLETED', async () => {
			orderRepository.findById.mockResolvedValue({
				...mockOrder,
				status: OrderStatus.SHIPPED,
				paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
				paymentStatus: PaymentStatus.PENDING,
			});
			orderRepository.update.mockResolvedValue({
				...mockOrder,
				status: OrderStatus.DELIVERED,
				paymentStatus: PaymentStatus.COMPLETED,
			});

			const result = await service.updateStatus(mockOrderId, {
				status: OrderStatus.DELIVERED,
			});

			expect(result.status).toBe(OrderStatus.DELIVERED);
			expect(orderRepository.update).toHaveBeenCalledWith(
				mockOrderId,
				expect.objectContaining({
					paymentStatus: PaymentStatus.COMPLETED,
				}),
			);
		});
	});

	describe('cancelOrder', () => {
		it('should throw NotFoundException if order does not exist', async () => {
			orderRepository.findById.mockResolvedValue(null);

			await expect(
				service.cancelOrder(mockOrderId, mockUserId, {}),
			).rejects.toThrow(NotFoundException);
		});

		it('should throw ForbiddenException if order belongs to another user', async () => {
			orderRepository.findById.mockResolvedValue({
				...mockOrder,
				userId: 'another-user',
			});

			await expect(
				service.cancelOrder(
					mockOrderId,
					mockUserId,
					{},
					UserRole.CLIENT,
				),
			).rejects.toThrow(ForbiddenException);
		});

		it('should throw BadRequestException if customer tries to cancel processed or shipped order', async () => {
			orderRepository.findById.mockResolvedValue({
				...mockOrder,
				status: OrderStatus.SHIPPED,
			});

			await expect(
				service.cancelOrder(
					mockOrderId,
					mockUserId,
					{},
					UserRole.CLIENT,
				),
			).rejects.toThrow(BadRequestException);
		});

		it('should cancel pending order, restore inventory and set reason', async () => {
			orderRepository.findById.mockResolvedValue(mockOrder);
			productRepository.findById.mockResolvedValue(mockProduct);
			orderRepository.update.mockResolvedValue({
				...mockOrder,
				status: OrderStatus.CANCELLED,
				cancelledReason: 'Customer request',
			});

			const result = await service.cancelOrder(
				mockOrderId,
				mockUserId,
				{ reason: 'Customer request' },
				UserRole.CLIENT,
			);

			expect(result.status).toBe(OrderStatus.CANCELLED);
			expect(productRepository.update).toHaveBeenCalledWith(
				mockProductId,
				{
					stock: mockProduct.stock + 2,
				},
			);
		});
	});

	describe('updateTracking', () => {
		it('should throw NotFoundException if order not found', async () => {
			orderRepository.findById.mockResolvedValue(null);

			await expect(
				service.updateTracking(mockOrderId, {
					trackingNumber: 'TRK-123',
				}),
			).rejects.toThrow(NotFoundException);
		});

		it('should update tracking without status change when order is already DELIVERED', async () => {
			orderRepository.findById.mockResolvedValue({
				...mockOrder,
				status: OrderStatus.DELIVERED,
				customer: undefined,
			});
			orderRepository.update.mockResolvedValue({
				...mockOrder,
				status: OrderStatus.DELIVERED,
				trackingNumber: 'TRK-999',
				customer: undefined,
			});

			const result = await service.updateTracking(mockOrderId, {
				trackingNumber: 'TRK-999',
			});

			expect(result.trackingNumber).toBe('TRK-999');
			expect(result.customer).toBeUndefined();
		});

		it('should handle inventory restoration when a product is not found in database', async () => {
			orderRepository.findById.mockResolvedValue(mockOrder);
			productRepository.findById.mockResolvedValue(null);
			orderRepository.update.mockResolvedValue({
				...mockOrder,
				status: OrderStatus.CANCELLED,
			});

			const result = await service.cancelOrder(
				mockOrderId,
				mockUserId,
				{},
				UserRole.ADMIN,
			);

			expect(result.status).toBe(OrderStatus.CANCELLED);
			expect(productRepository.update).not.toHaveBeenCalled();
		});
	});
});
