import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { FavoritesService } from '../../../src/services/favorites.service';
import { FavoriteRepository } from '../../../src/repositories/favorite.repository';
import { ProductsService } from '../../../src/services/products.service';
import { FavoriteModel } from '../../../src/models/favorite.model';
import { ProductResponseDto } from '../../../src/dto/products';

describe('FavoritesService', () => {
	let service: FavoritesService;
	let favoriteRepository: {
		create: ReturnType<typeof vi.fn>;
		findByUserIdAndProductId: ReturnType<typeof vi.fn>;
		findAllByUserId: ReturnType<typeof vi.fn>;
		delete: ReturnType<typeof vi.fn>;
		countByUserId: ReturnType<typeof vi.fn>;
	};
	let productsService: {
		findById: ReturnType<typeof vi.fn>;
	};

	const mockUserId = '507f1f77bcf86cd799439099';
	const mockProductId = '507f1f77bcf86cd799439011';

	const mockFavorite: FavoriteModel = {
		id: '507f1f77bcf86cd799439055',
		userId: mockUserId,
		productId: mockProductId,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockProductResponse: ProductResponseDto = {
		id: mockProductId,
		name: 'Gibson Les Paul',
		slug: 'gibson-les-paul',
		description: 'Classic electric guitar',
		price: 2499,
		stock: 5,
		images: [],
		categoryId: '507f1f77bcf86cd799439022',
		specifications: {},
		rating: 4.9,
		reviewCount: 30,
		isFeatured: true,
		isActive: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(() => {
		favoriteRepository = {
			create: vi.fn(),
			findByUserIdAndProductId: vi.fn(),
			findAllByUserId: vi.fn(),
			delete: vi.fn(),
			countByUserId: vi.fn(),
		};
		productsService = {
			findById: vi.fn(),
		};

		service = new FavoritesService(
			favoriteRepository as unknown as FavoriteRepository,
			productsService as unknown as ProductsService,
		);
	});

	describe('addFavorite', () => {
		it('should throw NotFoundException if product does not exist (null or exception)', async () => {
			productsService.findById.mockResolvedValue(null);

			await expect(
				service.addFavorite(mockUserId, mockProductId),
			).rejects.toThrow(NotFoundException);
		});

		it('should return existing favorite without creating a duplicate', async () => {
			productsService.findById.mockResolvedValue(mockProductResponse);
			favoriteRepository.findByUserIdAndProductId.mockResolvedValue(
				mockFavorite,
			);

			const result = await service.addFavorite(mockUserId, mockProductId);

			expect(result).toBeDefined();
			expect(result.productId).toBe(mockProductId);
			expect(result.product?.name).toBe('Gibson Les Paul');
			expect(favoriteRepository.create).not.toHaveBeenCalled();
		});

		it('should create and return new favorite when not duplicate', async () => {
			productsService.findById.mockResolvedValue(mockProductResponse);
			favoriteRepository.findByUserIdAndProductId.mockResolvedValue(null);
			favoriteRepository.create.mockResolvedValue(mockFavorite);

			const result = await service.addFavorite(mockUserId, mockProductId);

			expect(result).toBeDefined();
			expect(favoriteRepository.create).toHaveBeenCalledWith(
				mockUserId,
				mockProductId,
			);
			expect(result.product).toEqual(mockProductResponse);
		});
	});

	describe('removeFavorite', () => {
		it('should call repository delete', async () => {
			favoriteRepository.delete.mockResolvedValue(true);

			await service.removeFavorite(mockUserId, mockProductId);

			expect(favoriteRepository.delete).toHaveBeenCalledWith(
				mockUserId,
				mockProductId,
			);
		});
	});

	describe('getFavorites', () => {
		it('should return paginated favorites with populated product details', async () => {
			favoriteRepository.findAllByUserId.mockResolvedValue({
				items: [mockFavorite],
				total: 1,
			});
			productsService.findById.mockResolvedValue(mockProductResponse);

			const result = await service.getFavorites(mockUserId, 1, 10);

			expect(result.data).toHaveLength(1);
			expect(result.data[0].product?.name).toBe('Gibson Les Paul');
			expect(result.meta.total).toBe(1);
			expect(result.meta.pages).toBe(1);
		});

		it('should still return favorite when product lookup fails', async () => {
			favoriteRepository.findAllByUserId.mockResolvedValue({
				items: [mockFavorite],
				total: 1,
			});
			productsService.findById.mockRejectedValue(
				new Error('Product deleted'),
			);

			const result = await service.getFavorites(mockUserId, 1, 10);

			expect(result.data).toHaveLength(1);
			expect(result.data[0].product).toBeUndefined();
		});
	});

	describe('checkFavorite', () => {
		it('should return isFavorite true when item is in favorites', async () => {
			favoriteRepository.findByUserIdAndProductId.mockResolvedValue(
				mockFavorite,
			);

			const result = await service.checkFavorite(
				mockUserId,
				mockProductId,
			);

			expect(result.isFavorite).toBe(true);
			expect(result.productId).toBe(mockProductId);
		});

		it('should return isFavorite false when item is not in favorites', async () => {
			favoriteRepository.findByUserIdAndProductId.mockResolvedValue(null);

			const result = await service.checkFavorite(
				mockUserId,
				mockProductId,
			);

			expect(result.isFavorite).toBe(false);
			expect(result.productId).toBe(mockProductId);
		});
	});
});
