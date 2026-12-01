import { describe, expect, it, afterEach } from 'vitest';
import {
	appConfig,
	authConfig,
	cloudinaryConfig,
	databaseConfig,
	emailConfig,
	googleMapsConfig,
	paymentConfig,
	swaggerConfig,
	validate,
} from '../../../src/config';

describe('Configuration Loaders & Environment Validation', () => {
	const originalEnv = { ...process.env };

	afterEach(() => {
		process.env = { ...originalEnv };
	});

	it('loads appConfig with production-safe defaults', () => {
		process.env.NODE_ENV = 'production';
		process.env.PORT = '8080';
		process.env.FRONTEND_URLS =
			' https://armoniq.com/ , https://admin.armoniq.com/// ';
		delete process.env.TRUST_PROXY;
		delete process.env.SWAGGER_ENABLED;
		delete process.env.LOG_LEVEL;

		const cfg = appConfig();
		expect(cfg.port).toBe(8080);
		expect(cfg.nodeEnv).toBe('production');
		expect(cfg.frontendUrls).toEqual([
			'https://armoniq.com',
			'https://admin.armoniq.com',
		]);
		expect(cfg.trustProxy).toBe(true);
		expect(cfg.swaggerEnabled).toBe(false);
		expect(cfg.logLevel).toBe('log');
	});

	it('parses explicit boolean flags in appConfig', () => {
		process.env.NODE_ENV = 'production';
		process.env.TRUST_PROXY = 'false';
		process.env.SWAGGER_ENABLED = 'true';

		const cfg = appConfig();
		expect(cfg.trustProxy).toBe(false);
		expect(cfg.swaggerEnabled).toBe(true);
	});

	it('loads auth, database, cloudinary, email, googleMaps, payment, and swagger configs', () => {
		process.env.NODE_ENV = 'test';
		expect(authConfig()).toHaveProperty('jwtAccessSecret');
		expect(databaseConfig()).toHaveProperty('uri');
		expect(cloudinaryConfig()).toHaveProperty('cloudName');
		expect(emailConfig()).toHaveProperty('mailFrom');
		expect(googleMapsConfig()).toHaveProperty('apiKey');
		expect(paymentConfig()).toHaveProperty('wompiBaseUrl');
		expect(swaggerConfig()).toHaveProperty('title');
	});

	it('validates valid environment variables and rejects invalid ones', () => {
		const valid = validate({
			NODE_ENV: 'production',
			PORT: '4000',
			API_PREFIX: 'api',
			WOMPI_BASE_URL: 'https://sandbox.wompi.co/v1',
			TRUST_PROXY: 'true',
			SWAGGER_ENABLED: 'false',
		});

		expect(valid.NODE_ENV).toBe('production');
		expect(valid.PORT).toBe(4000);

		expect(() =>
			validate({
				NODE_ENV: 'invalid-env',
			}),
		).toThrow('Environment validation failed');
	});
});
