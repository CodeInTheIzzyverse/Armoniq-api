import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Cart, CartDocument } from '../database/schemas/cart.schema';
import { CartItemModel, CartModel } from '../models/cart.model';

export type CartItemInput = Pick<
	CartItemModel,
	'productId' | 'quantity' | 'price'
>;

@Injectable()
export class CartRepository {
	constructor(
		@InjectModel(Cart.name)
		private readonly cartModel: Model<CartDocument>,
	) {}

	async findByUserId(userId: string): Promise<CartModel | null> {
		if (!Types.ObjectId.isValid(userId)) {
			return null;
		}
		const doc = await this.cartModel
			.findOne({ userId: new Types.ObjectId(userId) })
			.lean()
			.exec();

		return doc ? this.mapToModel(doc) : null;
	}

	async create(
		userId: string,
		items: CartItemInput[] = [],
	): Promise<CartModel> {
		const created = new this.cartModel({
			userId: new Types.ObjectId(userId),
			items: items.map((item) => ({
				productId: new Types.ObjectId(item.productId),
				quantity: item.quantity,
				price: item.price,
			})),
		});

		const saved = await created.save();
		return this.mapToModel(saved);
	}

	async updateItems(
		userId: string,
		items: CartItemInput[],
	): Promise<CartModel | null> {
		if (!Types.ObjectId.isValid(userId)) {
			return null;
		}

		const mappedItems = items.map((item) => ({
			productId: new Types.ObjectId(item.productId),
			quantity: item.quantity,
			price: item.price,
		}));

		const updated = await this.cartModel
			.findOneAndUpdate(
				{ userId: new Types.ObjectId(userId) },
				{ $set: { items: mappedItems } },
				{ returnDocument: 'after', upsert: true },
			)
			.lean()
			.exec();

		return updated ? this.mapToModel(updated) : null;
	}

	async clear(userId: string): Promise<CartModel | null> {
		return this.updateItems(userId, []);
	}

	async deleteByUserId(userId: string): Promise<boolean> {
		if (!Types.ObjectId.isValid(userId)) {
			return false;
		}
		const result = await this.cartModel
			.deleteOne({ userId: new Types.ObjectId(userId) })
			.exec();
		return (result.deletedCount ?? 0) > 0;
	}

	private mapToModel(rawDoc: {
		_id: Types.ObjectId | string;
		userId: Types.ObjectId | string;
		items?: Array<{
			productId: Types.ObjectId | string;
			quantity: number;
			price: number;
		}>;
		createdAt?: Date;
		updatedAt?: Date;
	}): CartModel {
		const items: CartItemModel[] = (rawDoc.items ?? []).map((item) => {
			const price = item.price;
			const quantity = item.quantity;
			const subtotal = Math.round(price * quantity * 100) / 100;
			return {
				productId: item.productId.toString(),
				quantity,
				price,
				subtotal,
			};
		});

		const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
		const subtotal =
			Math.round(
				items.reduce((sum, item) => sum + item.subtotal, 0) * 100,
			) / 100;

		return {
			id: rawDoc._id.toString(),
			userId: rawDoc.userId.toString(),
			items,
			totalItems,
			subtotal,
			createdAt: rawDoc.createdAt ?? new Date(),
			updatedAt: rawDoc.updatedAt ?? new Date(),
		};
	}
}
