import { Test, TestingModule } from '@nestjs/testing';
import {
	INestApplication,
	ValidationPipe,
	VersioningType,
} from '@nestjs/common';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AppModule } from '../../src/app.module';
import { MongoConnection } from '../../src/database/mongo.connection';
import { EmailService } from '../../src/integrations/email/email.service';
import { JwtTokenService } from '../../src/services/jwt.service';
import { UserRole } from '../../src/enums/user-role.enum';

export interface TestAuthContext {
	token: string;
	user: {
		id: string;
		email: string;
		role: UserRole;
	};
}

export class TestAppHelper {
	/**
	 * Bootstrap a fully configured NestJS application for E2E testing against an in-memory MongoDB.
	 */
	static async create(
		mongoUri: string,
		options: { enableThrottler?: boolean } = {},
	): Promise<INestApplication> {
		process.env.NODE_ENV = 'test';
		process.env.JWT_ACCESS_SECRET =
			process.env.JWT_ACCESS_SECRET ||
			'test-jwt-access-secret-32-chars-long-fallback!';
		process.env.JWT_REFRESH_SECRET =
			process.env.JWT_REFRESH_SECRET ||
			'test-jwt-refresh-secret-32-chars-long-fallback!';

		const builder = Test.createTestingModule({
			imports: [AppModule],
		})
			.overrideProvider(MongoConnection)
			.useValue({
				createMongooseOptions: () => ({
					uri: mongoUri,
					connectTimeoutMS: 5000,
				}),
			})
			.overrideProvider(EmailService)
			.useValue({
				sendWelcomeEmail: () => Promise.resolve(),
				sendEmailVerificationEmail: () => Promise.resolve(),
				sendPasswordResetEmail: () => Promise.resolve(),
			});

		if (!options.enableThrottler) {
			builder.overrideGuard(ThrottlerGuard).useValue({
				canActivate: () => true,
			});
		}

		const moduleFixture: TestingModule = await builder.compile();

		const app = moduleFixture.createNestApplication();

		app.setGlobalPrefix('api');
		app.enableVersioning({
			type: VersioningType.URI,
			defaultVersion: '1',
		});
		app.use(
			helmet({
				contentSecurityPolicy: false,
				crossOriginEmbedderPolicy: false,
				crossOriginOpenerPolicy: { policy: 'same-origin' },
				crossOriginResourcePolicy: { policy: 'cross-origin' },
				frameguard: { action: 'deny' },
				hidePoweredBy: true,
				hsts: {
					maxAge: 31_536_000,
					includeSubDomains: true,
					preload: true,
				},
				noSniff: true,
				referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
			}),
		);
		app.use(
			(
				_req: unknown,
				res: { setHeader: (name: string, value: string) => void },
				next: () => void,
			) => {
				res.setHeader(
					'Permissions-Policy',
					'camera=(), microphone=(), geolocation=(self)',
				);
				next();
			},
		);
		app.use(cookieParser());
		app.useGlobalPipes(
			new ValidationPipe({
				whitelist: true,
				forbidNonWhitelisted: true,
				transform: true,
				transformOptions: {
					enableImplicitConversion: true,
				},
			}),
		);

		await app.init();
		return app;
	}

	/**
	 * Helper to create an authenticated access token for testing.
	 */
	static async generateToken(
		app: INestApplication,
		userId: string,
	): Promise<string> {
		const jwtTokenService = app.get(JwtTokenService);
		const tokens = await jwtTokenService.generateTokens(userId);
		return tokens.accessToken;
	}
}
