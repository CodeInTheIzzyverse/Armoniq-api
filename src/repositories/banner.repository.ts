import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Banner, BannerDocument } from '../database/schemas/banner.schema';
import {
	BannerModel,
	CreateBannerModel,
	UpdateBannerModel,
} from '../models/banner.model';

@Injectable()
export class BannerRepository {
	constructor(
		@InjectModel(Banner.name)
		private readonly bannerModel: Model<BannerDocument>,
	) {}

	async create(data: CreateBannerModel): Promise<BannerModel> {
		const created = new this.bannerModel({
			title: data.title,
			description: data.description,
			image: data.image,
			link: data.link,
			position: data.position ?? 0,
			isActive: data.isActive ?? true,
			startAt: data.startAt,
			endAt: data.endAt,
		});

		const saved = await created.save();
		return this.mapToModel(saved);
	}

	async findById(id: string): Promise<BannerModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}

		const doc = await this.bannerModel.findById(id).lean().exec();
		return doc ? this.mapToModel(doc) : null;
	}

	async findAll(
		filter: { isActive?: boolean } = {},
		page: number = 1,
		limit: number = 20,
	): Promise<{ items: BannerModel[]; total: number }> {
		const query: Record<string, unknown> = {};

		if (filter.isActive !== undefined) {
			query.isActive = filter.isActive;
		}

		const skip = (page - 1) * limit;

		const [docs, total] = await Promise.all([
			this.bannerModel
				.find(query)
				.sort({ position: 1, createdAt: -1 })
				.skip(skip)
				.limit(limit)
				.lean()
				.exec(),
			this.bannerModel.countDocuments(query).exec(),
		]);

		return {
			items: docs.map((doc) => this.mapToModel(doc)),
			total,
		};
	}

	async findActive(): Promise<BannerModel[]> {
		const now = new Date();
		const query: Record<string, unknown> = {
			isActive: true,
			$and: [
				{
					$or: [
						{ startAt: null },
						{ startAt: { $exists: false } },
						{ startAt: { $lte: now } },
					],
				},
				{
					$or: [
						{ endAt: null },
						{ endAt: { $exists: false } },
						{ endAt: { $gte: now } },
					],
				},
			],
		};

		const docs = await this.bannerModel
			.find(query)
			.sort({ position: 1, createdAt: -1 })
			.lean()
			.exec();

		return docs.map((doc) => this.mapToModel(doc));
	}

	async update(
		id: string,
		data: UpdateBannerModel,
	): Promise<BannerModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}

		const updateData: Record<string, unknown> = { ...data };
		delete updateData.id;

		const updated = await this.bannerModel
			.findByIdAndUpdate(
				id,
				{ $set: updateData },
				{ returnDocument: 'after' },
			)
			.lean()
			.exec();

		return updated ? this.mapToModel(updated) : null;
	}

	async delete(id: string): Promise<boolean> {
		if (!Types.ObjectId.isValid(id)) {
			return false;
		}

		const result = await this.bannerModel.findByIdAndDelete(id).exec();
		return !!result;
	}

	private mapToModel(rawDoc: {
		_id: Types.ObjectId | string;
		title: string;
		description?: string;
		image: string;
		link?: string;
		position: number;
		isActive: boolean;
		startAt?: Date;
		endAt?: Date;
		createdAt?: Date;
		updatedAt?: Date;
	}): BannerModel {
		return {
			id: rawDoc._id.toString(),
			title: rawDoc.title,
			description: rawDoc.description,
			image: rawDoc.image,
			link: rawDoc.link,
			position: rawDoc.position,
			isActive: rawDoc.isActive,
			startAt: rawDoc.startAt,
			endAt: rawDoc.endAt,
			createdAt: rawDoc.createdAt ?? new Date(),
			updatedAt: rawDoc.updatedAt ?? new Date(),
		};
	}
}
