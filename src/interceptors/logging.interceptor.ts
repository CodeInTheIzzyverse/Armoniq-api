import {
	Injectable,
	NestInterceptor,
	ExecutionContext,
	CallHandler,
	HttpException,
	Logger,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Observable, tap } from 'rxjs';
import { Request, Response } from 'express';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
	private readonly logger = new Logger('HTTP');

	intercept(
		context: ExecutionContext,
		next: CallHandler,
	): Observable<unknown> {
		const ctx = context.switchToHttp();
		const request = ctx.getRequest<Request>();
		const response = ctx.getResponse<Response>();
		const { method, url } = request;
		const ip = request.ip || 'unknown';
		const incomingId = request.headers?.['x-request-id'];
		const requestId =
			typeof incomingId === 'string' && incomingId.trim().length > 0
				? incomingId.trim()
				: randomUUID();

		if (typeof response.setHeader === 'function') {
			response.setHeader('X-Request-Id', requestId);
		}

		const startedAt = Date.now();

		return next.handle().pipe(
			tap({
				next: () => {
					const statusCode = response.statusCode;
					const durationMs = Date.now() - startedAt;
					this.logEntry(
						'log',
						requestId,
						method,
						url,
						statusCode,
						durationMs,
						ip,
					);
				},
				error: (error: unknown) => {
					const statusCode =
						error instanceof HttpException
							? error.getStatus()
							: 500;
					const durationMs = Date.now() - startedAt;
					const level = statusCode >= 500 ? 'error' : 'warn';
					this.logEntry(
						level,
						requestId,
						method,
						url,
						statusCode,
						durationMs,
						ip,
					);
				},
			}),
		);
	}

	private logEntry(
		level: 'log' | 'warn' | 'error',
		requestId: string,
		method: string,
		url: string,
		statusCode: number,
		durationMs: number,
		ip: string,
	): void {
		const message =
			process.env.NODE_ENV === 'production'
				? JSON.stringify({
						requestId,
						method,
						url,
						statusCode,
						durationMs,
						ip,
					})
				: `[${requestId}] ${method} ${url} ${statusCode} - ${durationMs}ms (${ip})`;

		this.logger[level](message);
	}
}
