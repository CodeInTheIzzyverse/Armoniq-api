import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HateoasInterceptor } from '../../../src/interceptors/hateoas.interceptor';
import { HateoasService } from '../../../src/services/hateoas.service';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, CallHandler } from '@nestjs/common';
import { of, lastValueFrom } from 'rxjs';

describe('HateoasInterceptor', () => {
	let interceptor: HateoasInterceptor;
	let hateoasService: HateoasService;
	let reflector: Reflector;

	beforeEach(() => {
		hateoasService = new HateoasService();
		reflector = new Reflector();
		interceptor = new HateoasInterceptor(hateoasService, reflector);
	});

	const createMockContext = (url: string): ExecutionContext => {
		const request = {
			originalUrl: url,
			url,
			query: {},
		};
		return {
			switchToHttp: () => ({
				getRequest: () => request,
			}),
			getHandler: () => ({}),
			getClass: () => ({}),
		} as unknown as ExecutionContext;
	};

	it('should enrich response data when not skipped', async () => {
		vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
		const spyEnrich = vi.spyOn(hateoasService, 'enrichResponse');

		const context = createMockContext('/api/v1/products');
		const callHandler: CallHandler = {
			handle: () => of({ id: 'p1', name: 'Guitar' }),
		};

		const result$ = interceptor.intercept(context, callHandler);
		const result = (await lastValueFrom(result$)) as Record<string, any>;

		expect(spyEnrich).toHaveBeenCalled();
		expect(result._links).toBeDefined();
	});

	it('should skip enrichment when reflector returns true (SkipHateoas)', async () => {
		vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(true);
		const spyEnrich = vi.spyOn(hateoasService, 'enrichResponse');

		const context = createMockContext('/api/v1/products');
		const callHandler: CallHandler = {
			handle: () => of({ id: 'p1', name: 'Guitar' }),
		};

		const result$ = interceptor.intercept(context, callHandler);
		const result = (await lastValueFrom(result$)) as Record<string, any>;

		expect(spyEnrich).not.toHaveBeenCalled();
		expect(result._links).toBeUndefined();
	});

	it('should skip enrichment for health endpoints', async () => {
		vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
		const spyEnrich = vi.spyOn(hateoasService, 'enrichResponse');

		const context = createMockContext('/api/v1/health');
		const callHandler: CallHandler = {
			handle: () => of({ status: 'ok' }),
		};

		const result$ = interceptor.intercept(context, callHandler);
		const result = (await lastValueFrom(result$)) as Record<string, any>;

		expect(spyEnrich).not.toHaveBeenCalled();
		expect(result._links).toBeUndefined();
	});

	it('should skip enrichment for webhooks', async () => {
		vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
		const spyEnrich = vi.spyOn(hateoasService, 'enrichResponse');

		const context = createMockContext('/api/v1/payments/webhook/wompi');
		const callHandler: CallHandler = {
			handle: () => of({ received: true }),
		};

		const result$ = interceptor.intercept(context, callHandler);
		await lastValueFrom(result$);

		expect(spyEnrich).not.toHaveBeenCalled();
	});
});
