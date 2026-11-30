import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
	Favorite,
	FavoriteDocument,
} from '../database/schemas/favorite.schema';
import { FavoriteModel } from '../models/favorite.model';

@Injectable()
export class FavoriteRepository {
	constructor(
		@InjectModel(Favorite.name)
		private readonly favoriteModel: Model<FavoriteDocument>,
	) {}

	async create(userId: string, productId: string): Promise<FavoriteModel> {
		const created = new this.favoriteModel({
			userId: new Types.ObjectId(userId),
			productId: new Types.ObjectId(productId),
		});

		const saved = await created.save();
		return this.mapToModel(saved);
	}

	async findByUserIdAndProductId(
		userId: string,
		productId: string,
	): Promise<FavoriteModel | null> {
		if (
			!Types.ObjectId.isValid(userId) ||
			!Types.ObjectId.isValid(productId)
		) {
			return null;
		}

		const doc = await this.favoriteModel
			.findOne({
				userId: new Types.ObjectId(userId),
				productId: new Types.ObjectId(productId),
			})
			.lean()
			.exec();

		return doc ? this.mapToModel(doc) : null;
	}

	async findAllByUserId(
		userId: string,
		page: number = 1,
		limit: number = 10,
	): Promise<{ items: FavoriteModel[]; total: number }> {
		if (!Types.ObjectId.isValid(userId)) {
			return { items: [], total: 0 };
		}

		const filter = { userId: new Types.ObjectId(userId) };
		const skip = (page - 1) * limit;

		const [docs, total] = await Promise.all([
			this.favoriteModel
				.find(filter)
				.sort({ createdAt: -1 })
				.skip(skip)
				.limit(limit)
				.lean()
				.exec(),
			this.favoriteModel.countDocuments(filter).exec(),
		]);

		return {
			items: docs.map((doc) => this.mapToModel(doc)),
			total,
		};
	}

	async delete(userId: string, productId: string): Promise<boolean> {
		if (
			!Types.ObjectId.isValid(userId) ||
			!Types.ObjectId.isValid(productId)
		) {
			return false;
		}

		const result = await this.favoriteModel
			.deleteOne({
				userId: new Types.ObjectId(userId),
				productId: new Types.ObjectId(productId),
			})
			.exec();

		return (result.deletedCount ?? 0) > 0;
	}

	async countByUserId(userId: string): Promise<number> {
		if (!Types.ObjectId.isValid(userId)) {
			return 0;
		}
		return this.favoriteModel
			.countDocuments({ userId: new Types.ObjectId(userId) })
			.exec();
	}

	private mapToModel(rawDoc: {
		_id: Types.ObjectId | string;
		userId: Types.ObjectId | string;
		productId: Types.ObjectId | string;
		createdAt?: Date;
		updatedAt?: Date;
	}): FavoriteModel {
		return {
			id: rawDoc._id.toString(),
			userId: rawDoc.userId.toString(),
			productId: rawDoc.productId.toString(),
			createdAt: rawDoc.createdAt ?? new Date(),
			updatedAt: rawDoc.updatedAt ?? new Date(),
		};
	}
}
