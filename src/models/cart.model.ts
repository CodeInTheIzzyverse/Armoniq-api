import { ProductModel } from './product.model';

export interface CartItemModel {
	productId: string;
	quantity: number;
	price: number;
	subtotal: number;
	product?: ProductModel;
}

export interface CartModel {
	id: string;
	userId: string;
	items: CartItemModel[];
	totalItems: number;
	subtotal: number;
	createdAt: Date;
	updatedAt: Date;
}
