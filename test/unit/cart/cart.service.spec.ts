import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CartService } from '../../../src/services/cart.service';
import { CartRepository } from '../../../src/repositories/cart.repository';
import { ProductRepository } from '../../../src/repositories/product.repository';
import { CartModel } from '../../../src/models/cart.model';
import { ProductModel } from '../../../src/models/product.model';

describe('CartService', () => {
	let service: CartService;
	let cartRepository: {
		findByUserId: ReturnType<typeof vi.fn>;
		create: ReturnType<typeof vi.fn>;
		updateItems: ReturnType<typeof vi.fn>;
		clear: ReturnType<typeof vi.fn>;
	};
	let productRepository: {
		findById: ReturnType<typeof vi.fn>;
	};

	const mockUserId = '507f1f77bcf86cd799439099';
	const mockProductId = '507f1f77bcf86cd799439011';

	const mockProduct: ProductModel = {
		id: mockProductId,
		name: 'Fender Stratocaster',
		slug: 'fender-stratocaster',
		description: 'Iconic electric guitar',
		price: 1200,
		stock: 10,
		images: [
			{
				url: 'https://img.jpg',
				publicId: 'img1',
				order: 0,
			},
		],
		categoryId: '507f1f77bcf86cd799439022',
		specifications: {},
		rating: 4.8,
		reviewCount: 15,
		isFeatured: true,
		isActive: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockCart: CartModel = {
		id: '507f1f77bcf86cd799439033',
		userId: mockUserId,
		items: [
			{
				productId: mockProductId,
				quantity: 2,
				price: 1200,
				subtotal: 2400,
			},
		],
		totalItems: 2,
		subtotal: 2400,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(() => {
		cartRepository = {
			findByUserId: vi.fn(),
			create: vi.fn(),
			updateItems: vi.fn(),
			clear: vi.fn(),
		};
		productRepository = {
			findById: vi.fn(),
		};

		service = new CartService(
			cartRepository as unknown as CartRepository,
			productRepository as unknown as ProductRepository,
		);
	});

	describe('getCart', () => {
		it('should retrieve existing cart and populate item details', async () => {
			cartRepository.findByUserId.mockResolvedValue(mockCart);
			productRepository.findById.mockResolvedValue(mockProduct);

			const result = await service.getCart(mockUserId);

			expect(result).toBeDefined();
			expect(result.userId).toBe(mockUserId);
			expect(result.items).toHaveLength(1);
			expect(result.items[0].name).toBe('Fender Stratocaster');
			expect(result.subtotal).toBe(2400);
		});

		it('should create new empty cart if not found', async () => {
			cartRepository.findByUserId.mockResolvedValue(null);
			const emptyCart: CartModel = {
				id: 'cart-1',
				userId: mockUserId,
				items: [],
				totalItems: 0,
				subtotal: 0,
				createdAt: new Date(),
				updatedAt: new Date(),
			};
			cartRepository.create.mockResolvedValue(emptyCart);

			const result = await service.getCart(mockUserId);

			expect(result).toBeDefined();
			expect(cartRepository.create).toHaveBeenCalledWith(mockUserId, []);
			expect(result.items).toHaveLength(0);
		});
	});

	describe('addToCart', () => {
		it('should throw NotFoundException if product does not exist', async () => {
			productRepository.findById.mockResolvedValue(null);

			await expect(
				service.addToCart(mockUserId, {
					productId: mockProductId,
					quantity: 1,
				}),
			).rejects.toThrow(NotFoundException);
		});

		it('should throw BadRequestException if product is inactive', async () => {
			productRepository.findById.mockResolvedValue({
				...mockProduct,
				isActive: false,
			});

			await expect(
				service.addToCart(mockUserId, {
					productId: mockProductId,
					quantity: 1,
				}),
			).rejects.toThrow(BadRequestException);
		});

		it('should throw BadRequestException if requested quantity exceeds stock', async () => {
			productRepository.findById.mockResolvedValue({
				...mockProduct,
				stock: 2,
			});

			await expect(
				service.addToCart(mockUserId, {
					productId: mockProductId,
					quantity: 5,
				}),
			).rejects.toThrow(BadRequestException);
		});

		it('should add a new item to cart when not already present', async () => {
			productRepository.findById.mockResolvedValue(mockProduct);
			const emptyCart: CartModel = {
				id: 'cart-1',
				userId: mockUserId,
				items: [],
				totalItems: 0,
				subtotal: 0,
				createdAt: new Date(),
				updatedAt: new Date(),
			};
			cartRepository.findByUserId.mockResolvedValue(emptyCart);
			cartRepository.updateItems.mockResolvedValue(mockCart);

			const result = await service.addToCart(mockUserId, {
				productId: mockProductId,
				quantity: 2,
			});

			expect(result).toBeDefined();
			expect(cartRepository.updateItems).toHaveBeenCalled();
		});

		it('should increment quantity when product is already in cart', async () => {
			productRepository.findById.mockResolvedValue(mockProduct);
			cartRepository.findByUserId.mockResolvedValue(mockCart);
			cartRepository.updateItems.mockResolvedValue({
				...mockCart,
				items: [{ ...mockCart.items[0], quantity: 4, subtotal: 4800 }],
				totalItems: 4,
				subtotal: 4800,
			});

			const result = await service.addToCart(mockUserId, {
				productId: mockProductId,
				quantity: 2,
			});

			expect(result).toBeDefined();
			expect(cartRepository.updateItems).toHaveBeenCalled();
		});

		it('should throw BadRequestException if combined quantity exceeds stock', async () => {
			productRepository.findById.mockResolvedValue({
				...mockProduct,
				stock: 3,
			});
			cartRepository.findByUserId.mockResolvedValue(mockCart); // existing quantity = 2

			await expect(
				service.addToCart(mockUserId, {
					productId: mockProductId,
					quantity: 2,
				}),
			).rejects.toThrow(BadRequestException);
		});
	});

	describe('updateItemQuantity', () => {
		it('should remove item when quantity is 0 or less', async () => {
			cartRepository.findByUserId.mockResolvedValue(mockCart);
			cartRepository.updateItems.mockResolvedValue({
				...mockCart,
				items: [],
				totalItems: 0,
				subtotal: 0,
			});

			const result = await service.updateItemQuantity(
				mockUserId,
				mockProductId,
				{ quantity: 0 },
			);

			expect(result).toBeDefined();
			expect(cartRepository.updateItems).toHaveBeenCalledWith(
				mockUserId,
				[],
			);
		});

		it('should throw NotFoundException if product does not exist', async () => {
			productRepository.findById.mockResolvedValue(null);

			await expect(
				service.updateItemQuantity(mockUserId, mockProductId, {
					quantity: 3,
				}),
			).rejects.toThrow(NotFoundException);
		});

		it('should throw BadRequestException if quantity exceeds product stock', async () => {
			productRepository.findById.mockResolvedValue({
				...mockProduct,
				stock: 2,
			});

			await expect(
				service.updateItemQuantity(mockUserId, mockProductId, {
					quantity: 5,
				}),
			).rejects.toThrow(BadRequestException);
		});

		it('should throw NotFoundException if item is not currently in cart', async () => {
			productRepository.findById.mockResolvedValue(mockProduct);
			cartRepository.findByUserId.mockResolvedValue({
				...mockCart,
				items: [],
			});

			await expect(
				service.updateItemQuantity(mockUserId, mockProductId, {
					quantity: 1,
				}),
			).rejects.toThrow(NotFoundException);
		});

		it('should update item quantity in cart', async () => {
			productRepository.findById.mockResolvedValue(mockProduct);
			cartRepository.findByUserId.mockResolvedValue(mockCart);
			cartRepository.updateItems.mockResolvedValue({
				...mockCart,
				items: [{ ...mockCart.items[0], quantity: 5, subtotal: 6000 }],
			});

			const result = await service.updateItemQuantity(
				mockUserId,
				mockProductId,
				{ quantity: 5 },
			);

			expect(result).toBeDefined();
			expect(cartRepository.updateItems).toHaveBeenCalled();
		});
	});

	describe('removeItem', () => {
		it('should remove item and return updated cart', async () => {
			cartRepository.findByUserId.mockResolvedValue(mockCart);
			cartRepository.updateItems.mockResolvedValue({
				...mockCart,
				items: [],
				totalItems: 0,
				subtotal: 0,
			});

			const result = await service.removeItem(mockUserId, mockProductId);

			expect(result).toBeDefined();
			expect(cartRepository.updateItems).toHaveBeenCalledWith(
				mockUserId,
				[],
			);
		});
	});

	describe('clearCart', () => {
		it('should clear cart and return empty cart response', async () => {
			cartRepository.clear.mockResolvedValue(null);

			const result = await service.clearCart(mockUserId);

			expect(result).toBeDefined();
			expect(result.items).toHaveLength(0);
			expect(result.totalItems).toBe(0);
		});
	});

	describe('validateCart', () => {
		it('should return isValid true when all items are valid and in stock', async () => {
			cartRepository.findByUserId.mockResolvedValue(mockCart);
			productRepository.findById.mockResolvedValue(mockProduct);

			const result = await service.validateCart(mockUserId);

			expect(result.isValid).toBe(true);
			expect(result.issues).toHaveLength(0);
		});

		it('should detect when a product no longer exists', async () => {
			cartRepository.findByUserId.mockResolvedValue(mockCart);
			productRepository.findById.mockResolvedValue(null);

			const result = await service.validateCart(mockUserId);

			expect(result.isValid).toBe(false);
			expect(result.issues[0].type).toBe('OUT_OF_STOCK');
		});

		it('should detect when product is inactive', async () => {
			cartRepository.findByUserId.mockResolvedValue(mockCart);
			productRepository.findById.mockResolvedValue({
				...mockProduct,
				isActive: false,
			});

			const result = await service.validateCart(mockUserId);

			expect(result.isValid).toBe(false);
			expect(result.issues.some((i) => i.type === 'INACTIVE')).toBe(true);
		});

		it('should detect out of stock product', async () => {
			cartRepository.findByUserId.mockResolvedValue(mockCart);
			productRepository.findById.mockResolvedValue({
				...mockProduct,
				stock: 0,
			});

			const result = await service.validateCart(mockUserId);

			expect(result.isValid).toBe(false);
			expect(result.issues.some((i) => i.type === 'OUT_OF_STOCK')).toBe(
				true,
			);
		});

		it('should detect insufficient stock', async () => {
			cartRepository.findByUserId.mockResolvedValue(mockCart); // item quantity = 2
			productRepository.findById.mockResolvedValue({
				...mockProduct,
				stock: 1,
			});

			const result = await service.validateCart(mockUserId);

			expect(result.isValid).toBe(false);
			expect(
				result.issues.some((i) => i.type === 'INSUFFICIENT_STOCK'),
			).toBe(true);
		});

		it('should detect price change', async () => {
			cartRepository.findByUserId.mockResolvedValue(mockCart); // item price = 1200
			productRepository.findById.mockResolvedValue({
				...mockProduct,
				price: 1350,
			});

			const result = await service.validateCart(mockUserId);

			expect(result.isValid).toBe(false);
			expect(result.issues.some((i) => i.type === 'PRICE_CHANGED')).toBe(
				true,
			);
		});
	});
});
