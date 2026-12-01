import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { MongoMemoryTestHelper } from '../helpers/mongo-memory.helper';
import { TestAppHelper } from '../helpers/test-app.helper';
import { UserRepository } from '../../src/repositories/user.repository';
import { CategoriesService } from '../../src/services/categories.service';
import { UserRole } from '../../src/enums/user-role.enum';

describe('Products Catalog & Administration (e2e)', () => {
	let app: INestApplication;
	let userRepo: UserRepository;
	let categoriesService: CategoriesService;
	let adminToken: string;
	let clientToken: string;
	let testCategoryId: string;

	beforeAll(async () => {
		const mongoUri = await MongoMemoryTestHelper.start();
		app = await TestAppHelper.create(mongoUri);
		userRepo = app.get(UserRepository);
		categoriesService = app.get(CategoriesService);
	});

	afterAll(async () => {
		if (app) {
			await app.close();
		}
		await MongoMemoryTestHelper.stop();
	});

	beforeEach(async () => {
		await MongoMemoryTestHelper.clearDatabase();

		// Seed category
		const category = await categoriesService.create({
			name: 'Guitarras Eléctricas',
			description: 'Instrumentos de cuerpo sólido y hueco',
		});
		testCategoryId = category.id;

		// Create Admin User
		const admin = await userRepo.create({
			firstName: 'Admin',
			lastName: 'User',
			email: 'admin.products@armoniq.com',
			passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$dummyhash',
			role: UserRole.ADMIN,
			isEmailVerified: true,
			isActive: true,
		});
		adminToken = await TestAppHelper.generateToken(app, admin.id);

		// Create Client User
		const client = await userRepo.create({
			firstName: 'Customer',
			lastName: 'User',
			email: 'client.products@armoniq.com',
			passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$dummyhash',
			role: UserRole.CLIENT,
			isEmailVerified: true,
			isActive: true,
		});
		clientToken = await TestAppHelper.generateToken(app, client.id);
	});

	it('should allow admin to create and update product, and public to browse and filter', async () => {
		// 1. Non-admin blocked from creating product
		await request(app.getHttpServer())
			.post('/api/v1/products')
			.set('Authorization', `Bearer ${clientToken}`)
			.send({
				name: 'Fender Stratocaster Sunburst',
				price: 1299.99,
				stock: 8,
				categoryId: testCategoryId,
			})
			.expect(403);

		// 2. Admin creates product
		const createRes = await request(app.getHttpServer())
			.post('/api/v1/products')
			.set('Authorization', `Bearer ${adminToken}`)
			.send({
				name: 'Fender Stratocaster Sunburst',
				description: 'Guitarra eléctrica clásica serie Player',
				price: 1299.99,
				stock: 8,
				categoryId: testCategoryId,
				isFeatured: true,
			})
			.expect(201);

		expect(createRes.body).toHaveProperty('id');
		expect(createRes.body.slug).toContain('fender-stratocaster-sunburst');
		const productId = createRes.body.id;
		const productSlug = createRes.body.slug;

		// 3. Public get product by slug
		const slugRes = await request(app.getHttpServer())
			.get(`/api/v1/products/slug/${productSlug}`)
			.expect(200);

		expect(slugRes.body.name).toBe('Fender Stratocaster Sunburst');
		expect(slugRes.body.price).toBe(1299.99);

		// 4. Public search and filter
		const searchRes = await request(app.getHttpServer())
			.get('/api/v1/products?search=Stratocaster&minPrice=1000')
			.expect(200);

		expect(searchRes.body.data.length).toBe(1);
		expect(searchRes.body.meta.total).toBe(1);

		// 5. Admin updates stock and price
		const updateRes = await request(app.getHttpServer())
			.patch(`/api/v1/products/${productId}`)
			.set('Authorization', `Bearer ${adminToken}`)
			.send({
				price: 1199.99,
				stock: 5,
			})
			.expect(200);

		expect(updateRes.body.price).toBe(1199.99);
		expect(updateRes.body.stock).toBe(5);
	});
});
