import {
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	Patch,
	Post,
	Query,
	UseGuards,
} from '@nestjs/common';
import {
	ApiBearerAuth,
	ApiOperation,
	ApiParam,
	ApiResponse,
	ApiTags,
} from '@nestjs/swagger';
import { API_ROUTES } from '../constants/routes';
import { CurrentUser } from '../decorators/current-user.decorator';
import { Roles } from '../decorators/roles.decorator';
import { UserRole } from '../enums/user-role.enum';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { ReviewsService } from '../services/reviews.service';
import {
	CreateReviewDto,
	ModerateReviewDto,
	ReviewResponseDto,
	ReviewsQueryDto,
	ReviewSummaryDto,
	UpdateReviewDto,
} from '../dto/reviews';
import { PaginatedResponseDto } from '../dto/paginated-response.dto';
import { ApiErrorResponse } from '../dto/api-error-response.dto';

@ApiTags('Reviews')
@Controller(API_ROUTES.REVIEWS.BASE)
export class ReviewsController {
	constructor(private readonly reviewsService: ReviewsService) {}

	@Get('products/:productId')
	@ApiOperation({ summary: 'Get approved reviews for a product' })
	@ApiParam({ name: 'productId', description: 'Product ID' })
	@ApiResponse({
		status: 200,
		description: 'Product reviews retrieved successfully',
		type: PaginatedResponseDto<ReviewResponseDto>,
	})
	@ApiResponse({
		status: 404,
		description: 'Product not found',
		type: ApiErrorResponse,
	})
	async getProductReviews(
		@Param('productId') productId: string,
		@Query() query: ReviewsQueryDto,
	): Promise<PaginatedResponseDto<ReviewResponseDto>> {
		return this.reviewsService.getProductReviews(productId, query);
	}

	@Get('products/:productId/summary')
	@ApiOperation({
		summary: 'Get product rating average and star distribution summary',
	})
	@ApiParam({ name: 'productId', description: 'Product ID' })
	@ApiResponse({
		status: 200,
		description: 'Review summary retrieved successfully',
		type: ReviewSummaryDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Product not found',
		type: ApiErrorResponse,
	})
	async getProductReviewSummary(
		@Param('productId') productId: string,
	): Promise<ReviewSummaryDto> {
		return this.reviewsService.getProductReviewSummary(productId);
	}

	@Get('admin')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({
		summary: 'Get all product reviews for moderation (Admin only)',
	})
	@ApiResponse({
		status: 200,
		description: 'Admin reviews retrieved successfully',
		type: PaginatedResponseDto<ReviewResponseDto>,
	})
	async getAdminReviews(
		@Query() query: ReviewsQueryDto,
	): Promise<PaginatedResponseDto<ReviewResponseDto>> {
		return this.reviewsService.getAdminReviews(query);
	}

	@Get(':id')
	@ApiOperation({ summary: 'Get a single review by ID' })
	@ApiParam({ name: 'id', description: 'Review ID' })
	@ApiResponse({
		status: 200,
		description: 'Review retrieved successfully',
		type: ReviewResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Review not found',
		type: ApiErrorResponse,
	})
	async getReviewById(@Param('id') id: string): Promise<ReviewResponseDto> {
		return this.reviewsService.findById(id);
	}

	@Post('products/:productId')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiBearerAuth()
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({ summary: 'Create a product review' })
	@ApiParam({ name: 'productId', description: 'Product ID' })
	@ApiResponse({
		status: 201,
		description: 'Review created successfully',
		type: ReviewResponseDto,
	})
	@ApiResponse({
		status: 400,
		description: 'Invalid input data',
		type: ApiErrorResponse,
	})
	@ApiResponse({
		status: 404,
		description: 'Product not found',
		type: ApiErrorResponse,
	})
	@ApiResponse({
		status: 409,
		description: 'Review already submitted for this product',
		type: ApiErrorResponse,
	})
	async createReview(
		@CurrentUser('userId') userId: string,
		@Param('productId') productId: string,
		@Body() dto: CreateReviewDto,
	): Promise<ReviewResponseDto> {
		return this.reviewsService.create(userId, productId, dto);
	}

	@Patch(':id')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({ summary: 'Update customer review' })
	@ApiParam({ name: 'id', description: 'Review ID' })
	@ApiResponse({
		status: 200,
		description: 'Review updated successfully',
		type: ReviewResponseDto,
	})
	@ApiResponse({
		status: 403,
		description: 'Cannot edit reviews belonging to another customer',
		type: ApiErrorResponse,
	})
	@ApiResponse({
		status: 404,
		description: 'Review not found',
		type: ApiErrorResponse,
	})
	async updateReview(
		@CurrentUser('userId') userId: string,
		@CurrentUser('role') role: UserRole,
		@Param('id') id: string,
		@Body() dto: UpdateReviewDto,
	): Promise<ReviewResponseDto> {
		return this.reviewsService.update(userId, id, dto, role);
	}

	@Delete(':id')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiBearerAuth()
	@HttpCode(HttpStatus.NO_CONTENT)
	@ApiOperation({ summary: 'Delete review' })
	@ApiParam({ name: 'id', description: 'Review ID' })
	@ApiResponse({
		status: 204,
		description: 'Review deleted successfully',
	})
	@ApiResponse({
		status: 403,
		description: 'Cannot delete reviews belonging to another customer',
		type: ApiErrorResponse,
	})
	@ApiResponse({
		status: 404,
		description: 'Review not found',
		type: ApiErrorResponse,
	})
	async deleteReview(
		@CurrentUser('userId') userId: string,
		@CurrentUser('role') role: UserRole,
		@Param('id') id: string,
	): Promise<void> {
		return this.reviewsService.delete(userId, id, role);
	}

	@Patch(':id/moderate')
	@UseGuards(JwtAuthGuard, RolesGuard)
	@Roles(UserRole.ADMIN)
	@ApiBearerAuth()
	@ApiOperation({ summary: 'Moderate review approval status (Admin only)' })
	@ApiParam({ name: 'id', description: 'Review ID' })
	@ApiResponse({
		status: 200,
		description: 'Review moderated successfully',
		type: ReviewResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Review not found',
		type: ApiErrorResponse,
	})
	async moderateReview(
		@Param('id') id: string,
		@Body() dto: ModerateReviewDto,
	): Promise<ReviewResponseDto> {
		return this.reviewsService.moderate(id, dto);
	}
}
