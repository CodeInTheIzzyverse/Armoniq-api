import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { ReviewRepository } from '../../../src/repositories/review.repository';
import { Review } from '../../../src/database/schemas/review.schema';

describe('ReviewRepository', () => {
	let repository: ReviewRepository;

	const mockUserId = new Types.ObjectId().toString();
	const mockProductId = new Types.ObjectId().toString();
	const mockReviewId = new Types.ObjectId().toString();

	const mockReviewDoc = {
		_id: mockReviewId,
		userId: {
			_id: mockUserId,
			firstName: 'Jimi',
			lastName: 'Hendrix',
			email: 'jimi@example.com',
			avatar: 'https://avatar.jpg',
		},
		productId: mockProductId,
		rating: 5,
		title: 'Legendary Tone',
		comment: 'Best guitar I have ever played.',
		isApproved: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	class MockReviewModel {
		static find = vi.fn();
		static findOne = vi.fn();
		static findById = vi.fn();
		static findByIdAndUpdate = vi.fn();
		static findByIdAndDelete = vi.fn();
		static countDocuments = vi.fn();
		static aggregate = vi.fn();

		constructor(public data: any) {}

		save = vi.fn().mockImplementation(() => {
			return Promise.resolve({
				...mockReviewDoc,
				...this.data,
			});
		});
	}

	beforeEach(async () => {
		vi.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				ReviewRepository,
				{
					provide: getModelToken(Review.name),
					useValue: MockReviewModel,
				},
			],
		}).compile();

		repository = module.get<ReviewRepository>(ReviewRepository);
	});

	describe('create', () => {
		it('should create and return a review', async () => {
			const result = await repository.create({
				userId: mockUserId,
				productId: mockProductId,
				rating: 5,
				title: 'Legendary Tone',
				comment: 'Best guitar I have ever played.',
			});

			expect(result).toBeDefined();
			expect(result.productId).toBe(mockProductId);
			expect(result.rating).toBe(5);
		});
	});

	describe('findById', () => {
		it('should return null for invalid review id', async () => {
			const result = await repository.findById('invalid-id');
			expect(result).toBeNull();
		});

		it('should return populated review model when found', async () => {
			MockReviewModel.findById.mockReturnValue({
				populate: vi.fn().mockReturnValue({
					lean: vi.fn().mockReturnValue({
						exec: vi.fn().mockResolvedValue(mockReviewDoc),
					}),
				}),
			});

			const result = await repository.findById(mockReviewId);

			expect(result).toBeDefined();
			expect(result?.title).toBe('Legendary Tone');
			expect(result?.author?.firstName).toBe('Jimi');
		});

		it('should return null when review is not found', async () => {
			MockReviewModel.findById.mockReturnValue({
				populate: vi.fn().mockReturnValue({
					lean: vi.fn().mockReturnValue({
						exec: vi.fn().mockResolvedValue(null),
					}),
				}),
			});

			const result = await repository.findById(mockReviewId);
			expect(result).toBeNull();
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

		it('should return review when found', async () => {
			MockReviewModel.findOne.mockReturnValue({
				populate: vi.fn().mockReturnValue({
					lean: vi.fn().mockReturnValue({
						exec: vi.fn().mockResolvedValue(mockReviewDoc),
					}),
				}),
			});

			const result = await repository.findByUserIdAndProductId(
				mockUserId,
				mockProductId,
			);

			expect(result).toBeDefined();
			expect(result?.productId).toBe(mockProductId);
		});
	});

	describe('findAll', () => {
		it('should filter reviews and return paginated items', async () => {
			MockReviewModel.find.mockReturnValue({
				populate: vi.fn().mockReturnValue({
					sort: vi.fn().mockReturnValue({
						skip: vi.fn().mockReturnValue({
							limit: vi.fn().mockReturnValue({
								lean: vi.fn().mockReturnValue({
									exec: vi
										.fn()
										.mockResolvedValue([mockReviewDoc]),
								}),
							}),
						}),
					}),
				}),
			});

			MockReviewModel.countDocuments.mockReturnValue({
				exec: vi.fn().mockResolvedValue(1),
			});

			const result = await repository.findAll(
				{
					productId: mockProductId,
					userId: mockUserId,
					rating: 5,
					isApproved: true,
				},
				1,
				10,
				'createdAt',
				'desc',
			);

			expect(result.items).toHaveLength(1);
			expect(result.total).toBe(1);
		});
	});

	describe('update', () => {
		it('should return null for invalid review id', async () => {
			const result = await repository.update('invalid-id', { rating: 4 });
			expect(result).toBeNull();
		});

		it('should update and return review', async () => {
			MockReviewModel.findByIdAndUpdate.mockReturnValue({
				populate: vi.fn().mockReturnValue({
					lean: vi.fn().mockReturnValue({
						exec: vi.fn().mockResolvedValue({
							...mockReviewDoc,
							rating: 4,
						}),
					}),
				}),
			});

			const result = await repository.update(mockReviewId, { rating: 4 });

			expect(result).toBeDefined();
			expect(result?.rating).toBe(4);
		});
	});

	describe('delete', () => {
		it('should return false for invalid review id', async () => {
			const result = await repository.delete('invalid-id');
			expect(result).toBe(false);
		});

		it('should return true when review is deleted', async () => {
			MockReviewModel.findByIdAndDelete.mockReturnValue({
				exec: vi.fn().mockResolvedValue(mockReviewDoc),
			});

			const result = await repository.delete(mockReviewId);
			expect(result).toBe(true);
		});
	});

	describe('getProductReviewSummary', () => {
		it('should return default summary for invalid productId', async () => {
			const result =
				await repository.getProductReviewSummary('invalid-id');

			expect(result.averageRating).toBe(0);
			expect(result.totalReviews).toBe(0);
			expect(result.distribution[5]).toBe(0);
		});

		it('should return default summary if aggregation returns empty stats', async () => {
			MockReviewModel.aggregate.mockReturnValue({
				exec: vi.fn().mockResolvedValue([
					{
						stats: [],
						distribution: [],
					},
				]),
			});

			const result =
				await repository.getProductReviewSummary(mockProductId);

			expect(result.averageRating).toBe(0);
			expect(result.totalReviews).toBe(0);
		});

		it('should return calculated rating average and distribution', async () => {
			MockReviewModel.aggregate.mockReturnValue({
				exec: vi.fn().mockResolvedValue([
					{
						stats: [
							{
								totalReviews: 10,
								averageRating: 4.72,
							},
						],
						distribution: [
							{ _id: 5, count: 7 },
							{ _id: 4, count: 3 },
						],
					},
				]),
			});

			const result =
				await repository.getProductReviewSummary(mockProductId);

			expect(result.averageRating).toBe(4.7);
			expect(result.totalReviews).toBe(10);
			expect(result.distribution[5]).toBe(7);
			expect(result.distribution[4]).toBe(3);
			expect(result.distribution[1]).toBe(0);
		});
	});

	describe('countByProductId', () => {
		it('should return 0 for invalid productId', async () => {
			const count = await repository.countByProductId('invalid-id');
			expect(count).toBe(0);
		});

		it('should count reviews for product', async () => {
			MockReviewModel.countDocuments.mockReturnValue({
				exec: vi.fn().mockResolvedValue(15),
			});

			const count = await repository.countByProductId(
				mockProductId,
				true,
			);
			expect(count).toBe(15);
		});
	});
});
