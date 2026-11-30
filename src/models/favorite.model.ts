import { ProductModel } from './product.model';

export interface FavoriteModel {
	id: string;
	userId: string;
	productId: string;
	product?: ProductModel;
	createdAt: Date;
	updatedAt: Date;
}
