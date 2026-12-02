import {
	ConflictException,
	ForbiddenException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { UserRole } from '../enums';
import {
	CreateReviewDto,
	ModerateReviewDto,
	ReviewResponseDto,
	ReviewsQueryDto,
	ReviewSummaryDto,
	UpdateReviewDto,
} from '../dto/reviews';
import { PaginatedResponseDto } from '../dto/paginated-response.dto';
import { ProductRepository } from '../repositories/product.repository';
import { ReviewRepository } from '../repositories/review.repository';
import { ReviewModel } from '../models/review.model';

@Injectable()
export class ReviewsService {
	constructor(
		private readonly reviewRepository: ReviewRepository,
		private readonly productRepository: ProductRepository,
	) {}

	async create(
		userId: string,
		productId: string,
		dto: CreateReviewDto,
	): Promise<ReviewResponseDto> {
		const product = await this.productRepository.findById(productId);
		if (!product) {
			throw new NotFoundException(
				`Product with ID "${productId}" not found`,
			);
		}

		const existingReview =
			await this.reviewRepository.findByUserIdAndProductId(
				userId,
				productId,
			);
		if (existingReview) {
			throw new ConflictException(
				'You have already submitted a review for this product',
			);
		}

		const review = await this.reviewRepository.create({
			userId,
			productId,
			rating: dto.rating,
			title: dto.title,
			comment: dto.comment,
			isApproved: true,
		});

		await this.syncProductRating(productId);

		const populatedReview = await this.reviewRepository.findById(review.id);
		return this.mapToResponseDto(populatedReview ?? review);
	}

	async update(
		userId: string,
		reviewId: string,
		dto: UpdateReviewDto,
		userRole?: UserRole,
	): Promise<ReviewResponseDto> {
		const review = await this.reviewRepository.findById(reviewId);
		if (!review) {
			throw new NotFoundException(
				`Review with ID "${reviewId}" not found`,
			);
		}

		if (review.userId !== userId && userRole !== UserRole.ADMIN) {
			throw new ForbiddenException('You can only edit your own reviews');
		}

		const updated = await this.reviewRepository.update(reviewId, {
			rating: dto.rating,
			title: dto.title,
			comment: dto.comment,
		});

		if (dto.rating !== undefined && dto.rating !== review.rating) {
			await this.syncProductRating(review.productId);
		}

		return this.mapToResponseDto(updated ?? review);
	}

	async delete(
		userId: string,
		reviewId: string,
		userRole?: UserRole,
	): Promise<void> {
		const review = await this.reviewRepository.findById(reviewId);
		if (!review) {
			throw new NotFoundException(
				`Review with ID "${reviewId}" not found`,
			);
		}

		if (review.userId !== userId && userRole !== UserRole.ADMIN) {
			throw new ForbiddenException(
				'You can only delete your own reviews',
			);
		}

		await this.reviewRepository.delete(reviewId);
		await this.syncProductRating(review.productId);
	}

	async getProductReviews(
		productId: string,
		query: ReviewsQueryDto,
	): Promise<PaginatedResponseDto<ReviewResponseDto>> {
		const product = await this.productRepository.findById(productId);
		if (!product) {
			throw new NotFoundException(
				`Product with ID "${productId}" not found`,
			);
		}

		const { page = 1, limit = 10, rating, sortBy, sortOrder } = query;
		const { items, total } = await this.reviewRepository.findAll(
			{
				productId,
				isApproved: true,
				rating,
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

	async getAdminReviews(
		query: ReviewsQueryDto,
	): Promise<PaginatedResponseDto<ReviewResponseDto>> {
		const {
			page = 1,
			limit = 20,
			rating,
			productId,
			isApproved,
			sortBy,
			sortOrder,
		} = query;

		const { items, total } = await this.reviewRepository.findAll(
			{
				productId,
				rating,
				isApproved,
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

	async getProductReviewSummary(
		productId: string,
	): Promise<ReviewSummaryDto> {
		const product = await this.productRepository.findById(productId);
		if (!product) {
			throw new NotFoundException(
				`Product with ID "${productId}" not found`,
			);
		}

		return this.reviewRepository.getProductReviewSummary(productId);
	}

	async moderate(
		reviewId: string,
		dto: ModerateReviewDto,
	): Promise<ReviewResponseDto> {
		const review = await this.reviewRepository.findById(reviewId);
		if (!review) {
			throw new NotFoundException(
				`Review with ID "${reviewId}" not found`,
			);
		}

		const updated = await this.reviewRepository.update(reviewId, {
			isApproved: dto.isApproved,
		});

		await this.syncProductRating(review.productId);

		return this.mapToResponseDto(updated ?? review);
	}

	async findById(reviewId: string): Promise<ReviewResponseDto> {
		const review = await this.reviewRepository.findById(reviewId);
		if (!review) {
			throw new NotFoundException(
				`Review with ID "${reviewId}" not found`,
			);
		}
		return this.mapToResponseDto(review);
	}

	private async syncProductRating(productId: string): Promise<void> {
		const summary =
			await this.reviewRepository.getProductReviewSummary(productId);
		await this.productRepository.update(productId, {
			rating: summary.averageRating,
			reviewCount: summary.totalReviews,
		});
	}

	private mapToResponseDto(review: ReviewModel): ReviewResponseDto {
		return {
			id: review.id,
			userId: review.userId,
			productId: review.productId,
			rating: review.rating,
			title: review.title,
			comment: review.comment,
			isApproved: review.isApproved,
			author: review.author
				? {
						id: review.author.id,
						firstName: review.author.firstName,
						lastName: review.author.lastName,
						avatar: review.author.avatar,
					}
				: undefined,
			createdAt: review.createdAt,
			updatedAt: review.updatedAt,
		};
	}
}
