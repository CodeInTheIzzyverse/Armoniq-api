import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { setupSwagger } from './config/swagger-setup';

async function bootstrap() {
	const app = await NestFactory.create(AppModule);
	const configService = app.get(ConfigService);

	const port = configService.get<number>('app.port') || 4000;
	const apiPrefix = configService.get<string>('app.apiPrefix') || 'api';
	const frontendUrls = configService.get<string[]>('app.frontendUrls') || [];
	const nodeEnv = configService.get<string>('app.nodeEnv') || 'development';

	app.setGlobalPrefix(apiPrefix);

	app.enableVersioning({
		type: VersioningType.URI,
		defaultVersion: '1',
	});

	app.enableCors({
		origin: frontendUrls,
		credentials: true,
		methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
		allowedHeaders: ['Content-Type', 'Authorization'],
	});

	app.use(
		helmet({
			contentSecurityPolicy:
				nodeEnv === 'production'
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

	if (nodeEnv !== 'production') {
		setupSwagger(app, configService);
	}

	await app.listen(port);
	console.log(
		`Application is running on: http://localhost:${port}/${apiPrefix}`,
	);
	if (nodeEnv !== 'production') {
		console.log(
			`Swagger documentation available at: http://localhost:${port}/docs`,
		);
	}
}
void bootstrap();
