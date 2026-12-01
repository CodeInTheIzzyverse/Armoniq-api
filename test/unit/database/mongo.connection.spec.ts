import { describe, expect, it, vi } from 'vitest';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import type { Connection } from 'mongoose';
import { MongoConnection } from '../../../src/database/mongo.connection';

describe('MongoConnection', () => {
	it('throws when MONGODB_URI is not configured', () => {
		const configService = {
			get: vi.fn().mockReturnValue({ uri: '' }),
		} as unknown as ConfigService;

		const factory = new MongoConnection(configService);
		expect(() => factory.createMongooseOptions()).toThrow(
			'MONGODB_URI is not defined',
		);
	});

	it('builds mongoose options and attaches lifecycle event listeners', () => {
		const configService = {
			get: vi.fn().mockReturnValue({
				uri: 'mongodb://localhost:27017/armoniq',
				retryAttempts: 3,
				retryDelay: 1000,
				connectTimeoutMS: 5000,
				socketTimeoutMS: 10000,
				serverSelectionTimeoutMS: 5000,
				maxPoolSize: 10,
			}),
		} as unknown as ConfigService;

		const logSpy = vi
			.spyOn(Logger.prototype, 'log')
			.mockImplementation(() => undefined);
		const warnSpy = vi
			.spyOn(Logger.prototype, 'warn')
			.mockImplementation(() => undefined);
		const errorSpy = vi
			.spyOn(Logger.prototype, 'error')
			.mockImplementation(() => undefined);

		const factory = new MongoConnection(configService);
		const options = factory.createMongooseOptions();

		expect(options.uri).toBe('mongodb://localhost:27017/armoniq');
		expect(options.maxPoolSize).toBe(10);

		const listeners: Record<string, (...args: unknown[]) => void> = {};
		const mockConn = {
			on: vi.fn((event: string, cb: (...args: unknown[]) => void) => {
				listeners[event] = cb;
			}),
		} as unknown as Connection;

		const returnedConn = options.connectionFactory?.(mockConn, 'default');
		expect(returnedConn).toBe(mockConn);

		listeners.connected?.();
		listeners.disconnected?.();
		listeners.error?.(new Error('socket dropped'));

		expect(logSpy).toHaveBeenCalledWith('MongoDB connected');
		expect(warnSpy).toHaveBeenCalledWith('MongoDB disconnected');
		expect(errorSpy).toHaveBeenCalledWith(
			'MongoDB connection error',
			expect.any(Error),
		);
	});
});
