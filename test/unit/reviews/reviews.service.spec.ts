import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
	ConflictException,
	ForbiddenException,
	NotFoundException,
} from '@nestjs/common';
import { ReviewsService } from '../../../src/services/reviews.service';
import { ReviewRepository } from '../../../src/repositories/review.repository';
import { ProductRepository } from '../../../src/repositories/product.repository';
import { UserRole } from '../../../src/enums';
import { ReviewModel } from '../../../src/models/review.model';
import { ProductModel } from '../../../src/models/product.model';

describe('ReviewsService', () => {
	let service: ReviewsService;
	let reviewRepository: {
		create: ReturnType<typeof vi.fn>;
		findById: ReturnType<typeof vi.fn>;
		findByUserIdAndProductId: ReturnType<typeof vi.fn>;
		findAll: ReturnType<typeof vi.fn>;
		update: ReturnType<typeof vi.fn>;
		delete: ReturnType<typeof vi.fn>;
		getProductReviewSummary: ReturnType<typeof vi.fn>;
	};
	let productRepository: {
		findById: ReturnType<typeof vi.fn>;
		update: ReturnType<typeof vi.fn>;
	};

	const mockUserId = '507f1f77bcf86cd799439099';
	const mockProductId = '507f1f77bcf86cd799439011';
	const mockReviewId = '507f1f77bcf86cd799439044';

	const mockProduct: ProductModel = {
		id: mockProductId,
		name: 'Yamaha U1 Piano',
		slug: 'yamaha-u1-piano',
		description: 'Acoustic upright piano',
		price: 8500,
		stock: 2,
		images: [],
		categoryId: '507f1f77bcf86cd799439022',
		specifications: {},
		rating: 5,
		reviewCount: 1,
		isFeatured: true,
		isActive: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockReview: ReviewModel = {
		id: mockReviewId,
		userId: mockUserId,
		productId: mockProductId,
		rating: 5,
		title: 'Magnificent Piano',
		comment: 'Perfection in touch and tone.',
		isApproved: true,
		author: {
			id: mockUserId,
			firstName: 'Ludwig',
			lastName: 'Beethoven',
		},
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockSummary = {
		averageRating: 5,
		totalReviews: 1,
		distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 },
	};

	beforeEach(() => {
		reviewRepository = {
			create: vi.fn(),
			findById: vi.fn(),
			findByUserIdAndProductId: vi.fn(),
			findAll: vi.fn(),
			update: vi.fn(),
			delete: vi.fn(),
			getProductReviewSummary: vi.fn().mockResolvedValue(mockSummary),
		};
		productRepository = {
			findById: vi.fn(),
			update: vi.fn(),
		};

		service = new ReviewsService(
			reviewRepository as unknown as ReviewRepository,
			productRepository as unknown as ProductRepository,
		);
	});

	describe('create', () => {
		it('should throw NotFoundException if product not found', async () => {
			productRepository.findById.mockResolvedValue(null);

			await expect(
				service.create(mockUserId, mockProductId, {
					rating: 5,
					title: 'Great',
				}),
			).rejects.toThrow(NotFoundException);
		});

		it('should throw ConflictException if user already reviewed product', async () => {
			productRepository.findById.mockResolvedValue(mockProduct);
			reviewRepository.findByUserIdAndProductId.mockResolvedValue(
				mockReview,
			);

			await expect(
				service.create(mockUserId, mockProductId, {
					rating: 5,
					title: 'Great',
				}),
			).rejects.toThrow(ConflictException);
		});

		it('should create review and update product rating and count', async () => {
			productRepository.findById.mockResolvedValue(mockProduct);
			reviewRepository.findByUserIdAndProductId.mockResolvedValue(null);
			reviewRepository.create.mockResolvedValue(mockReview);
			reviewRepository.findById.mockResolvedValue(mockReview);

			const result = await service.create(mockUserId, mockProductId, {
				rating: 5,
				title: 'Magnificent Piano',
				comment: 'Perfection in touch and tone.',
			});

			expect(result).toBeDefined();
			expect(result.id).toBe(mockReviewId);
			expect(productRepository.update).toHaveBeenCalledWith(
				mockProductId,
				{
					rating: 5,
					reviewCount: 1,
				},
			);
		});
	});

	describe('update', () => {
		it('should throw NotFoundException if review does not exist', async () => {
			reviewRepository.findById.mockResolvedValue(null);

			await expect(
				service.update(mockUserId, mockReviewId, { rating: 4 }),
			).rejects.toThrow(NotFoundException);
		});

		it('should throw ForbiddenException if user is neither owner nor admin', async () => {
			reviewRepository.findById.mockResolvedValue(mockReview);

			await expect(
				service.update(
					'another-user',
					mockReviewId,
					{ rating: 4 },
					UserRole.CLIENT,
				),
			).rejects.toThrow(ForbiddenException);
		});

		it('should allow owner to update review and sync rating when rating changed', async () => {
			reviewRepository.findById.mockResolvedValue(mockReview);
			reviewRepository.update.mockResolvedValue({
				...mockReview,
				rating: 4,
			});

			const result = await service.update(
				mockUserId,
				mockReviewId,
				{ rating: 4 },
				UserRole.CLIENT,
			);

			expect(result.rating).toBe(4);
			expect(productRepository.update).toHaveBeenCalled();
		});

		it('should allow admin to update review', async () => {
			reviewRepository.findById.mockResolvedValue(mockReview);
			reviewRepository.update.mockResolvedValue({
				...mockReview,
				title: 'Admin Edited',
			});

			const result = await service.update(
				'admin-user',
				mockReviewId,
				{ title: 'Admin Edited' },
				UserRole.ADMIN,
			);

			expect(result.title).toBe('Admin Edited');
		});
	});

	describe('delete', () => {
		it('should throw NotFoundException if review does not exist', async () => {
			reviewRepository.findById.mockResolvedValue(null);

			await expect(
				service.delete(mockUserId, mockReviewId, UserRole.CLIENT),
			).rejects.toThrow(NotFoundException);
		});

		it('should throw ForbiddenException if user is not owner and not admin', async () => {
			reviewRepository.findById.mockResolvedValue(mockReview);

			await expect(
				service.delete('stranger', mockReviewId, UserRole.CLIENT),
			).rejects.toThrow(ForbiddenException);
		});

		it('should delete review and sync product rating', async () => {
			reviewRepository.findById.mockResolvedValue(mockReview);
			reviewRepository.delete.mockResolvedValue(true);

			await service.delete(mockUserId, mockReviewId, UserRole.CLIENT);

			expect(reviewRepository.delete).toHaveBeenCalledWith(mockReviewId);
			expect(productRepository.update).toHaveBeenCalled();
		});
	});

	describe('getProductReviews', () => {
		it('should throw NotFoundException if product not found', async () => {
			productRepository.findById.mockResolvedValue(null);

			await expect(
				service.getProductReviews(mockProductId, {
					page: 1,
					limit: 10,
					sortBy: 'createdAt',
					sortOrder: 'desc',
				}),
			).rejects.toThrow(NotFoundException);
		});

		it('should return paginated product reviews', async () => {
			productRepository.findById.mockResolvedValue(mockProduct);
			reviewRepository.findAll.mockResolvedValue({
				items: [mockReview],
				total: 1,
			});

			const result = await service.getProductReviews(mockProductId, {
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

	describe('getProductReviewSummary', () => {
		it('should throw NotFoundException if product not found', async () => {
			productRepository.findById.mockResolvedValue(null);

			await expect(
				service.getProductReviewSummary(mockProductId),
			).rejects.toThrow(NotFoundException);
		});

		it('should return summary from repository', async () => {
			productRepository.findById.mockResolvedValue(mockProduct);
			reviewRepository.getProductReviewSummary.mockResolvedValue(
				mockSummary,
			);

			const result = await service.getProductReviewSummary(mockProductId);

			expect(result).toEqual(mockSummary);
		});
	});

	describe('moderate', () => {
		it('should throw NotFoundException if review not found', async () => {
			reviewRepository.findById.mockResolvedValue(null);

			await expect(
				service.moderate(mockReviewId, { isApproved: false }),
			).rejects.toThrow(NotFoundException);
		});

		it('should update approval status and sync product rating', async () => {
			reviewRepository.findById.mockResolvedValue(mockReview);
			reviewRepository.update.mockResolvedValue({
				...mockReview,
				isApproved: false,
			});

			const result = await service.moderate(mockReviewId, {
				isApproved: false,
			});

			expect(result.isApproved).toBe(false);
			expect(productRepository.update).toHaveBeenCalled();
		});
	});

	describe('findById', () => {
		it('should throw NotFoundException if review not found', async () => {
			reviewRepository.findById.mockResolvedValue(null);

			await expect(service.findById(mockReviewId)).rejects.toThrow(
				NotFoundException,
			);
		});

		it('should return mapped review', async () => {
			reviewRepository.findById.mockResolvedValue(mockReview);

			const result = await service.findById(mockReviewId);

			expect(result.id).toBe(mockReviewId);
			expect(result.title).toBe('Magnificent Piano');
		});
	});
});
