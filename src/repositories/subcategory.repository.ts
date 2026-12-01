import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
	Subcategory,
	SubcategoryDocument,
} from '../database/schemas/subcategory.schema';
import {
	CreateSubcategoryModel,
	SubcategoryModel,
	UpdateSubcategoryModel,
} from '../models/subcategory.model';

@Injectable()
export class SubcategoryRepository {
	constructor(
		@InjectModel(Subcategory.name)
		private readonly subcategoryModel: Model<SubcategoryDocument>,
	) {}

	async create(data: CreateSubcategoryModel): Promise<SubcategoryModel> {
		const created = new this.subcategoryModel({
			...data,
			categoryId: new Types.ObjectId(data.categoryId),
		});
		const saved = await created.save();
		return this.mapToModel(saved);
	}

	async findAll(
		activeOnly: boolean = false,
		categoryId?: string,
	): Promise<SubcategoryModel[]> {
		const filter: Record<string, unknown> = {};
		if (activeOnly) {
			filter.isActive = true;
		}
		if (categoryId && Types.ObjectId.isValid(categoryId)) {
			filter.categoryId = new Types.ObjectId(categoryId);
		}

		const docs = await this.subcategoryModel
			.find(filter)
			.sort({ name: 1 })
			.lean()
			.exec();

		return docs.map((doc) => this.mapToModel(doc as SubcategoryDocument));
	}

	async findById(id: string): Promise<SubcategoryModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}
		const doc = await this.subcategoryModel.findById(id).lean().exec();
		return doc ? this.mapToModel(doc as SubcategoryDocument) : null;
	}

	async findBySlug(slug: string): Promise<SubcategoryModel | null> {
		const doc = await this.subcategoryModel
			.findOne({ slug: slug.toLowerCase() })
			.lean()
			.exec();
		return doc ? this.mapToModel(doc as SubcategoryDocument) : null;
	}

	async findByCategoryId(
		categoryId: string,
		activeOnly: boolean = false,
	): Promise<SubcategoryModel[]> {
		if (!Types.ObjectId.isValid(categoryId)) {
			return [];
		}
		const filter: Record<string, unknown> = {
			categoryId: new Types.ObjectId(categoryId),
		};
		if (activeOnly) {
			filter.isActive = true;
		}

		const docs = await this.subcategoryModel
			.find(filter)
			.sort({ name: 1 })
			.lean()
			.exec();

		return docs.map((doc) => this.mapToModel(doc as SubcategoryDocument));
	}

	async update(
		id: string,
		data: UpdateSubcategoryModel,
	): Promise<SubcategoryModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}
		const updateData: Record<string, unknown> = { ...data };
		if (data.categoryId && Types.ObjectId.isValid(data.categoryId)) {
			updateData.categoryId = new Types.ObjectId(data.categoryId);
		}

		const updated = await this.subcategoryModel
			.findByIdAndUpdate(
				id,
				{ $set: updateData },
				{ returnDocument: 'after' },
			)
			.lean()
			.exec();

		return updated ? this.mapToModel(updated as SubcategoryDocument) : null;
	}

	async delete(id: string): Promise<boolean> {
		if (!Types.ObjectId.isValid(id)) {
			return false;
		}
		const result = await this.subcategoryModel.findByIdAndDelete(id).exec();
		return !!result;
	}

	async countByCategoryId(categoryId: string): Promise<number> {
		if (!Types.ObjectId.isValid(categoryId)) {
			return 0;
		}
		return this.subcategoryModel
			.countDocuments({ categoryId: new Types.ObjectId(categoryId) })
			.exec();
	}

	async existsBySlug(slug: string, excludeId?: string): Promise<boolean> {
		const filter: Record<string, unknown> = { slug: slug.toLowerCase() };
		if (excludeId && Types.ObjectId.isValid(excludeId)) {
			filter._id = { $ne: new Types.ObjectId(excludeId) };
		}
		const count = await this.subcategoryModel.countDocuments(filter).exec();
		return count > 0;
	}

	async existsById(id: string): Promise<boolean> {
		if (!Types.ObjectId.isValid(id)) {
			return false;
		}
		const count = await this.subcategoryModel
			.countDocuments({ _id: new Types.ObjectId(id) })
			.exec();
		return count > 0;
	}

	private mapToModel(doc: SubcategoryDocument): SubcategoryModel {
		return {
			id: doc._id.toString(),
			name: doc.name,
			slug: doc.slug,
			categoryId: doc.categoryId.toString(),
			description: doc.description,
			image: doc.image,
			isActive: doc.isActive,
			createdAt: doc.createdAt,
			updatedAt: doc.updatedAt,
		};
	}
}
