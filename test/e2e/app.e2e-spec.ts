import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { MongoMemoryTestHelper } from '../helpers/mongo-memory.helper';
import { TestAppHelper } from '../helpers/test-app.helper';

describe('AppController (e2e)', () => {
	let app: INestApplication;

	beforeAll(async () => {
		const mongoUri = await MongoMemoryTestHelper.start();
		app = await TestAppHelper.create(mongoUri);
	});

	afterAll(async () => {
		if (app) {
			await app.close();
		}
		await MongoMemoryTestHelper.stop();
	});

	it('/api/v1/health (GET)', async () => {
		const res = await request(app.getHttpServer())
			.get('/api/v1/health')
			.expect(200);

		expect(res.body).toHaveProperty('status');
	});

	it('enforces secure HTTP headers on all responses', async () => {
		const res = await request(app.getHttpServer())
			.get('/api/v1/health')
			.expect(200);

		// Frameguard (clickjacking mitigation)
		expect(res.headers['x-frame-options']).toBe('DENY');
		// MIME-type sniffing mitigation
		expect(res.headers['x-content-type-options']).toBe('nosniff');
		// HSTS
		expect(res.headers['strict-transport-security']).toContain(
			'max-age=31536000',
		);
		// Referrer policy
		expect(res.headers['referrer-policy']).toBe(
			'strict-origin-when-cross-origin',
		);
		// Permissions policy
		expect(res.headers['permissions-policy']).toBe(
			'camera=(), microphone=(), geolocation=(self)',
		);
		// Conceal backend technology
		expect(res.headers['x-powered-by']).toBeUndefined();
	});

	it('skips rate limiting on health probes and enforces strict limits on password reset', async () => {
		const mongoUri = await MongoMemoryTestHelper.start();
		const throttledApp = await TestAppHelper.create(mongoUri, {
			enableThrottler: true,
		});

		try {
			for (let i = 0; i < 10; i++) {
				await request(throttledApp.getHttpServer())
					.get('/api/v1/health/live')
					.expect(200);
			}

			for (let i = 0; i < 3; i++) {
				await request(throttledApp.getHttpServer())
					.post('/api/v1/auth/forgot-password')
					.send({ email: 'rate-limit@armoniq.com' })
					.expect(200);
			}

			await request(throttledApp.getHttpServer())
				.post('/api/v1/auth/forgot-password')
				.send({ email: 'rate-limit@armoniq.com' })
				.expect(429);
		} finally {
			await throttledApp.close();
		}
	});
});
