import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { CartRepository } from '../../../src/repositories/cart.repository';
import { Cart } from '../../../src/database/schemas/cart.schema';

describe('CartRepository', () => {
	let repository: CartRepository;

	const mockUserId = new Types.ObjectId().toString();
	const mockProductId = new Types.ObjectId().toString();

	const mockCartDoc = {
		_id: new Types.ObjectId().toString(),
		userId: mockUserId,
		items: [
			{
				productId: mockProductId,
				quantity: 2,
				price: 100,
			},
		],
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	class MockCartModel {
		static findOne = vi.fn();
		static findOneAndUpdate = vi.fn();
		static deleteOne = vi.fn();

		constructor(public data: any) {}

		save = vi.fn().mockImplementation(() => {
			return Promise.resolve({
				...mockCartDoc,
				...this.data,
			});
		});
	}

	beforeEach(async () => {
		vi.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				CartRepository,
				{
					provide: getModelToken(Cart.name),
					useValue: MockCartModel,
				},
			],
		}).compile();

		repository = module.get<CartRepository>(CartRepository);
	});

	describe('findByUserId', () => {
		it('should return null for invalid user id', async () => {
			const result = await repository.findByUserId('invalid-id');
			expect(result).toBeNull();
		});

		it('should return null if cart not found', async () => {
			MockCartModel.findOne.mockReturnValue({
				lean: vi.fn().mockReturnValue({
					exec: vi.fn().mockResolvedValue(null),
				}),
			});

			const result = await repository.findByUserId(mockUserId);
			expect(result).toBeNull();
		});

		it('should return mapped cart model when cart exists', async () => {
			MockCartModel.findOne.mockReturnValue({
				lean: vi.fn().mockReturnValue({
					exec: vi.fn().mockResolvedValue(mockCartDoc),
				}),
			});

			const result = await repository.findByUserId(mockUserId);
			expect(result).toBeDefined();
			expect(result?.userId).toBe(mockUserId);
			expect(result?.totalItems).toBe(2);
			expect(result?.subtotal).toBe(200);
			expect(result?.items[0].subtotal).toBe(200);
		});

		it('should handle cart with undefined items, createdAt and updatedAt', async () => {
			MockCartModel.findOne.mockReturnValue({
				lean: vi.fn().mockReturnValue({
					exec: vi.fn().mockResolvedValue({
						_id: new Types.ObjectId().toString(),
						userId: mockUserId,
					}),
				}),
			});

			const result = await repository.findByUserId(mockUserId);
			expect(result).toBeDefined();
			expect(result?.items).toEqual([]);
			expect(result?.totalItems).toBe(0);
			expect(result?.subtotal).toBe(0);
			expect(result?.createdAt).toBeInstanceOf(Date);
			expect(result?.updatedAt).toBeInstanceOf(Date);
		});
	});

	describe('create', () => {
		it('should create and return a new cart with items', async () => {
			const result = await repository.create(mockUserId, [
				{ productId: mockProductId, quantity: 3, price: 50 },
			]);

			expect(result).toBeDefined();
			expect(result.userId).toBe(mockUserId);
			expect(result.items).toHaveLength(1);
			expect(result.totalItems).toBe(3);
			expect(result.subtotal).toBe(150);
		});

		it('should create cart with empty items by default', async () => {
			const result = await repository.create(mockUserId);

			expect(result).toBeDefined();
			expect(result.userId).toBe(mockUserId);
		});
	});

	describe('updateItems', () => {
		it('should return null for invalid user id', async () => {
			const result = await repository.updateItems('invalid-id', []);
			expect(result).toBeNull();
		});

		it('should update items and return mapped cart', async () => {
			MockCartModel.findOneAndUpdate.mockReturnValue({
				lean: vi.fn().mockReturnValue({
					exec: vi.fn().mockResolvedValue({
						...mockCartDoc,
						items: [
							{
								productId: mockProductId,
								quantity: 5,
								price: 100,
							},
						],
					}),
				}),
			});

			const result = await repository.updateItems(mockUserId, [
				{ productId: mockProductId, quantity: 5, price: 100 },
			]);

			expect(result).toBeDefined();
			expect(result?.totalItems).toBe(5);
			expect(result?.subtotal).toBe(500);
		});

		it('should return null if update fails', async () => {
			MockCartModel.findOneAndUpdate.mockReturnValue({
				lean: vi.fn().mockReturnValue({
					exec: vi.fn().mockResolvedValue(null),
				}),
			});

			const result = await repository.updateItems(mockUserId, []);
			expect(result).toBeNull();
		});
	});

	describe('clear', () => {
		it('should clear cart items', async () => {
			MockCartModel.findOneAndUpdate.mockReturnValue({
				lean: vi.fn().mockReturnValue({
					exec: vi.fn().mockResolvedValue({
						...mockCartDoc,
						items: [],
					}),
				}),
			});

			const result = await repository.clear(mockUserId);
			expect(result).toBeDefined();
			expect(result?.items).toHaveLength(0);
			expect(result?.totalItems).toBe(0);
			expect(result?.subtotal).toBe(0);
		});
	});

	describe('deleteByUserId', () => {
		it('should return false for invalid user id', async () => {
			const result = await repository.deleteByUserId('invalid-id');
			expect(result).toBe(false);
		});

		it('should return true when delete succeeds', async () => {
			MockCartModel.deleteOne.mockReturnValue({
				exec: vi.fn().mockResolvedValue({ deletedCount: 1 }),
			});

			const result = await repository.deleteByUserId(mockUserId);
			expect(result).toBe(true);
		});

		it('should return false when nothing deleted', async () => {
			MockCartModel.deleteOne.mockReturnValue({
				exec: vi.fn().mockResolvedValue({ deletedCount: 0 }),
			});

			const result = await repository.deleteByUserId(mockUserId);
			expect(result).toBe(false);
		});
	});
});
