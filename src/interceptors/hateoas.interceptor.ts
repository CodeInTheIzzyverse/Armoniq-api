import {
	Injectable,
	NestInterceptor,
	ExecutionContext,
	CallHandler,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Request } from 'express';
import { HateoasService } from '../services/hateoas.service';
import { SKIP_HATEOAS_KEY } from '../decorators/skip-hateoas.decorator';

@Injectable()
export class HateoasInterceptor implements NestInterceptor {
	constructor(
		private readonly hateoasService: HateoasService,
		private readonly reflector: Reflector,
	) {}

	intercept(
		context: ExecutionContext,
		next: CallHandler,
	): Observable<unknown> {
		const isSkipped = this.reflector.getAllAndOverride<boolean>(
			SKIP_HATEOAS_KEY,
			[context.getHandler(), context.getClass()],
		);

		if (isSkipped) {
			return next.handle();
		}

		const http = context.switchToHttp();
		const request = http.getRequest<Request>();
		const url = request.originalUrl || request.url || '';

		// Exclude health probes, webhooks, and docs
		if (
			url.includes('/health') ||
			url.includes('/docs') ||
			url.includes('/webhook')
		) {
			return next.handle();
		}

		return next.handle().pipe(
			map((data: unknown) => {
				return this.hateoasService.enrichResponse(data, request);
			}),
		);
	}
}
