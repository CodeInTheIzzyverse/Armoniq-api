import { describe, expect, it, vi, afterEach } from 'vitest';
import {
	CallHandler,
	ExecutionContext,
	HttpException,
	HttpStatus,
	Logger,
} from '@nestjs/common';
import { lastValueFrom, of, throwError } from 'rxjs';
import { LoggingInterceptor } from '../../../src/interceptors/logging.interceptor';

describe('LoggingInterceptor', () => {
	const originalNodeEnv = process.env.NODE_ENV;

	afterEach(() => {
		process.env.NODE_ENV = originalNodeEnv;
		vi.restoreAllMocks();
	});

	function createContext(
		overrides: {
			method?: string;
			url?: string;
			ip?: string;
			statusCode?: number;
			headers?: Record<string, string>;
		} = {},
	) {
		const setHeader = vi.fn();
		const request = {
			method: overrides.method ?? 'GET',
			url: overrides.url ?? '/api/v1/products',
			ip: overrides.ip ?? '127.0.0.1',
			headers: overrides.headers ?? {},
		};
		const response = {
			statusCode: overrides.statusCode ?? 200,
			setHeader,
		};
		const context = {
			switchToHttp: () => ({
				getRequest: () => request,
				getResponse: () => response,
			}),
		} as unknown as ExecutionContext;

		return { context, setHeader };
	}

	it('generates X-Request-Id and logs successful HTTP requests', async () => {
		const interceptor = new LoggingInterceptor();
		const logSpy = vi
			.spyOn(Logger.prototype, 'log')
			.mockImplementation(() => undefined);
		const { context, setHeader } = createContext();
		const next: CallHandler = { handle: () => of({ ok: true }) };

		const result = await lastValueFrom(
			interceptor.intercept(context, next),
		);

		expect(result).toEqual({ ok: true });
		expect(setHeader).toHaveBeenCalledWith(
			'X-Request-Id',
			expect.any(String),
		);
		expect(logSpy).toHaveBeenCalledWith(
			expect.stringContaining('GET /api/v1/products 200'),
		);
	});

	it('reuses incoming X-Request-Id and emits JSON logs in production', async () => {
		process.env.NODE_ENV = 'production';
		const interceptor = new LoggingInterceptor();
		const logSpy = vi
			.spyOn(Logger.prototype, 'log')
			.mockImplementation(() => undefined);
		const { context, setHeader } = createContext({
			headers: { 'x-request-id': 'req-custom-123' },
			method: 'POST',
			url: '/api/v1/orders',
			statusCode: 201,
		});
		const next: CallHandler = { handle: () => of({ id: 'ord-1' }) };

		await lastValueFrom(interceptor.intercept(context, next));

		expect(setHeader).toHaveBeenCalledWith(
			'X-Request-Id',
			'req-custom-123',
		);
		expect(logSpy).toHaveBeenCalledWith(
			expect.stringContaining('"requestId":"req-custom-123"'),
		);
	});

	it('logs 4xx HttpException as warning and 5xx errors as error', async () => {
		const interceptor = new LoggingInterceptor();
		const warnSpy = vi
			.spyOn(Logger.prototype, 'warn')
			.mockImplementation(() => undefined);
		const errorSpy = vi
			.spyOn(Logger.prototype, 'error')
			.mockImplementation(() => undefined);

		const { context } = createContext({ url: '/api/v1/auth/login' });
		const badRequestNext: CallHandler = {
			handle: () =>
				throwError(
					() =>
						new HttpException(
							'Unauthorized',
							HttpStatus.UNAUTHORIZED,
						),
				),
		};

		await expect(
			lastValueFrom(interceptor.intercept(context, badRequestNext)),
		).rejects.toThrow('Unauthorized');
		expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('401'));

		const serverErrorNext: CallHandler = {
			handle: () => throwError(() => new Error('Unexpected crash')),
		};
		await expect(
			lastValueFrom(interceptor.intercept(context, serverErrorNext)),
		).rejects.toThrow('Unexpected crash');
		expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('500'));
	});
});
