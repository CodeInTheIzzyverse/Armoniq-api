import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { OrderRepository } from '../../../src/repositories/order.repository';
import { Order } from '../../../src/database/schemas/order.schema';
import { OrderStatus, PaymentMethod, PaymentStatus } from '../../../src/enums';

describe('OrderRepository', () => {
	let repository: OrderRepository;

	const mockUserId = new Types.ObjectId().toString();
	const mockOrderId = new Types.ObjectId().toString();
	const mockProductId = new Types.ObjectId().toString();

	const mockOrderDoc = {
		_id: mockOrderId,
		userId: {
			_id: mockUserId,
			firstName: 'Carlos',
			lastName: 'Santana',
			email: 'carlos@santana.com',
			phone: '+573001234567',
		},
		items: [
			{
				productId: mockProductId,
				name: 'PRS Custom 24',
				price: 3800,
				quantity: 1,
				image: 'https://prs.jpg',
				subtotal: 3800,
			},
		],
		subtotal: 3800,
		shippingCost: 0,
		total: 3800,
		status: OrderStatus.PENDING,
		paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
		paymentStatus: PaymentStatus.PENDING,
		shippingAddress: {
			name: 'Home Studio',
			address: 'Calle 100 #15-20',
			city: 'Bogotá',
			state: 'Cundinamarca',
			country: 'Colombia',
			postalCode: '110221',
		},
		trackingNumber: 'TRK-PRS-100',
		shippingCarrier: 'Servientrega',
		notes: 'Handle with care',
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	class MockOrderModel {
		static find = vi.fn();
		static findById = vi.fn();
		static findByIdAndUpdate = vi.fn();
		static countDocuments = vi.fn();

		constructor(public data: any) {}

		save = vi.fn().mockImplementation(() => {
			return Promise.resolve({
				...mockOrderDoc,
				...this.data,
			});
		});
	}

	beforeEach(async () => {
		vi.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				OrderRepository,
				{
					provide: getModelToken(Order.name),
					useValue: MockOrderModel,
				},
			],
		}).compile();

		repository = module.get<OrderRepository>(OrderRepository);
	});

	describe('create', () => {
		it('should create and return an order', async () => {
			const result = await repository.create({
				userId: mockUserId,
				items: [
					{
						productId: mockProductId,
						name: 'PRS Custom 24',
						price: 3800,
						quantity: 1,
						image: 'https://prs.jpg',
						subtotal: 3800,
					},
				],
				subtotal: 3800,
				shippingCost: 0,
				total: 3800,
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
			});

			expect(result).toBeDefined();
			expect(result.userId).toBe(mockUserId);
			expect(result.total).toBe(3800);
			expect(result.items).toHaveLength(1);
		});
	});

	describe('findById', () => {
		it('should return null for invalid order id', async () => {
			const result = await repository.findById('invalid-id');
			expect(result).toBeNull();
		});

		it('should return populated order when found', async () => {
			MockOrderModel.findById.mockReturnValue({
				populate: vi.fn().mockReturnValue({
					lean: vi.fn().mockReturnValue({
						exec: vi.fn().mockResolvedValue(mockOrderDoc),
					}),
				}),
			});

			const result = await repository.findById(mockOrderId);

			expect(result).toBeDefined();
			expect(result?.id).toBe(mockOrderId);
			expect(result?.customer?.firstName).toBe('Carlos');
			expect(result?.items[0].name).toBe('PRS Custom 24');
		});

		it('should return null if order is not found', async () => {
			MockOrderModel.findById.mockReturnValue({
				populate: vi.fn().mockReturnValue({
					lean: vi.fn().mockReturnValue({
						exec: vi.fn().mockResolvedValue(null),
					}),
				}),
			});

			const result = await repository.findById(mockOrderId);
			expect(result).toBeNull();
		});

		it('should handle unpopulated userId string or objectId', async () => {
			MockOrderModel.findById.mockReturnValue({
				populate: vi.fn().mockReturnValue({
					lean: vi.fn().mockReturnValue({
						exec: vi.fn().mockResolvedValue({
							...mockOrderDoc,
							userId: mockUserId,
							items: undefined,
							shippingCost: undefined,
						}),
					}),
				}),
			});

			const result = await repository.findById(mockOrderId);
			expect(result?.userId).toBe(mockUserId);
			expect(result?.customer).toBeUndefined();
			expect(result?.items).toEqual([]);
			expect(result?.shippingCost).toBe(0);
		});
	});

	describe('findAll', () => {
		it('should query with filters, pagination and sorting', async () => {
			MockOrderModel.find.mockReturnValue({
				populate: vi.fn().mockReturnValue({
					sort: vi.fn().mockReturnValue({
						skip: vi.fn().mockReturnValue({
							limit: vi.fn().mockReturnValue({
								lean: vi.fn().mockReturnValue({
									exec: vi
										.fn()
										.mockResolvedValue([mockOrderDoc]),
								}),
							}),
						}),
					}),
				}),
			});

			MockOrderModel.countDocuments.mockReturnValue({
				exec: vi.fn().mockResolvedValue(1),
			});

			const result = await repository.findAll(
				{
					userId: mockUserId,
					status: OrderStatus.PENDING,
					paymentStatus: PaymentStatus.PENDING,
					paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
					search: mockOrderId,
				},
				1,
				10,
				'createdAt',
				'desc',
			);

			expect(result.items).toHaveLength(1);
			expect(result.total).toBe(1);
		});

		it('should search by text when search is not an ObjectId', async () => {
			MockOrderModel.find.mockReturnValue({
				populate: vi.fn().mockReturnValue({
					sort: vi.fn().mockReturnValue({
						skip: vi.fn().mockReturnValue({
							limit: vi.fn().mockReturnValue({
								lean: vi.fn().mockReturnValue({
									exec: vi
										.fn()
										.mockResolvedValue([mockOrderDoc]),
								}),
							}),
						}),
					}),
				}),
			});

			MockOrderModel.countDocuments.mockReturnValue({
				exec: vi.fn().mockResolvedValue(1),
			});

			const result = await repository.findAll(
				{
					search: 'TRK-PRS',
				},
				1,
				10,
			);

			expect(result.items).toHaveLength(1);
		});
	});

	describe('update', () => {
		it('should return null for invalid order id', async () => {
			const result = await repository.update('invalid-id', {
				status: OrderStatus.PROCESSING,
			});
			expect(result).toBeNull();
		});

		it('should update and return updated order', async () => {
			MockOrderModel.findByIdAndUpdate.mockReturnValue({
				populate: vi.fn().mockReturnValue({
					lean: vi.fn().mockReturnValue({
						exec: vi.fn().mockResolvedValue({
							...mockOrderDoc,
							status: OrderStatus.PROCESSING,
						}),
					}),
				}),
			});

			const result = await repository.update(mockOrderId, {
				status: OrderStatus.PROCESSING,
			});

			expect(result).toBeDefined();
			expect(result?.status).toBe(OrderStatus.PROCESSING);
		});
	});

	describe('countByUserId', () => {
		it('should return 0 for invalid user id', async () => {
			const count = await repository.countByUserId('invalid-id');
			expect(count).toBe(0);
		});

		it('should count customer orders', async () => {
			MockOrderModel.countDocuments.mockReturnValue({
				exec: vi.fn().mockResolvedValue(4),
			});

			const count = await repository.countByUserId(mockUserId);
			expect(count).toBe(4);
		});
	});
});
