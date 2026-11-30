import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { FavoriteRepository } from '../../../src/repositories/favorite.repository';
import { Favorite } from '../../../src/database/schemas/favorite.schema';

describe('FavoriteRepository', () => {
	let repository: FavoriteRepository;

	const mockUserId = new Types.ObjectId().toString();
	const mockProductId = new Types.ObjectId().toString();

	const mockFavoriteDoc = {
		_id: new Types.ObjectId().toString(),
		userId: mockUserId,
		productId: mockProductId,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	class MockFavoriteModel {
		static find = vi.fn();
		static findOne = vi.fn();
		static deleteOne = vi.fn();
		static countDocuments = vi.fn();

		constructor(public data: any) {}

		save = vi.fn().mockImplementation(() => {
			return Promise.resolve({
				...mockFavoriteDoc,
				...this.data,
			});
		});
	}

	beforeEach(async () => {
		vi.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				FavoriteRepository,
				{
					provide: getModelToken(Favorite.name),
					useValue: MockFavoriteModel,
				},
			],
		}).compile();

		repository = module.get<FavoriteRepository>(FavoriteRepository);
	});

	describe('create', () => {
		it('should create and return a favorite', async () => {
			const result = await repository.create(mockUserId, mockProductId);

			expect(result).toBeDefined();
			expect(result.userId).toBe(mockUserId);
			expect(result.productId).toBe(mockProductId);
		});
	});

	describe('findByUserIdAndProductId', () => {
		it('should return null for invalid IDs', async () => {
			const result1 = await repository.findByUserIdAndProductId(
				'invalid',
				mockProductId,
			);
			const result2 = await repository.findByUserIdAndProductId(
				mockUserId,
				'invalid',
			);

			expect(result1).toBeNull();
			expect(result2).toBeNull();
		});

		it('should return favorite when found', async () => {
			MockFavoriteModel.findOne.mockReturnValue({
				lean: vi.fn().mockReturnValue({
					exec: vi.fn().mockResolvedValue(mockFavoriteDoc),
				}),
			});

			const result = await repository.findByUserIdAndProductId(
				mockUserId,
				mockProductId,
			);

			expect(result).toBeDefined();
			expect(result?.productId).toBe(mockProductId);
		});

		it('should return null when not found', async () => {
			MockFavoriteModel.findOne.mockReturnValue({
				lean: vi.fn().mockReturnValue({
					exec: vi.fn().mockResolvedValue(null),
				}),
			});

			const result = await repository.findByUserIdAndProductId(
				mockUserId,
				mockProductId,
			);

			expect(result).toBeNull();
		});
	});

	describe('findAllByUserId', () => {
		it('should return empty array for invalid user ID', async () => {
			const result = await repository.findAllByUserId('invalid');
			expect(result.items).toHaveLength(0);
			expect(result.total).toBe(0);
		});

		it('should return paginated favorites', async () => {
			MockFavoriteModel.find.mockReturnValue({
				sort: vi.fn().mockReturnValue({
					skip: vi.fn().mockReturnValue({
						limit: vi.fn().mockReturnValue({
							lean: vi.fn().mockReturnValue({
								exec: vi
									.fn()
									.mockResolvedValue([mockFavoriteDoc]),
							}),
						}),
					}),
				}),
			});

			MockFavoriteModel.countDocuments.mockReturnValue({
				exec: vi.fn().mockResolvedValue(1),
			});

			const result = await repository.findAllByUserId(mockUserId, 1, 10);

			expect(result.items).toHaveLength(1);
			expect(result.total).toBe(1);
		});
	});

	describe('delete', () => {
		it('should return false for invalid IDs', async () => {
			const result1 = await repository.delete('invalid', mockProductId);
			const result2 = await repository.delete(mockUserId, 'invalid');

			expect(result1).toBe(false);
			expect(result2).toBe(false);
		});

		it('should return true when favorite is deleted', async () => {
			MockFavoriteModel.deleteOne.mockReturnValue({
				exec: vi.fn().mockResolvedValue({ deletedCount: 1 }),
			});

			const result = await repository.delete(mockUserId, mockProductId);
			expect(result).toBe(true);
		});

		it('should return false when nothing deleted', async () => {
			MockFavoriteModel.deleteOne.mockReturnValue({
				exec: vi.fn().mockResolvedValue({ deletedCount: 0 }),
			});

			const result = await repository.delete(mockUserId, mockProductId);
			expect(result).toBe(false);
		});
	});

	describe('countByUserId', () => {
		it('should return 0 for invalid user id', async () => {
			const count = await repository.countByUserId('invalid');
			expect(count).toBe(0);
		});

		it('should return favorite count for user', async () => {
			MockFavoriteModel.countDocuments.mockReturnValue({
				exec: vi.fn().mockResolvedValue(7),
			});

			const count = await repository.countByUserId(mockUserId);
			expect(count).toBe(7);
		});
	});
});
