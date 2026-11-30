import {
	ExceptionFilter,
	Catch,
	ArgumentsHost,
	HttpException,
	HttpStatus,
	Logger,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { ApiErrorResponse } from '../dto/api-error-response.dto';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
	private readonly logger = new Logger(HttpExceptionFilter.name);

	catch(exception: unknown, host: ArgumentsHost): void {
		const ctx = host.switchToHttp();
		const response = ctx.getResponse<Response>();
		const request = ctx.getRequest<Request>();

		let statusCode: number;
		let error: string;
		let message: string;
		let errors: string[] | undefined;

		if (exception instanceof HttpException) {
			statusCode = exception.getStatus();
			const exceptionResponse = exception.getResponse();

			if (typeof exceptionResponse === 'string') {
				message = exceptionResponse;
				error = exception.name;
			} else if (
				typeof exceptionResponse === 'object' &&
				exceptionResponse !== null
			) {
				const responseObj = exceptionResponse as Record<
					string,
					unknown
				>;
				const rawMessage = responseObj.message;

				if (Array.isArray(rawMessage)) {
					errors = rawMessage.map((m) => String(m));
					message = 'Validation failed';
				} else if (typeof rawMessage === 'string') {
					message = rawMessage;
				} else {
					message = exception.message;
				}

				error = (responseObj.error as string) || exception.name;
			} else {
				message = exception.message;
				error = exception.name;
			}
		} else {
			statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
			error = 'Internal Server Error';

			const isProduction = process.env.NODE_ENV === 'production';
			message = isProduction
				? 'Internal server error'
				: (exception as Error)?.message || 'Internal server error';

			this.logger.error(
				`Unhandled exception on ${request.method} ${request.url}: ${(exception as Error)?.message}`,
				(exception as Error)?.stack || '',
			);
		}

		const timestamp = new Date().toISOString();
		const path = request.url;

		const errorResponse: ApiErrorResponse = {
			statusCode,
			timestamp,
			path,
			error,
			message,
			errors,
		};

		if (statusCode >= 500) {
			this.logger.error(
				`${request.method} ${path} ${statusCode} - ${message}`,
				(exception as Error)?.stack || '',
			);
		} else {
			this.logger.warn(
				`${request.method} ${path} ${statusCode} - ${message}`,
			);
		}

		response.status(statusCode).json(errorResponse);
	}
}
