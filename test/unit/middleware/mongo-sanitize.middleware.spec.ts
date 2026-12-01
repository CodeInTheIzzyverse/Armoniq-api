import { describe, expect, it, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import {
	MongoSanitizeMiddleware,
	sanitizeMongoPayload,
} from '../../../src/middleware/mongo-sanitize.middleware';

describe('MongoSanitizeMiddleware', () => {
	it('strips keys starting with $ from nested objects and arrays', () => {
		const payload = {
			username: 'alice',
			$where: 'malicious-code',
			nested: {
				valid: 123,
				$gt: 0,
				deep: [{ $ne: null, allowed: true }],
			},
		};

		sanitizeMongoPayload(payload);

		expect(payload).toEqual({
			username: 'alice',
			nested: {
				valid: 123,
				deep: [{ allowed: true }],
			},
		});
	});

	it('strips keys containing dot notation to prevent operator traversal', () => {
		const payload = {
			'user.role': 'admin',
			regular: 'value',
		};

		sanitizeMongoPayload(payload);

		expect(payload).toEqual({
			regular: 'value',
		});
	});

	it('sanitizes req.body, req.query, and req.params in middleware invocation', () => {
		const middleware = new MongoSanitizeMiddleware();
		const req = {
			body: { name: 'Guitar', $regex: '.*' },
			query: { category: 'strings', 'filter.price': { $gt: 100 } },
			params: { id: '123' },
		} as unknown as Request;
		const res = {} as Response;
		const next: NextFunction = vi.fn();

		middleware.use(req, res, next);

		expect(req.body).toEqual({ name: 'Guitar' });
		expect(req.query).toEqual({ category: 'strings' });
		expect(req.params).toEqual({ id: '123' });
		expect(next).toHaveBeenCalledTimes(1);
	});
});
