import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { MongoMemoryTestHelper } from '../helpers/mongo-memory.helper';
import { TestAppHelper } from '../helpers/test-app.helper';
import { UserRepository } from '../../src/repositories/user.repository';
import { UserRole } from '../../src/enums/user-role.enum';

describe('Categories Management (e2e)', () => {
	let app: INestApplication;
	let userRepo: UserRepository;
	let adminToken: string;
	let clientToken: string;

	beforeAll(async () => {
		const mongoUri = await MongoMemoryTestHelper.start();
		app = await TestAppHelper.create(mongoUri);
		userRepo = app.get(UserRepository);
	});

	afterAll(async () => {
		if (app) {
			await app.close();
		}
		await MongoMemoryTestHelper.stop();
	});

	beforeEach(async () => {
		await MongoMemoryTestHelper.clearDatabase();

		// Create Admin User
		const admin = await userRepo.create({
			firstName: 'Admin',
			lastName: 'User',
			email: 'admin.categories@armoniq.com',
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
			email: 'client.categories@armoniq.com',
			passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$dummyhash',
			role: UserRole.CLIENT,
			isEmailVerified: true,
			isActive: true,
		});
		clientToken = await TestAppHelper.generateToken(app, client.id);
	});

	it('should forbid non-admin from creating categories and allow admin', async () => {
		// 1. Unauthenticated -> 401
		await request(app.getHttpServer())
			.post('/api/v1/categories')
			.send({ name: 'Teclados y Sintetizadores' })
			.expect(401);

		// 2. Client role -> 403 Forbidden
		await request(app.getHttpServer())
			.post('/api/v1/categories')
			.set('Authorization', `Bearer ${clientToken}`)
			.send({ name: 'Teclados y Sintetizadores' })
			.expect(403);

		// 3. Admin role -> 201 Created
		const res = await request(app.getHttpServer())
			.post('/api/v1/categories')
			.set('Authorization', `Bearer ${adminToken}`)
			.send({
				name: 'Teclados y Sintetizadores',
				description: 'Pianos digitales, sintetizadores y workstations',
			})
			.expect(201);

		expect(res.body).toHaveProperty('id');
		expect(res.body.name).toBe('Teclados y Sintetizadores');
		const categoryId = res.body.id;

		// 4. Public listing -> 200 OK
		const listRes = await request(app.getHttpServer())
			.get('/api/v1/categories')
			.expect(200);

		expect(Array.isArray(listRes.body)).toBe(true);
		expect(
			listRes.body.some((c: { id: string }) => c.id === categoryId),
		).toBe(true);

		// 5. Create Subcategory as Admin
		const subRes = await request(app.getHttpServer())
			.post('/api/v1/categories/subcategories')
			.set('Authorization', `Bearer ${adminToken}`)
			.send({
				name: 'Pianos Digitales',
				categoryId,
				description: 'Teclados de 88 teclas con acción de martillo',
			})
			.expect(201);

		expect(subRes.body).toHaveProperty('id');
		expect(subRes.body.name).toBe('Pianos Digitales');
	});
});
