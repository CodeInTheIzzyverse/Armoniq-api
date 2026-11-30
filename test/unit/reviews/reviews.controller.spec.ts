import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ReviewsController } from '../../../src/controllers/reviews.controller';
import { ReviewsService } from '../../../src/services/reviews.service';
import { UserRole } from '../../../src/enums';

describe('ReviewsController', () => {
	let controller: ReviewsController;
	let reviewsService: {
		getProductReviews: ReturnType<typeof vi.fn>;
		getProductReviewSummary: ReturnType<typeof vi.fn>;
		findById: ReturnType<typeof vi.fn>;
		create: ReturnType<typeof vi.fn>;
		update: ReturnType<typeof vi.fn>;
		delete: ReturnType<typeof vi.fn>;
		moderate: ReturnType<typeof vi.fn>;
	};

	const mockUserId = '507f1f77bcf86cd799439099';
	const mockProductId = '507f1f77bcf86cd799439011';
	const mockReviewId = '507f1f77bcf86cd799439044';

	const mockReviewResponse = {
		id: mockReviewId,
		userId: mockUserId,
		productId: mockProductId,
		rating: 5,
		title: 'Magnificent Piano',
		comment: 'Perfection in touch and tone.',
		isApproved: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(() => {
		reviewsService = {
			getProductReviews: vi.fn(),
			getProductReviewSummary: vi.fn(),
			findById: vi.fn(),
			create: vi.fn(),
			update: vi.fn(),
			delete: vi.fn(),
			moderate: vi.fn(),
		};

		controller = new ReviewsController(
			reviewsService as unknown as ReviewsService,
		);
	});

	describe('getProductReviews', () => {
		it('should return paginated product reviews', async () => {
			const mockPaginated = {
				data: [mockReviewResponse],
				meta: {
					total: 1,
					page: 1,
					limit: 10,
					pages: 1,
					hasNextPage: false,
					hasPreviousPage: false,
				},
			};
			reviewsService.getProductReviews.mockResolvedValue(mockPaginated);

			const query = {
				page: 1,
				limit: 10,
				sortBy: 'createdAt' as const,
				sortOrder: 'desc' as const,
			};
			const result = await controller.getProductReviews(
				mockProductId,
				query,
			);

			expect(result).toEqual(mockPaginated);
			expect(reviewsService.getProductReviews).toHaveBeenCalledWith(
				mockProductId,
				query,
			);
		});
	});

	describe('getProductReviewSummary', () => {
		it('should return review summary for product', async () => {
			const mockSummary = {
				averageRating: 4.8,
				totalReviews: 25,
				distribution: { 1: 0, 2: 1, 3: 2, 4: 7, 5: 15 },
			};
			reviewsService.getProductReviewSummary.mockResolvedValue(
				mockSummary,
			);

			const result =
				await controller.getProductReviewSummary(mockProductId);

			expect(result).toEqual(mockSummary);
			expect(reviewsService.getProductReviewSummary).toHaveBeenCalledWith(
				mockProductId,
			);
		});
	});

	describe('getReviewById', () => {
		it('should return single review by ID', async () => {
			reviewsService.findById.mockResolvedValue(mockReviewResponse);

			const result = await controller.getReviewById(mockReviewId);

			expect(result).toEqual(mockReviewResponse);
			expect(reviewsService.findById).toHaveBeenCalledWith(mockReviewId);
		});
	});

	describe('createReview', () => {
		it('should create review and return response', async () => {
			reviewsService.create.mockResolvedValue(mockReviewResponse);

			const dto = { rating: 5, title: 'Magnificent Piano' };
			const result = await controller.createReview(
				mockUserId,
				mockProductId,
				dto,
			);

			expect(result).toEqual(mockReviewResponse);
			expect(reviewsService.create).toHaveBeenCalledWith(
				mockUserId,
				mockProductId,
				dto,
			);
		});
	});

	describe('updateReview', () => {
		it('should update review and return updated response', async () => {
			reviewsService.update.mockResolvedValue(mockReviewResponse);

			const dto = { rating: 4 };
			const result = await controller.updateReview(
				mockUserId,
				UserRole.CLIENT,
				mockReviewId,
				dto,
			);

			expect(result).toEqual(mockReviewResponse);
			expect(reviewsService.update).toHaveBeenCalledWith(
				mockUserId,
				mockReviewId,
				dto,
				UserRole.CLIENT,
			);
		});
	});

	describe('deleteReview', () => {
		it('should delete review', async () => {
			reviewsService.delete.mockResolvedValue(undefined);

			await controller.deleteReview(
				mockUserId,
				UserRole.CLIENT,
				mockReviewId,
			);

			expect(reviewsService.delete).toHaveBeenCalledWith(
				mockUserId,
				mockReviewId,
				UserRole.CLIENT,
			);
		});
	});

	describe('moderateReview', () => {
		it('should moderate review approval status', async () => {
			reviewsService.moderate.mockResolvedValue(mockReviewResponse);

			const dto = { isApproved: false };
			const result = await controller.moderateReview(mockReviewId, dto);

			expect(result).toEqual(mockReviewResponse);
			expect(reviewsService.moderate).toHaveBeenCalledWith(
				mockReviewId,
				dto,
			);
		});
	});
});
