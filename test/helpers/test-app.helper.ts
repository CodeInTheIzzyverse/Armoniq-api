import { Test, TestingModule } from '@nestjs/testing';
import {
	INestApplication,
	ValidationPipe,
	VersioningType,
} from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AppModule } from '../../src/app.module';
import { MongoConnection } from '../../src/database/mongo.connection';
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
	static async create(mongoUri: string): Promise<INestApplication> {
		const moduleFixture: TestingModule = await Test.createTestingModule({
			imports: [AppModule],
		})
			.overrideProvider(MongoConnection)
			.useValue({
				createMongooseOptions: () => ({
					uri: mongoUri,
					connectTimeoutMS: 5000,
				}),
			})
			.overrideGuard(ThrottlerGuard)
			.useValue({ canActivate: () => true })
			.compile();

		const app = moduleFixture.createNestApplication();

		app.setGlobalPrefix('api');
		app.enableVersioning({
			type: VersioningType.URI,
			defaultVersion: '1',
		});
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
