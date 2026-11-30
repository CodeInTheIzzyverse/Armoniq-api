import { Injectable, NotFoundException } from '@nestjs/common';
import { PaginatedResponseDto } from '../dto/paginated-response.dto';
import {
	CheckFavoriteResponseDto,
	FavoriteResponseDto,
} from '../dto/favorites';
import { ProductResponseDto } from '../dto/products';
import { FavoriteRepository } from '../repositories/favorite.repository';
import { ProductsService } from './products.service';
import { FavoriteModel } from '../models/favorite.model';

@Injectable()
export class FavoritesService {
	constructor(
		private readonly favoriteRepository: FavoriteRepository,
		private readonly productsService: ProductsService,
	) {}

	async addFavorite(
		userId: string,
		productId: string,
	): Promise<FavoriteResponseDto> {
		const product = await this.productsService.findById(productId);
		if (!product) {
			throw new NotFoundException(
				`Product with ID "${productId}" not found`,
			);
		}

		const existing = await this.favoriteRepository.findByUserIdAndProductId(
			userId,
			productId,
		);

		if (existing) {
			return this.buildFavoriteResponse(existing, product);
		}

		const created = await this.favoriteRepository.create(userId, productId);
		return this.buildFavoriteResponse(created, product);
	}

	async removeFavorite(userId: string, productId: string): Promise<void> {
		await this.favoriteRepository.delete(userId, productId);
	}

	async getFavorites(
		userId: string,
		page: number = 1,
		limit: number = 10,
	): Promise<PaginatedResponseDto<FavoriteResponseDto>> {
		const { items, total } = await this.favoriteRepository.findAllByUserId(
			userId,
			page,
			limit,
		);

		const data: FavoriteResponseDto[] = [];
		for (const favorite of items) {
			try {
				const product = await this.productsService.findById(
					favorite.productId,
				);
				data.push(this.buildFavoriteResponse(favorite, product));
			} catch {
				data.push(this.buildFavoriteResponse(favorite));
			}
		}

		const pages = Math.ceil(total / limit) || 1;

		return {
			data,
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

	async checkFavorite(
		userId: string,
		productId: string,
	): Promise<CheckFavoriteResponseDto> {
		const favorite = await this.favoriteRepository.findByUserIdAndProductId(
			userId,
			productId,
		);

		return {
			isFavorite: !!favorite,
			productId,
		};
	}

	private buildFavoriteResponse(
		favorite: FavoriteModel,
		product?: ProductResponseDto,
	): FavoriteResponseDto {
		return {
			id: favorite.id,
			userId: favorite.userId,
			productId: favorite.productId,
			product,
			createdAt: favorite.createdAt,
		};
	}
}
