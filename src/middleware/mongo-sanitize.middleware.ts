import { Injectable, NestMiddleware } from '@nestjs/common';
import type { Request, Response, NextFunction } from 'express';

/**
 * Recursively strips keys starting with '$' or containing '.' to mitigate
 * NoSQL injection attacks across request body, query, and params.
 */
export function sanitizeMongoPayload(target: unknown): void {
	if (!target || typeof target !== 'object') {
		return;
	}

	if (Array.isArray(target)) {
		for (const item of target) {
			sanitizeMongoPayload(item);
		}
		return;
	}

	const record = target as Record<string, unknown>;
	for (const key of Object.keys(record)) {
		if (key.startsWith('$') || key.includes('.')) {
			delete record[key];
		} else {
			sanitizeMongoPayload(record[key]);
		}
	}
}

@Injectable()
export class MongoSanitizeMiddleware implements NestMiddleware {
	use(req: Request, _res: Response, next: NextFunction): void {
		if (req.body) {
			sanitizeMongoPayload(req.body);
		}
		if (req.query) {
			sanitizeMongoPayload(req.query);
		}
		if (req.params) {
			sanitizeMongoPayload(req.params);
		}
		next();
	}
}
