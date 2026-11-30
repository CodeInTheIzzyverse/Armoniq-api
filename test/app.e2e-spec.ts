import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { MongoMemoryTestHelper } from './helpers/mongo-memory.helper';
import { TestAppHelper } from './helpers/test-app.helper';

describe('AppController (e2e)', () => {
	let app: INestApplication;

	beforeAll(async () => {
		const mongoUri = await MongoMemoryTestHelper.start();
		app = await TestAppHelper.create(mongoUri);
	});

	afterAll(async () => {
		await app.close();
		await MongoMemoryTestHelper.stop();
	});

	it('/api/v1/health (GET)', async () => {
		const res = await request(app.getHttpServer())
			.get('/api/v1/health')
			.expect(200);

		expect(res.body).toHaveProperty('status');
	});
});
