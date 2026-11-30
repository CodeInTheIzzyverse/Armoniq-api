import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OrdersController } from '../../../src/controllers/orders.controller';
import { OrdersService } from '../../../src/services/orders.service';
import {
	OrderStatus,
	PaymentMethod,
	PaymentStatus,
	UserRole,
} from '../../../src/enums';

describe('OrdersController', () => {
	let controller: OrdersController;
	let ordersService: {
		createOrder: ReturnType<typeof vi.fn>;
		getCustomerOrders: ReturnType<typeof vi.fn>;
		getAdminOrders: ReturnType<typeof vi.fn>;
		getOrderById: ReturnType<typeof vi.fn>;
		cancelOrder: ReturnType<typeof vi.fn>;
		updateStatus: ReturnType<typeof vi.fn>;
		updateTracking: ReturnType<typeof vi.fn>;
	};

	const mockUserId = '507f1f77bcf86cd799439099';
	const mockOrderId = '507f1f77bcf86cd799439088';

	const mockOrderResponse = {
		id: mockOrderId,
		userId: mockUserId,
		items: [],
		subtotal: 100,
		shippingCost: 0,
		total: 100,
		status: OrderStatus.PENDING,
		paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
		paymentStatus: PaymentStatus.PENDING,
		shippingAddress: {
			name: 'Home',
			address: 'Calle 100',
			city: 'Bogotá',
			state: 'Cundinamarca',
			country: 'Colombia',
		},
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(() => {
		ordersService = {
			createOrder: vi.fn(),
			getCustomerOrders: vi.fn(),
			getAdminOrders: vi.fn(),
			getOrderById: vi.fn(),
			cancelOrder: vi.fn(),
			updateStatus: vi.fn(),
			updateTracking: vi.fn(),
		};

		controller = new OrdersController(
			ordersService as unknown as OrdersService,
		);
	});

	describe('createOrder', () => {
		it('should create order and return response', async () => {
			ordersService.createOrder.mockResolvedValue(mockOrderResponse);

			const dto = {
				shippingAddressId: '507f1f77bcf86cd799439022',
				paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
			};
			const result = await controller.createOrder(mockUserId, dto);

			expect(result).toEqual(mockOrderResponse);
			expect(ordersService.createOrder).toHaveBeenCalledWith(
				mockUserId,
				dto,
			);
		});
	});

	describe('getMyOrders', () => {
		it('should return customer orders', async () => {
			const mockPaginated = {
				data: [mockOrderResponse],
				meta: {
					total: 1,
					page: 1,
					limit: 10,
					pages: 1,
					hasNextPage: false,
					hasPreviousPage: false,
				},
			};
			ordersService.getCustomerOrders.mockResolvedValue(mockPaginated);

			const query = {
				page: 1,
				limit: 10,
				sortBy: 'createdAt' as const,
				sortOrder: 'desc' as const,
			};
			const result = await controller.getMyOrders(mockUserId, query);

			expect(result).toEqual(mockPaginated);
			expect(ordersService.getCustomerOrders).toHaveBeenCalledWith(
				mockUserId,
				query,
			);
		});
	});

	describe('getAdminOrders', () => {
		it('should return admin orders', async () => {
			const mockPaginated = {
				data: [mockOrderResponse],
				meta: {
					total: 1,
					page: 1,
					limit: 10,
					pages: 1,
					hasNextPage: false,
					hasPreviousPage: false,
				},
			};
			ordersService.getAdminOrders.mockResolvedValue(mockPaginated);

			const query = {
				page: 1,
				limit: 10,
				sortBy: 'createdAt' as const,
				sortOrder: 'desc' as const,
			};
			const result = await controller.getAdminOrders(query);

			expect(result).toEqual(mockPaginated);
			expect(ordersService.getAdminOrders).toHaveBeenCalledWith(query);
		});
	});

	describe('getOrderById', () => {
		it('should return order details by id', async () => {
			ordersService.getOrderById.mockResolvedValue(mockOrderResponse);

			const result = await controller.getOrderById(
				mockOrderId,
				mockUserId,
				UserRole.CLIENT,
			);

			expect(result).toEqual(mockOrderResponse);
			expect(ordersService.getOrderById).toHaveBeenCalledWith(
				mockOrderId,
				mockUserId,
				UserRole.CLIENT,
			);
		});
	});

	describe('cancelOrder', () => {
		it('should cancel order and return updated order', async () => {
			ordersService.cancelOrder.mockResolvedValue({
				...mockOrderResponse,
				status: OrderStatus.CANCELLED,
			});

			const dto = { reason: 'Changed mind' };
			const result = await controller.cancelOrder(
				mockOrderId,
				mockUserId,
				UserRole.CLIENT,
				dto,
			);

			expect(result.status).toBe(OrderStatus.CANCELLED);
			expect(ordersService.cancelOrder).toHaveBeenCalledWith(
				mockOrderId,
				mockUserId,
				dto,
				UserRole.CLIENT,
			);
		});
	});

	describe('updateStatus', () => {
		it('should update status and return response', async () => {
			ordersService.updateStatus.mockResolvedValue({
				...mockOrderResponse,
				status: OrderStatus.PROCESSING,
			});

			const dto = { status: OrderStatus.PROCESSING };
			const result = await controller.updateStatus(mockOrderId, dto);

			expect(result.status).toBe(OrderStatus.PROCESSING);
			expect(ordersService.updateStatus).toHaveBeenCalledWith(
				mockOrderId,
				dto,
			);
		});
	});

	describe('updateTracking', () => {
		it('should update tracking and return response', async () => {
			ordersService.updateTracking.mockResolvedValue({
				...mockOrderResponse,
				trackingNumber: 'TRK-12345',
				shippingCarrier: 'DHL',
			});

			const dto = { trackingNumber: 'TRK-12345', shippingCarrier: 'DHL' };
			const result = await controller.updateTracking(mockOrderId, dto);

			expect(result.trackingNumber).toBe('TRK-12345');
			expect(ordersService.updateTracking).toHaveBeenCalledWith(
				mockOrderId,
				dto,
			);
		});
	});
});
