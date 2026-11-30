import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CartController } from '../../../src/controllers/cart.controller';
import { CartService } from '../../../src/services/cart.service';

describe('CartController', () => {
	let controller: CartController;
	let cartService: {
		getCart: ReturnType<typeof vi.fn>;
		addToCart: ReturnType<typeof vi.fn>;
		updateItemQuantity: ReturnType<typeof vi.fn>;
		removeItem: ReturnType<typeof vi.fn>;
		clearCart: ReturnType<typeof vi.fn>;
		validateCart: ReturnType<typeof vi.fn>;
	};

	const mockUserId = '507f1f77bcf86cd799439099';
	const mockProductId = '507f1f77bcf86cd799439011';

	const mockCartResponse = {
		id: '507f1f77bcf86cd799439033',
		userId: mockUserId,
		items: [],
		totalItems: 0,
		subtotal: 0,
	};

	beforeEach(() => {
		cartService = {
			getCart: vi.fn(),
			addToCart: vi.fn(),
			updateItemQuantity: vi.fn(),
			removeItem: vi.fn(),
			clearCart: vi.fn(),
			validateCart: vi.fn(),
		};

		controller = new CartController(cartService as unknown as CartService);
	});

	describe('getCart', () => {
		it('should return user cart', async () => {
			cartService.getCart.mockResolvedValue(mockCartResponse);

			const result = await controller.getCart(mockUserId);
			expect(result).toEqual(mockCartResponse);
			expect(cartService.getCart).toHaveBeenCalledWith(mockUserId);
		});
	});

	describe('addItem', () => {
		it('should add item and return cart', async () => {
			cartService.addToCart.mockResolvedValue(mockCartResponse);

			const dto = { productId: mockProductId, quantity: 2 };
			const result = await controller.addItem(mockUserId, dto);

			expect(result).toEqual(mockCartResponse);
			expect(cartService.addToCart).toHaveBeenCalledWith(mockUserId, dto);
		});
	});

	describe('updateItem', () => {
		it('should update item quantity and return cart', async () => {
			cartService.updateItemQuantity.mockResolvedValue(mockCartResponse);

			const dto = { quantity: 4 };
			const result = await controller.updateItem(
				mockUserId,
				mockProductId,
				dto,
			);

			expect(result).toEqual(mockCartResponse);
			expect(cartService.updateItemQuantity).toHaveBeenCalledWith(
				mockUserId,
				mockProductId,
				dto,
			);
		});
	});

	describe('removeItem', () => {
		it('should remove item and return updated cart', async () => {
			cartService.removeItem.mockResolvedValue(mockCartResponse);

			const result = await controller.removeItem(
				mockUserId,
				mockProductId,
			);

			expect(result).toEqual(mockCartResponse);
			expect(cartService.removeItem).toHaveBeenCalledWith(
				mockUserId,
				mockProductId,
			);
		});
	});

	describe('clearCart', () => {
		it('should clear cart and return empty cart', async () => {
			cartService.clearCart.mockResolvedValue(mockCartResponse);

			const result = await controller.clearCart(mockUserId);

			expect(result).toEqual(mockCartResponse);
			expect(cartService.clearCart).toHaveBeenCalledWith(mockUserId);
		});
	});

	describe('validateCart', () => {
		it('should return cart validation report', async () => {
			const mockValidation = {
				isValid: true,
				issues: [],
				cart: mockCartResponse,
			};
			cartService.validateCart.mockResolvedValue(mockValidation);

			const result = await controller.validateCart(mockUserId);

			expect(result).toEqual(mockValidation);
			expect(cartService.validateCart).toHaveBeenCalledWith(mockUserId);
		});
	});
});
