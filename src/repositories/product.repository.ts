import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Product, ProductDocument } from '../database/schemas/product.schema';
import {
	CreateProductModel,
	ProductFilter,
	ProductModel,
	ProductSort,
	UpdateProductModel,
} from '../models/product.model';

@Injectable()
export class ProductRepository {
	constructor(
		@InjectModel(Product.name)
		private readonly productModel: Model<ProductDocument>,
	) {}

	async create(data: CreateProductModel): Promise<ProductModel> {
		const created = new this.productModel({
			...data,
			categoryId: new Types.ObjectId(data.categoryId),
			subcategoryId: data.subcategoryId
				? new Types.ObjectId(data.subcategoryId)
				: undefined,
		});
		const saved = await created.save();
		return this.mapToModel(saved);
	}

	async findById(id: string): Promise<ProductModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}
		const doc = await this.productModel.findById(id).lean().exec();
		return doc ? this.mapToModel(doc as ProductDocument) : null;
	}

	async findBySlug(slug: string): Promise<ProductModel | null> {
		const doc = await this.productModel
			.findOne({ slug: slug.toLowerCase() })
			.lean()
			.exec();
		return doc ? this.mapToModel(doc as ProductDocument) : null;
	}

	async update(
		id: string,
		data: UpdateProductModel,
	): Promise<ProductModel | null> {
		if (!Types.ObjectId.isValid(id)) {
			return null;
		}
		const updateData: Record<string, unknown> = { ...data };
		if (data.categoryId && Types.ObjectId.isValid(data.categoryId)) {
			updateData.categoryId = new Types.ObjectId(data.categoryId);
		}
		if (data.subcategoryId && Types.ObjectId.isValid(data.subcategoryId)) {
			updateData.subcategoryId = new Types.ObjectId(data.subcategoryId);
		}

		const updated = await this.productModel
			.findByIdAndUpdate(
				id,
				{ $set: updateData },
				{ returnDocument: 'after' },
			)
			.lean()
			.exec();

		return updated ? this.mapToModel(updated as ProductDocument) : null;
	}

	async delete(id: string): Promise<boolean> {
		if (!Types.ObjectId.isValid(id)) {
			return false;
		}
		const result = await this.productModel.findByIdAndDelete(id).exec();
		return !!result;
	}

	async softDelete(id: string): Promise<ProductModel | null> {
		return this.update(id, { isActive: false });
	}

	async findAll(
		filter: ProductFilter,
		skip: number,
		limit: number,
		sort?: ProductSort,
	): Promise<{ products: ProductModel[]; total: number }> {
		const mongoFilter = this.buildFilter(filter);

		const sortField = sort?.sortBy || 'createdAt';
		const sortDirection = sort?.sortOrder === 'asc' ? 1 : -1;
		const sortObj: Record<string, 1 | -1> = { [sortField]: sortDirection };

		const [docs, total] = await Promise.all([
			this.productModel
				.find(mongoFilter)
				.sort(sortObj)
				.skip(skip)
				.limit(limit)
				.lean()
				.exec(),
			this.productModel.countDocuments(mongoFilter).exec(),
		]);

		return {
			products: docs.map((doc) =>
				this.mapToModel(doc as ProductDocument),
			),
			total,
		};
	}

	async findFeatured(limit: number = 8): Promise<ProductModel[]> {
		const docs = await this.productModel
			.find({ isFeatured: true, isActive: true })
			.sort({ rating: -1, createdAt: -1 })
			.limit(limit)
			.lean()
			.exec();

		return docs.map((doc) => this.mapToModel(doc as ProductDocument));
	}

	async countByCategoryId(categoryId: string): Promise<number> {
		if (!Types.ObjectId.isValid(categoryId)) {
			return 0;
		}
		return this.productModel
			.countDocuments({ categoryId: new Types.ObjectId(categoryId) })
			.exec();
	}

	async countBySubcategoryId(subcategoryId: string): Promise<number> {
		if (!Types.ObjectId.isValid(subcategoryId)) {
			return 0;
		}
		return this.productModel
			.countDocuments({
				subcategoryId: new Types.ObjectId(subcategoryId),
			})
			.exec();
	}

	async existsBySlug(slug: string, excludeId?: string): Promise<boolean> {
		const filter: Record<string, unknown> = { slug: slug.toLowerCase() };
		if (excludeId && Types.ObjectId.isValid(excludeId)) {
			filter._id = { $ne: new Types.ObjectId(excludeId) };
		}
		const count = await this.productModel.countDocuments(filter).exec();
		return count > 0;
	}

	async existsById(id: string): Promise<boolean> {
		if (!Types.ObjectId.isValid(id)) {
			return false;
		}
		const count = await this.productModel
			.countDocuments({ _id: new Types.ObjectId(id) })
			.exec();
		return count > 0;
	}

	private buildFilter(filter: ProductFilter): Record<string, unknown> {
		const mongoFilter: Record<string, unknown> = {};

		if (filter.isActive !== undefined) {
			mongoFilter.isActive = filter.isActive;
		}

		if (filter.isFeatured !== undefined) {
			mongoFilter.isFeatured = filter.isFeatured;
		}

		if (filter.categoryId && Types.ObjectId.isValid(filter.categoryId)) {
			mongoFilter.categoryId = new Types.ObjectId(filter.categoryId);
		}

		if (
			filter.subcategoryId &&
			Types.ObjectId.isValid(filter.subcategoryId)
		) {
			mongoFilter.subcategoryId = new Types.ObjectId(
				filter.subcategoryId,
			);
		}

		if (filter.minPrice !== undefined || filter.maxPrice !== undefined) {
			const priceFilter: Record<string, number> = {};
			if (filter.minPrice !== undefined) {
				priceFilter.$gte = filter.minPrice;
			}
			if (filter.maxPrice !== undefined) {
				priceFilter.$lte = filter.maxPrice;
			}
			mongoFilter.price = priceFilter;
		}

		if (filter.minRating !== undefined) {
			mongoFilter.rating = { $gte: filter.minRating };
		}

		if (filter.inStock === true) {
			mongoFilter.stock = { $gt: 0 };
		} else if (filter.inStock === false) {
			mongoFilter.stock = 0;
		}

		if (filter.search && filter.search.trim().length > 0) {
			const term = filter.search.trim();
			mongoFilter.$or = [
				{ name: { $regex: term, $options: 'i' } },
				{ description: { $regex: term, $options: 'i' } },
			];
		}

		return mongoFilter;
	}

	private mapToModel(doc: ProductDocument): ProductModel {
		return {
			id: doc._id.toString(),
			name: doc.name,
			slug: doc.slug,
			description: doc.description,
			price: doc.price,
			stock: doc.stock,
			images: (doc.images || []).map((img) => ({
				url: img.url,
				publicId: img.publicId,
				alt: img.alt,
				order: img.order,
				width: img.width,
				height: img.height,
				format: img.format,
				bytes: img.bytes,
				resourceType: img.resourceType,
			})),
			categoryId: doc.categoryId.toString(),
			subcategoryId: doc.subcategoryId?.toString(),
			specifications: doc.specifications,
			rating: doc.rating,
			reviewCount: doc.reviewCount,
			isFeatured: doc.isFeatured,
			isActive: doc.isActive,
			createdAt: doc.createdAt,
			updatedAt: doc.updatedAt,
		};
	}
}
