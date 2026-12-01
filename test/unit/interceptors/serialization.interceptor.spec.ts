import { describe, expect, it } from 'vitest';
import { CallHandler, ExecutionContext } from '@nestjs/common';
import { Expose } from 'class-transformer';
import { lastValueFrom, of } from 'rxjs';
import { SerializationInterceptor } from '../../../src/interceptors/serialization.interceptor';

class SampleDto {
	@Expose()
	name!: string;

	secret!: string;
}

describe('SerializationInterceptor', () => {
	const interceptor = new SerializationInterceptor();
	const mockContext = {} as ExecutionContext;

	it('serializes class instances excluding non-exposed properties', async () => {
		const dto = new SampleDto();
		dto.name = 'Fender Stratocaster';
		dto.secret = 'internal-only';

		const next: CallHandler = { handle: () => of(dto) };
		const result = (await lastValueFrom(
			interceptor.intercept(mockContext, next),
		)) as Record<string, unknown>;

		expect(result).toBeInstanceOf(SampleDto);
		expect(result.name).toBe('Fender Stratocaster');
		expect(result.secret).toBeUndefined();
	});

	it('passes through plain objects, arrays, and primitives unchanged', async () => {
		const plain = { id: '1', ok: true };
		const arr = [1, 2, 3];

		expect(
			await lastValueFrom(
				interceptor.intercept(mockContext, { handle: () => of(plain) }),
			),
		).toEqual(plain);
		expect(
			await lastValueFrom(
				interceptor.intercept(mockContext, { handle: () => of(arr) }),
			),
		).toEqual(arr);
		expect(
			await lastValueFrom(
				interceptor.intercept(mockContext, {
					handle: () => of('hello'),
				}),
			),
		).toBe('hello');
		expect(
			await lastValueFrom(
				interceptor.intercept(mockContext, { handle: () => of(null) }),
			),
		).toBeNull();
	});
});
