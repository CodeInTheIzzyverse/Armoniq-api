import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryTestHelper } from '../../helpers/mongo-memory.helper';
import { ProductRepository } from '../../../src/repositories/product.repository';
import {
	Product,
	ProductDocument,
	ProductSchema,
} from '../../../src/database/schemas/product.schema';

describe('ProductRepository (Integration with Real MongoDB)', () => {
	let repository: ProductRepository;
	let productModel: mongoose.Model<ProductDocument>;
	const dummyCategoryId = new mongoose.Types.ObjectId().toString();

	beforeAll(async () => {
		await MongoMemoryTestHelper.start();
		productModel = (mongoose.models.Product ||
			mongoose.model<Product>(
				'Product',
				ProductSchema,
			)) as unknown as mongoose.Model<ProductDocument>;
		repository = new ProductRepository(productModel);
	});

	afterAll(async () => {
		await MongoMemoryTestHelper.stop();
	});

	afterEach(async () => {
		await MongoMemoryTestHelper.clearDatabase();
	});

	it('should create and retrieve a product by slug and id', async () => {
		const created = await repository.create({
			name: 'Gibson Les Paul Standard',
			slug: 'gibson-les-paul-standard',
			price: 2499.99,
			stock: 5,
			categoryId: dummyCategoryId,
			isActive: true,
			isFeatured: true,
		});

		expect(created.id).toBeDefined();
		expect(created.slug).toBe('gibson-les-paul-standard');
		expect(created.stock).toBe(5);

		const bySlug = await repository.findBySlug('gibson-les-paul-standard');
		expect(bySlug).not.toBeNull();
		expect(bySlug?.name).toBe('Gibson Les Paul Standard');

		const byId = await repository.findById(created.id);
		expect(byId).not.toBeNull();
		expect(byId?.name).toBe('Gibson Les Paul Standard');
	});

	it('should filter products by price range and search term with pagination', async () => {
		await repository.create({
			name: 'Yamaha Acoustic Guitar FG800',
			slug: 'yamaha-fg800',
			price: 229.99,
			stock: 10,
			categoryId: dummyCategoryId,
			isActive: true,
		});

		await repository.create({
			name: 'Taylor 214ce Acoustic Guitar',
			slug: 'taylor-214ce',
			price: 1199.99,
			stock: 4,
			categoryId: dummyCategoryId,
			isActive: true,
		});

		await repository.create({
			name: 'Martin D-28 Acoustic Guitar',
			slug: 'martin-d28',
			price: 3199.99,
			stock: 2,
			categoryId: dummyCategoryId,
			isActive: true,
		});

		// 1. Filter by search term
		const searchResult = await repository.findAll(
			{ search: 'Taylor' },
			0,
			10,
		);
		expect(searchResult.total).toBe(1);
		expect(searchResult.products[0].name).toContain('Taylor');

		// 2. Filter by price range ($200 - $1500)
		const priceResult = await repository.findAll(
			{ minPrice: 200, maxPrice: 1500 },
			0,
			10,
		);
		expect(priceResult.total).toBe(2);

		// 3. Test pagination and sorting
		const paginatedResult = await repository.findAll({}, 0, 2, {
			sortBy: 'price',
			sortOrder: 'asc',
		});
		expect(paginatedResult.products.length).toBe(2);
		expect(paginatedResult.total).toBe(3);
		expect(paginatedResult.products[0].price).toBe(229.99);
	});

	it('should update stock atomically', async () => {
		const product = await repository.create({
			name: 'Roland FP-30X Digital Piano',
			slug: 'roland-fp30x',
			price: 749.99,
			stock: 10,
			categoryId: dummyCategoryId,
			isActive: true,
		});

		const updated = await repository.update(product.id, { stock: 7 });
		expect(updated).not.toBeNull();
		expect(updated?.stock).toBe(7);
	});

	it('should soft delete product', async () => {
		const product = await repository.create({
			name: 'Discontinued Mic',
			slug: 'discontinued-mic',
			price: 99.99,
			stock: 0,
			categoryId: dummyCategoryId,
			isActive: true,
		});

		const softDeleted = await repository.softDelete(product.id);
		expect(softDeleted?.isActive).toBe(false);

		const activeOnly = await repository.findAll({ isActive: true }, 0, 10);
		expect(
			activeOnly.products.some((p) => p.id === product.id),
			'Product should not be in active list',
		).toBe(false);
	});
});
