import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ConfigService } from '@nestjs/config';
import { JwtService as NestJwtService } from '@nestjs/jwt';
import { MongoMemoryTestHelper } from '../../helpers/mongo-memory.helper';
import { AuthService } from '../../../src/services/auth.service';
import { TokenService } from '../../../src/services/token.service';
import { JwtTokenService } from '../../../src/services/jwt.service';
import { UserRepository } from '../../../src/repositories/user.repository';
import { LoginAttemptRepository } from '../../../src/repositories/login-attempt.repository';
import { RefreshTokenRepository } from '../../../src/repositories/refresh-token.repository';
import { AuthTokenRepository } from '../../../src/repositories/auth-token.repository';
import {
	User,
	UserDocument,
	UserSchema,
} from '../../../src/database/schemas/user.schema';
import {
	LoginAttempt,
	LoginAttemptDocument,
	LoginAttemptSchema,
} from '../../../src/database/schemas/login-attempt.schema';
import {
	RefreshToken,
	RefreshTokenDocument,
	RefreshTokenSchema,
} from '../../../src/database/schemas/refresh-token.schema';
import {
	AuthToken,
	AuthTokenDocument,
	AuthTokenSchema,
} from '../../../src/database/schemas/auth-token.schema';

describe('AuthService Persistence (Integration with Real MongoDB)', () => {
	let authService: AuthService;
	let userRepo: UserRepository;
	let loginAttemptModel: mongoose.Model<LoginAttemptDocument>;
	let refreshTokenModel: mongoose.Model<RefreshTokenDocument>;

	beforeAll(async () => {
		await MongoMemoryTestHelper.start();

		const userModel = (mongoose.models.User ||
			mongoose.model<User>(
				'User',
				UserSchema,
			)) as unknown as mongoose.Model<UserDocument>;
		loginAttemptModel = (mongoose.models.LoginAttempt ||
			mongoose.model<LoginAttempt>(
				'LoginAttempt',
				LoginAttemptSchema,
			)) as unknown as mongoose.Model<LoginAttemptDocument>;
		refreshTokenModel = (mongoose.models.RefreshToken ||
			mongoose.model<RefreshToken>(
				'RefreshToken',
				RefreshTokenSchema,
			)) as unknown as mongoose.Model<RefreshTokenDocument>;
		const authTokenModel = (mongoose.models.AuthToken ||
			mongoose.model<AuthToken>(
				'AuthToken',
				AuthTokenSchema,
			)) as unknown as mongoose.Model<AuthTokenDocument>;

		userRepo = new UserRepository(userModel);
		const loginAttemptRepo = new LoginAttemptRepository(loginAttemptModel);
		const refreshTokenRepo = new RefreshTokenRepository(refreshTokenModel);
		const authTokenRepo = new AuthTokenRepository(authTokenModel);

		const mockConfigService = {
			get: (key: string) => {
				if (key === 'auth') {
					return {
						jwtAccessSecret:
							'test-jwt-access-secret-32-chars-long!',
						jwtRefreshSecret:
							'test-jwt-refresh-secret-32-chars-long!',
						jwtAccessExpiresIn: '15m',
						jwtRefreshExpiresIn: '30d',
					};
				}
				return undefined;
			},
		} as unknown as ConfigService;

		const nestJwtService = new NestJwtService();
		const jwtTokenService = new JwtTokenService(
			nestJwtService,
			mockConfigService,
			userRepo,
		);
		const tokenService = new TokenService(authTokenRepo);
		const eventEmitter = new EventEmitter2();

		authService = new AuthService(
			userRepo,
			tokenService,
			jwtTokenService,
			loginAttemptRepo,
			refreshTokenRepo,
			eventEmitter,
		);
	});

	afterAll(async () => {
		await MongoMemoryTestHelper.stop();
	});

	afterEach(async () => {
		await MongoMemoryTestHelper.clearDatabase();
	});

	it('should register a new user in MongoDB with hashed password', async () => {
		const result = await authService.register({
			firstName: 'Mateo',
			lastName: 'Gómez',
			email: 'mateo.auth.int@armoniq.com',
			password: 'StrongPassword123!',
		});

		expect(result.id).toBeDefined();
		expect(result.email).toBe('mateo.auth.int@armoniq.com');

		const saved = await userRepo.findByEmail('mateo.auth.int@armoniq.com');
		expect(saved).not.toBeNull();
		expect(saved?.passwordHash).not.toBe('StrongPassword123!');
		expect(saved?.passwordHash).toContain('$argon2');
	});

	it('should record failed login attempts in MongoDB collection', async () => {
		await authService.register({
			firstName: 'Test',
			lastName: 'User',
			email: 'failed.login@armoniq.com',
			password: 'ValidPassword123!',
		});

		// Attempt login with wrong password
		await expect(
			authService.login(
				{
					email: 'failed.login@armoniq.com',
					password: 'WrongPassword!',
				},
				{
					ip: '192.168.1.1',
					userAgent: 'Integration-Test-Agent',
				},
			),
		).rejects.toThrow();

		const attempts = await loginAttemptModel.find({
			email: 'failed.login@armoniq.com',
		});
		expect(attempts.length).toBe(1);
		expect(attempts[0].success).toBe(false);
		expect(attempts[0].ip).toBe('192.168.1.1');
	});

	it('should issue tokens, persist hashed refresh token, and revoke on logout', async () => {
		// Create and verify user
		const reg = await authService.register({
			firstName: 'Verified',
			lastName: 'Musician',
			email: 'verified.musician@armoniq.com',
			password: 'ValidPassword123!',
		});
		await userRepo.update(reg.id, { isEmailVerified: true });

		// Login
		const authResult = await authService.login(
			{
				email: 'verified.musician@armoniq.com',
				password: 'ValidPassword123!',
			},
			{
				ip: '127.0.0.1',
				userAgent: 'Vitest-Agent',
			},
		);

		expect(authResult.accessToken).toBeDefined();
		expect(authResult.refreshToken).toBeDefined();

		// Verify refresh token is persisted in MongoDB
		const tokenDocs = await refreshTokenModel.find({
			userId: new mongoose.Types.ObjectId(reg.id),
		});
		expect(tokenDocs.length).toBe(1);
		expect(tokenDocs[0].revokedAt).toBeUndefined();

		// Logout
		await authService.logout(authResult.refreshToken);

		// Verify refresh token is revoked
		const revokedDocs = await refreshTokenModel.find({
			userId: new mongoose.Types.ObjectId(reg.id),
		});
		expect(revokedDocs[0].revokedAt).toBeDefined();
	});
});
