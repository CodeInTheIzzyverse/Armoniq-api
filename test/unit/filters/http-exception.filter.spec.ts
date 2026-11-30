import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HttpExceptionFilter } from '../../../src/filters/http-exception.filter';
import {
	HttpException,
	HttpStatus,
	NotFoundException,
	BadRequestException,
	UnauthorizedException,
	ForbiddenException,
	ArgumentsHost,
} from '@nestjs/common';
import { Response, Request } from 'express';

describe('HttpExceptionFilter', () => {
	let filter: HttpExceptionFilter;
	let mockResponse: Partial<Response>;
	let mockRequest: Partial<Request>;
	let mockHost: ArgumentsHost;

	beforeEach(() => {
		filter = new HttpExceptionFilter();
		mockResponse = {
			status: vi.fn().mockReturnThis(),
			json: vi.fn().mockReturnThis(),
		};
		mockRequest = {
			method: 'GET',
			url: '/api/v1/test',
		};
		mockHost = {
			switchToHttp: () => ({
				getResponse: () => mockResponse as Response,
				getRequest: () => mockRequest as Request,
			}),
		} as unknown as ArgumentsHost;
	});

	it('should format a NotFoundException (404) correctly', () => {
		const exception = new NotFoundException('Resource not found');

		filter.catch(exception, mockHost);

		expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
		expect(mockResponse.json).toHaveBeenCalledWith(
			expect.objectContaining({
				statusCode: 404,
				error: 'Not Found',
				message: 'Resource not found',
				path: '/api/v1/test',
				timestamp: expect.any(String) as unknown as string,
			}),
		);
	});

	it('should format validation errors (400) with errors array and message "Validation failed"', () => {
		const validationErrors = [
			'price must be a positive number',
			'name should not be empty',
		];
		const exception = new BadRequestException({
			message: validationErrors,
			error: 'Bad Request',
			statusCode: 400,
		});

		filter.catch(exception, mockHost);

		expect(mockResponse.status).toHaveBeenCalledWith(
			HttpStatus.BAD_REQUEST,
		);
		expect(mockResponse.json).toHaveBeenCalledWith(
			expect.objectContaining({
				statusCode: 400,
				error: 'Bad Request',
				message: 'Validation failed',
				errors: validationErrors,
				path: '/api/v1/test',
				timestamp: expect.any(String) as unknown as string,
			}),
		);
	});

	it('should format UnauthorizedException (401)', () => {
		const exception = new UnauthorizedException('Token has expired');

		filter.catch(exception, mockHost);

		expect(mockResponse.status).toHaveBeenCalledWith(
			HttpStatus.UNAUTHORIZED,
		);
		expect(mockResponse.json).toHaveBeenCalledWith(
			expect.objectContaining({
				statusCode: 401,
				error: 'Unauthorized',
				message: 'Token has expired',
			}),
		);
	});

	it('should format ForbiddenException (403)', () => {
		const exception = new ForbiddenException('Admin role required');

		filter.catch(exception, mockHost);

		expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.FORBIDDEN);
		expect(mockResponse.json).toHaveBeenCalledWith(
			expect.objectContaining({
				statusCode: 403,
				error: 'Forbidden',
				message: 'Admin role required',
			}),
		);
	});

	it('should handle string response from custom HttpException', () => {
		const exception = new HttpException(
			'Direct string error',
			HttpStatus.CONFLICT,
		);

		filter.catch(exception, mockHost);

		expect(mockResponse.status).toHaveBeenCalledWith(HttpStatus.CONFLICT);
		expect(mockResponse.json).toHaveBeenCalledWith(
			expect.objectContaining({
				statusCode: 409,
				message: 'Direct string error',
			}),
		);
	});

	it('should catch non-HttpException errors, return 500, and sanitize message in production', () => {
		const originalEnv = process.env.NODE_ENV;
		process.env.NODE_ENV = 'production';

		try {
			const exception = new Error('Database connection crashed');

			filter.catch(exception, mockHost);

			expect(mockResponse.status).toHaveBeenCalledWith(
				HttpStatus.INTERNAL_SERVER_ERROR,
			);
			expect(mockResponse.json).toHaveBeenCalledWith(
				expect.objectContaining({
					statusCode: 500,
					error: 'Internal Server Error',
					message: 'Internal server error',
					path: '/api/v1/test',
				}),
			);
		} finally {
			process.env.NODE_ENV = originalEnv;
		}
	});

	it('should include error details in development for 500 internal server errors', () => {
		const originalEnv = process.env.NODE_ENV;
		process.env.NODE_ENV = 'development';

		try {
			const exception = new Error('Sensitive internal details');

			filter.catch(exception, mockHost);

			expect(mockResponse.status).toHaveBeenCalledWith(
				HttpStatus.INTERNAL_SERVER_ERROR,
			);
			expect(mockResponse.json).toHaveBeenCalledWith(
				expect.objectContaining({
					statusCode: 500,
					error: 'Internal Server Error',
					message: 'Sensitive internal details',
				}),
			);
		} finally {
			process.env.NODE_ENV = originalEnv;
		}
	});
});
