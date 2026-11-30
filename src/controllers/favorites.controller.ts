import {
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	Post,
	Query,
	UseGuards,
} from '@nestjs/common';
import {
	ApiBearerAuth,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiResponse,
	ApiTags,
} from '@nestjs/swagger';
import { API_ROUTES } from '../constants/routes';
import { CurrentUser } from '../decorators/current-user.decorator';
import { Roles } from '../decorators/roles.decorator';
import { UserRole } from '../enums/user-role.enum';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { FavoritesService } from '../services/favorites.service';
import {
	CheckFavoriteResponseDto,
	FavoriteResponseDto,
} from '../dto/favorites';
import { PaginatedResponseDto } from '../dto/paginated-response.dto';
import { ApiErrorResponse } from '../dto/api-error-response.dto';

@ApiTags('Favorites')
@Controller(API_ROUTES.FAVORITES.BASE)
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
@ApiResponse({
	status: 401,
	description: 'Unauthorized',
	type: ApiErrorResponse,
})
@ApiResponse({
	status: 403,
	description: 'Forbidden',
	type: ApiErrorResponse,
})
export class FavoritesController {
	constructor(private readonly favoritesService: FavoritesService) {}

	@Get()
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Get current user favorites list' })
	@ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
	@ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
	@ApiResponse({
		status: 200,
		description: 'Favorites list retrieved successfully',
		type: PaginatedResponseDto<FavoriteResponseDto>,
	})
	async getFavorites(
		@CurrentUser('userId') userId: string,
		@Query('page') page: number = 1,
		@Query('limit') limit: number = 10,
	): Promise<PaginatedResponseDto<FavoriteResponseDto>> {
		return this.favoritesService.getFavorites(
			userId,
			Number(page) || 1,
			Number(limit) || 10,
		);
	}

	@Get(':productId')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@ApiOperation({ summary: 'Check if a product is in customer favorites' })
	@ApiParam({ name: 'productId', description: 'Product ID' })
	@ApiResponse({
		status: 200,
		description: 'Favorite status retrieved successfully',
		type: CheckFavoriteResponseDto,
	})
	async checkFavorite(
		@CurrentUser('userId') userId: string,
		@Param('productId') productId: string,
	): Promise<CheckFavoriteResponseDto> {
		return this.favoritesService.checkFavorite(userId, productId);
	}

	@Post(':productId')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@HttpCode(HttpStatus.OK)
	@ApiOperation({ summary: 'Add a product to customer favorites' })
	@ApiParam({ name: 'productId', description: 'Product ID' })
	@ApiResponse({
		status: 200,
		description: 'Product added to favorites successfully',
		type: FavoriteResponseDto,
	})
	@ApiResponse({
		status: 404,
		description: 'Product not found',
		type: ApiErrorResponse,
	})
	async addFavorite(
		@CurrentUser('userId') userId: string,
		@Param('productId') productId: string,
	): Promise<FavoriteResponseDto> {
		return this.favoritesService.addFavorite(userId, productId);
	}

	@Delete(':productId')
	@Roles(UserRole.CLIENT, UserRole.ADMIN)
	@HttpCode(HttpStatus.NO_CONTENT)
	@ApiOperation({ summary: 'Remove a product from customer favorites' })
	@ApiParam({ name: 'productId', description: 'Product ID' })
	@ApiResponse({
		status: 204,
		description: 'Product removed from favorites successfully',
	})
	async removeFavorite(
		@CurrentUser('userId') userId: string,
		@Param('productId') productId: string,
	): Promise<void> {
		return this.favoritesService.removeFavorite(userId, productId);
	}
}
