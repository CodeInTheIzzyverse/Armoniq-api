import {
	BadRequestException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import {
	AddToCartDto,
	CartItemResponseDto,
	CartResponseDto,
	CartValidationIssueDto,
	CartValidationResponseDto,
	UpdateCartItemDto,
} from '../dto/cart';
import { CartModel } from '../models/cart.model';
import { ProductRepository } from '../repositories/product.repository';
import { CartItemInput, CartRepository } from '../repositories/cart.repository';

@Injectable()
export class CartService {
	constructor(
		private readonly cartRepository: CartRepository,
		private readonly productRepository: ProductRepository,
	) {}

	async getCart(userId: string): Promise<CartResponseDto> {
		const cart = await this.getOrCreateCart(userId);
		return this.buildCartResponse(cart);
	}

	async addToCart(
		userId: string,
		dto: AddToCartDto,
	): Promise<CartResponseDto> {
		const product = await this.productRepository.findById(dto.productId);
		if (!product) {
			throw new NotFoundException(
				`Product with ID "${dto.productId}" not found`,
			);
		}

		if (!product.isActive) {
			throw new BadRequestException('Product is currently not available');
		}

		if (product.stock < dto.quantity) {
			throw new BadRequestException(
				`Insufficient stock. Available: ${product.stock}, requested: ${dto.quantity}`,
			);
		}

		const cart = await this.getOrCreateCart(userId);
		const existingItemIndex = cart.items.findIndex(
			(item) => item.productId === dto.productId,
		);

		const updatedItems: CartItemInput[] = cart.items.map((item) => ({
			productId: item.productId,
			quantity: item.quantity,
			price: item.price,
		}));

		if (existingItemIndex > -1) {
			const existingItem = updatedItems[existingItemIndex];
			const newQuantity = existingItem.quantity + dto.quantity;

			if (newQuantity > product.stock) {
				throw new BadRequestException(
					`Cannot add ${dto.quantity} more. Total requested (${newQuantity}) exceeds available stock (${product.stock})`,
				);
			}

			updatedItems[existingItemIndex] = {
				...existingItem,
				quantity: newQuantity,
				price: product.price,
			};
		} else {
			updatedItems.push({
				productId: product.id,
				quantity: dto.quantity,
				price: product.price,
			});
		}

		const updatedCart = await this.cartRepository.updateItems(
			userId,
			updatedItems,
		);
		return this.buildCartResponse(updatedCart ?? cart);
	}

	async updateItemQuantity(
		userId: string,
		productId: string,
		dto: UpdateCartItemDto,
	): Promise<CartResponseDto> {
		if (dto.quantity <= 0) {
			return this.removeItem(userId, productId);
		}

		const product = await this.productRepository.findById(productId);
		if (!product) {
			throw new NotFoundException(
				`Product with ID "${productId}" not found`,
			);
		}

		if (dto.quantity > product.stock) {
			throw new BadRequestException(
				`Requested quantity (${dto.quantity}) exceeds available stock (${product.stock})`,
			);
		}

		const cart = await this.getOrCreateCart(userId);
		const existingItemIndex = cart.items.findIndex(
			(item) => item.productId === productId,
		);

		if (existingItemIndex === -1) {
			throw new NotFoundException(
				`Product with ID "${productId}" is not in the cart`,
			);
		}

		const updatedItems: CartItemInput[] = cart.items.map((item) => ({
			productId: item.productId,
			quantity: item.quantity,
			price: item.price,
		}));
		updatedItems[existingItemIndex] = {
			productId,
			quantity: dto.quantity,
			price: product.price,
		};

		const updatedCart = await this.cartRepository.updateItems(
			userId,
			updatedItems,
		);
		return this.buildCartResponse(updatedCart ?? cart);
	}

	async removeItem(
		userId: string,
		productId: string,
	): Promise<CartResponseDto> {
		const cart = await this.getOrCreateCart(userId);
		const updatedItems: CartItemInput[] = cart.items
			.filter((item) => item.productId !== productId)
			.map((item) => ({
				productId: item.productId,
				quantity: item.quantity,
				price: item.price,
			}));

		const updatedCart = await this.cartRepository.updateItems(
			userId,
			updatedItems,
		);
		return this.buildCartResponse(updatedCart ?? cart);
	}

	async clearCart(userId: string): Promise<CartResponseDto> {
		const updatedCart = await this.cartRepository.clear(userId);
		return this.buildCartResponse(
			updatedCart ?? {
				id: '',
				userId,
				items: [],
				totalItems: 0,
				subtotal: 0,
				createdAt: new Date(),
				updatedAt: new Date(),
			},
		);
	}

	async validateCart(userId: string): Promise<CartValidationResponseDto> {
		const cart = await this.getOrCreateCart(userId);
		const issues: CartValidationIssueDto[] = [];

		for (const item of cart.items) {
			const product = await this.productRepository.findById(
				item.productId,
			);

			if (!product) {
				issues.push({
					productId: item.productId,
					type: 'OUT_OF_STOCK',
					message: 'Product is no longer available',
					availableStock: 0,
				});
				continue;
			}

			if (!product.isActive) {
				issues.push({
					productId: item.productId,
					productName: product.name,
					type: 'INACTIVE',
					message: 'Product is currently inactive',
				});
			} else if (product.stock <= 0) {
				issues.push({
					productId: item.productId,
					productName: product.name,
					type: 'OUT_OF_STOCK',
					message: 'Product is out of stock',
					availableStock: 0,
				});
			} else if (item.quantity > product.stock) {
				issues.push({
					productId: item.productId,
					productName: product.name,
					type: 'INSUFFICIENT_STOCK',
					message: `Requested quantity (${item.quantity}) exceeds available stock (${product.stock})`,
					availableStock: product.stock,
				});
			}

			if (item.price !== product.price) {
				issues.push({
					productId: item.productId,
					productName: product.name,
					type: 'PRICE_CHANGED',
					message: `Price changed from $${item.price} to $${product.price}`,
					oldPrice: item.price,
					newPrice: product.price,
				});
			}
		}

		const formattedCart = await this.buildCartResponse(cart);

		return {
			isValid: issues.length === 0,
			issues,
			cart: formattedCart,
		};
	}

	private async getOrCreateCart(userId: string): Promise<CartModel> {
		let cart = await this.cartRepository.findByUserId(userId);
		if (!cart) {
			cart = await this.cartRepository.create(userId, []);
		}
		return cart;
	}

	private async buildCartResponse(cart: CartModel): Promise<CartResponseDto> {
		const items: CartItemResponseDto[] = [];
		let totalItems = 0;
		let subtotal = 0;

		for (const item of cart.items) {
			const product = await this.productRepository.findById(
				item.productId,
			);
			const price = product ? product.price : item.price;
			const itemSubtotal = Math.round(price * item.quantity * 100) / 100;

			totalItems += item.quantity;
			subtotal += itemSubtotal;

			items.push({
				productId: item.productId,
				name: product ? product.name : 'Unknown Product',
				slug: product ? product.slug : '',
				price,
				quantity: item.quantity,
				subtotal: itemSubtotal,
				image: product?.images?.[0]?.url,
				stock: product ? product.stock : 0,
				isActive: product ? product.isActive : false,
			});
		}

		return {
			id: cart.id,
			userId: cart.userId,
			items,
			totalItems,
			subtotal: Math.round(subtotal * 100) / 100,
			updatedAt: cart.updatedAt,
		};
	}
}
