import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { MongoMemoryTestHelper } from '../helpers/mongo-memory.helper';
import { TestAppHelper } from '../helpers/test-app.helper';
import { UserRepository } from '../../src/repositories/user.repository';

describe('Auth & User Lifecycle (e2e)', () => {
	let app: INestApplication;
	let userRepo: UserRepository;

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
	});

	it('should register, enforce email verification, login, read profile, and logout', async () => {
		const agent = request.agent(app.getHttpServer());

		// 1. Register new user
		const regRes = await agent
			.post('/api/v1/auth/register')
			.send({
				firstName: 'Valentina',
				lastName: 'Torres',
				email: 'valentina.e2e@armoniq.com',
				password: 'SecurePassword123!',
			})
			.expect(201);

		expect(regRes.body).toHaveProperty('id');
		expect(regRes.body.email).toBe('valentina.e2e@armoniq.com');

		// 2. Attempt login before email verification -> 401 Unauthorized
		await agent
			.post('/api/v1/auth/login')
			.send({
				email: 'valentina.e2e@armoniq.com',
				password: 'SecurePassword123!',
			})
			.expect(401);

		// 3. Mark email as verified in database
		const user = await userRepo.findByEmail('valentina.e2e@armoniq.com');
		expect(user).not.toBeNull();
		await userRepo.updateEmailVerification(user!.id, true);

		// 4. Successful login
		const loginRes = await agent
			.post('/api/v1/auth/login')
			.send({
				email: 'valentina.e2e@armoniq.com',
				password: 'SecurePassword123!',
			})
			.expect(200);

		expect(loginRes.body.email).toBe('valentina.e2e@armoniq.com');

		// 5. Access protected profile /api/v1/users/me (authenticated via session cookie in agent)
		const profileRes = await agent.get('/api/v1/users/me').expect(200);

		expect(profileRes.body.email).toBe('valentina.e2e@armoniq.com');
		expect(profileRes.body.firstName).toBe('Valentina');

		// 6. Refresh tokens using cookie
		const refreshRes = await agent.post('/api/v1/auth/refresh').expect(200);

		expect(refreshRes.body.email).toBe('valentina.e2e@armoniq.com');

		// 7. Verify session remains valid after refresh
		await agent.get('/api/v1/users/me').expect(200);

		// 8. Logout
		await agent.post('/api/v1/auth/logout').expect(200);
	});

	it('should reject unauthenticated request to protected endpoints with 401', async () => {
		const res = await request(app.getHttpServer())
			.get('/api/v1/users/me')
			.expect(401);

		expect(res.body).toHaveProperty('statusCode', 401);
		expect(res.body).toHaveProperty('message');
		expect(res.body).toHaveProperty('timestamp');
		expect(res.body).toHaveProperty('path');
	});
});
