import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtStrategy } from '../../../src/strategies/jwt.strategy';
import { UserRepository } from '../../../src/repositories/user.repository';
import { UserRole } from '../../../src/enums';
import { AUTH_MESSAGES } from '../../../src/constants/auth-messages';

describe('JwtStrategy', () => {
	const originalNodeEnv = process.env.NODE_ENV;
	let mockUserRepository: { findById: ReturnType<typeof vi.fn> };

	beforeEach(() => {
		mockUserRepository = {
			findById: vi.fn(),
		};
	});

	afterEach(() => {
		process.env.NODE_ENV = originalNodeEnv;
	});

	it('initializes with configured jwtAccessSecret and validates active user', async () => {
		const configService = {
			get: vi.fn().mockReturnValue({
				jwtAccessSecret: 'my-super-secret-jwt-access-key-32-chars',
			}),
		} as unknown as ConfigService;

		const strategy = new JwtStrategy(
			configService,
			mockUserRepository as unknown as UserRepository,
		);

		mockUserRepository.findById.mockResolvedValue({
			id: 'user-1',
			email: 'artist@armoniq.com',
			role: UserRole.CLIENT,
			isActive: true,
			isEmailVerified: true,
		});

		const result = await strategy.validate({
			sub: 'user-1',
			email: 'artist@armoniq.com',
			role: UserRole.CLIENT,
		});

		expect(result).toEqual({
			id: 'user-1',
			userId: 'user-1',
			email: 'artist@armoniq.com',
			role: UserRole.CLIENT,
			isEmailVerified: true,
		});
	});

	it('uses deterministic fallback secret in test environment', () => {
		process.env.NODE_ENV = 'test';
		const configService = {
			get: vi.fn().mockReturnValue(undefined),
		} as unknown as ConfigService;

		expect(
			() =>
				new JwtStrategy(
					configService,
					mockUserRepository as unknown as UserRepository,
				),
		).not.toThrow();
	});

	it('throws when jwtAccessSecret is missing outside test environment', () => {
		process.env.NODE_ENV = 'production';
		const configService = {
			get: vi.fn().mockReturnValue(undefined),
		} as unknown as ConfigService;

		expect(
			() =>
				new JwtStrategy(
					configService,
					mockUserRepository as unknown as UserRepository,
				),
		).toThrow('JWT_ACCESS_SECRET is not configured');
	});

	it('throws UnauthorizedException when user is not found', async () => {
		const configService = {
			get: vi.fn().mockReturnValue({
				jwtAccessSecret: 'my-super-secret-jwt-access-key-32-chars',
			}),
		} as unknown as ConfigService;

		const strategy = new JwtStrategy(
			configService,
			mockUserRepository as unknown as UserRepository,
		);
		mockUserRepository.findById.mockResolvedValue(null);

		await expect(
			strategy.validate({
				sub: 'missing-id',
				email: 'ghost@armoniq.com',
				role: UserRole.CLIENT,
			}),
		).rejects.toThrow(
			new UnauthorizedException(AUTH_MESSAGES.TOKEN.INVALID),
		);
	});

	it('throws UnauthorizedException when user is inactive', async () => {
		const configService = {
			get: vi.fn().mockReturnValue({
				jwtAccessSecret: 'my-super-secret-jwt-access-key-32-chars',
			}),
		} as unknown as ConfigService;

		const strategy = new JwtStrategy(
			configService,
			mockUserRepository as unknown as UserRepository,
		);
		mockUserRepository.findById.mockResolvedValue({
			id: 'user-2',
			email: 'inactive@armoniq.com',
			role: UserRole.CLIENT,
			isActive: false,
			isEmailVerified: true,
		});

		await expect(
			strategy.validate({
				sub: 'user-2',
				email: 'inactive@armoniq.com',
				role: UserRole.CLIENT,
			}),
		).rejects.toThrow(
			new UnauthorizedException(AUTH_MESSAGES.GENERAL.UNAUTHORIZED),
		);
	});
});
