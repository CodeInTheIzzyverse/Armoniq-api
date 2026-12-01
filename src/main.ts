import { NestFactory } from '@nestjs/core';
import {
	Logger,
	LogLevel,
	ValidationPipe,
	VersioningType,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { setupSwagger } from './config/swagger-setup';

function resolveLoggerLevels(): LogLevel[] {
	const isProduction = process.env.NODE_ENV === 'production';
	const configuredLevel = process.env.LOG_LEVEL?.toLowerCase();

	if (configuredLevel === 'error') {
		return ['error'];
	}
	if (configuredLevel === 'warn') {
		return ['error', 'warn'];
	}
	if (configuredLevel === 'verbose') {
		return ['error', 'warn', 'log', 'debug', 'verbose'];
	}
	if (configuredLevel === 'debug') {
		return ['error', 'warn', 'log', 'debug'];
	}

	return isProduction
		? ['error', 'warn', 'log']
		: ['error', 'warn', 'log', 'debug'];
}

async function bootstrap() {
	const app = await NestFactory.create<NestExpressApplication>(AppModule, {
		logger: resolveLoggerLevels(),
	});
	const logger = new Logger('Bootstrap');
	const configService = app.get(ConfigService);

	const port = configService.get<number>('app.port') || 4000;
	const apiPrefix = configService.get<string>('app.apiPrefix') || 'api';
	const frontendUrls = configService.get<string[]>('app.frontendUrls') || [];
	const nodeEnv = configService.get<string>('app.nodeEnv') || 'development';
	const trustProxy = configService.get<boolean>('app.trustProxy') ?? false;
	const swaggerEnabled =
		configService.get<boolean>('app.swaggerEnabled') ??
		nodeEnv !== 'production';

	if (trustProxy) {
		app.set('trust proxy', 1);
	}

	app.enableShutdownHooks();

	app.setGlobalPrefix(apiPrefix);

	app.enableVersioning({
		type: VersioningType.URI,
		defaultVersion: '1',
	});

	app.enableCors({
		origin: frontendUrls,
		credentials: true,
		methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
		allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
		exposedHeaders: ['X-Request-Id'],
	});

	app.use(
		helmet({
			contentSecurityPolicy:
				nodeEnv === 'production' && !swaggerEnabled
					? {
							directives: {
								defaultSrc: ["'self'"],
								baseUri: ["'self'"],
								fontSrc: ["'self'", 'https:', 'data:'],
								imgSrc: [
									"'self'",
									'data:',
									'https:',
									'blob:',
									'https://res.cloudinary.com',
								],
								objectSrc: ["'none'"],
								scriptSrc: ["'self'"],
								scriptSrcAttr: ["'none'"],
								styleSrc: ["'self'", 'https:'],
								upgradeInsecureRequests: [],
								frameAncestors: ["'none'"],
							},
						}
					: false,
			crossOriginEmbedderPolicy: false,
			crossOriginOpenerPolicy: { policy: 'same-origin' },
			crossOriginResourcePolicy: { policy: 'cross-origin' },
			dnsPrefetchControl: { allow: false },
			frameguard: { action: 'deny' },
			hidePoweredBy: true,
			hsts: {
				maxAge: 31_536_000,
				includeSubDomains: true,
				preload: true,
			},
			ieNoOpen: true,
			noSniff: true,
			referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
			xssFilter: true,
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

	if (swaggerEnabled) {
		setupSwagger(app, configService);
	}

	await app.listen(port, '0.0.0.0');
	logger.log(
		`Armoniq API (${nodeEnv}) listening on port ${port} with prefix /${apiPrefix}`,
	);
	if (swaggerEnabled) {
		logger.log(`Swagger documentation available at /docs`);
	}
}
void bootstrap();
