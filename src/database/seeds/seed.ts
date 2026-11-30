import mongoose from 'mongoose';
import { slugify } from '../../utils/slug';
import {
	Category,
	CategorySchema,
	Subcategory,
	SubcategorySchema,
	Product,
	ProductSchema,
} from '../schemas';
import { SEED_CATEGORIES, SEED_PRODUCTS } from './seed.data';

try {
	if (typeof process.loadEnvFile === 'function') {
		process.loadEnvFile();
	}
} catch {
	// .env file might not exist in some environments or already be loaded
}

const CategoryModel = mongoose.model(Category.name, CategorySchema);
const SubcategoryModel = mongoose.model(Subcategory.name, SubcategorySchema);
const ProductModel = mongoose.model(Product.name, ProductSchema);

export async function runSeed(): Promise<void> {
	const mongoUri = process.env.MONGODB_URI;
	if (!mongoUri) {
		throw new Error('MONGODB_URI environment variable is not defined.');
	}

	console.log('Connecting to MongoDB...');
	await mongoose.connect(mongoUri);
	console.log('Connected to MongoDB.');

	try {
		console.log('Clearing existing product catalog collections...');
		await ProductModel.deleteMany({});
		await SubcategoryModel.deleteMany({});
		await CategoryModel.deleteMany({});
		console.log('Collections cleared.');

		console.log('Seeding categories and subcategories...');
		const categoryMap = new Map<string, mongoose.Types.ObjectId>();
		const subcategoryMap = new Map<string, mongoose.Types.ObjectId>();

		for (const catData of SEED_CATEGORIES) {
			const category = await CategoryModel.create({
				name: catData.name,
				slug: slugify(catData.name),
				description: catData.description,
				image: catData.image,
				isActive: true,
			});
			categoryMap.set(catData.name, category._id);

			for (const subData of catData.subcategories) {
				const subcategory = await SubcategoryModel.create({
					name: subData.name,
					slug: slugify(subData.name),
					description: subData.description,
					image: subData.image,
					categoryId: category._id,
					isActive: true,
				});
				subcategoryMap.set(
					`${catData.name}::${subData.name}`,
					subcategory._id,
				);
			}
		}

		console.log(
			`Seeded ${categoryMap.size} categories and ${subcategoryMap.size} subcategories.`,
		);

		console.log('Seeding products...');
		let productCount = 0;
		for (const prodData of SEED_PRODUCTS) {
			const categoryId = categoryMap.get(prodData.categoryName);
			const subcategoryId = subcategoryMap.get(
				`${prodData.categoryName}::${prodData.subcategoryName}`,
			);

			if (!categoryId || !subcategoryId) {
				throw new Error(
					`Category/Subcategory mapping not found for product: ${prodData.name} (${prodData.categoryName} -> ${prodData.subcategoryName})`,
				);
			}

			await ProductModel.create({
				name: prodData.name,
				slug: slugify(prodData.name),
				description: prodData.description,
				price: prodData.price,
				stock: prodData.stock,
				categoryId,
				subcategoryId,
				images: prodData.images ?? [],
				isFeatured: prodData.isFeatured,
				rating: prodData.rating,
				reviewCount: prodData.reviewCount,
				specifications: prodData.specifications,
				isActive: true,
			});
			productCount++;
		}

		console.log(`Seeded ${productCount} products.`);
		console.log('Seed completed successfully!');
	} finally {
		await mongoose.disconnect();
		console.log('Disconnected from MongoDB.');
	}
}

if (require.main === module) {
	runSeed()
		.then(() => {
			process.exit(0);
		})
		.catch((err) => {
			console.error('Seed script failed:', err);
			process.exit(1);
		});
}
