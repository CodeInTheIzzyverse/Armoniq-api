import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FavoritesController } from '../../../src/controllers/favorites.controller';
import { FavoritesService } from '../../../src/services/favorites.service';

describe('FavoritesController', () => {
	let controller: FavoritesController;
	let favoritesService: {
		getFavorites: ReturnType<typeof vi.fn>;
		checkFavorite: ReturnType<typeof vi.fn>;
		addFavorite: ReturnType<typeof vi.fn>;
		removeFavorite: ReturnType<typeof vi.fn>;
	};

	const mockUserId = '507f1f77bcf86cd799439099';
	const mockProductId = '507f1f77bcf86cd799439011';

	const mockFavoriteResponse = {
		id: '507f1f77bcf86cd799439055',
		userId: mockUserId,
		productId: mockProductId,
		createdAt: new Date(),
	};

	beforeEach(() => {
		favoritesService = {
			getFavorites: vi.fn(),
			checkFavorite: vi.fn(),
			addFavorite: vi.fn(),
			removeFavorite: vi.fn(),
		};

		controller = new FavoritesController(
			favoritesService as unknown as FavoritesService,
		);
	});

	describe('getFavorites', () => {
		it('should return paginated favorites', async () => {
			const mockPaginated = {
				data: [mockFavoriteResponse],
				meta: {
					total: 1,
					page: 1,
					limit: 10,
					pages: 1,
					hasNextPage: false,
					hasPreviousPage: false,
				},
			};
			favoritesService.getFavorites.mockResolvedValue(mockPaginated);

			const result = await controller.getFavorites(mockUserId, 1, 10);

			expect(result).toEqual(mockPaginated);
			expect(favoritesService.getFavorites).toHaveBeenCalledWith(
				mockUserId,
				1,
				10,
			);
		});
	});

	describe('checkFavorite', () => {
		it('should return favorite status', async () => {
			const mockCheck = { isFavorite: true, productId: mockProductId };
			favoritesService.checkFavorite.mockResolvedValue(mockCheck);

			const result = await controller.checkFavorite(
				mockUserId,
				mockProductId,
			);

			expect(result).toEqual(mockCheck);
			expect(favoritesService.checkFavorite).toHaveBeenCalledWith(
				mockUserId,
				mockProductId,
			);
		});
	});

	describe('addFavorite', () => {
		it('should add product to favorites and return it', async () => {
			favoritesService.addFavorite.mockResolvedValue(
				mockFavoriteResponse,
			);

			const result = await controller.addFavorite(
				mockUserId,
				mockProductId,
			);

			expect(result).toEqual(mockFavoriteResponse);
			expect(favoritesService.addFavorite).toHaveBeenCalledWith(
				mockUserId,
				mockProductId,
			);
		});
	});

	describe('removeFavorite', () => {
		it('should remove product from favorites', async () => {
			favoritesService.removeFavorite.mockResolvedValue(undefined);

			await controller.removeFavorite(mockUserId, mockProductId);

			expect(favoritesService.removeFavorite).toHaveBeenCalledWith(
				mockUserId,
				mockProductId,
			);
		});
	});
});
