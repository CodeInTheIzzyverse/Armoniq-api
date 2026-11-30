import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import {
	ApiErrorResponse,
	HateoasLinkDto,
	HateoasResourceResponseDto,
	PaginationMeta,
} from '../dto';

export function setupSwagger(
	app: INestApplication,
	configService: ConfigService,
): void {
	const swaggerTitle =
		configService.get<string>('swagger.title') || 'Armoniq API';
	const swaggerDescription =
		configService.get<string>('swagger.description') ||
		'RESTful ecommerce backend API for Armoniq with HATEOAS, JWT authentication, and MongoDB Atlas persistence.';
	const swaggerVersion =
		configService.get<string>('swagger.version') || '1.0';

	const config = new DocumentBuilder()
		.setTitle(swaggerTitle)
		.setDescription(swaggerDescription)
		.setVersion(swaggerVersion)
		.addBearerAuth(
			{
				type: 'http',
				scheme: 'bearer',
				bearerFormat: 'JWT',
				name: 'Authorization',
				description: 'Enter JWT access token',
				in: 'header',
			},
			'bearer',
		)
		.addBearerAuth(
			{
				type: 'http',
				scheme: 'bearer',
				bearerFormat: 'JWT',
				name: 'Authorization',
				description: 'Enter JWT access token',
				in: 'header',
			},
			'JWT-auth',
		)
		.addCookieAuth('refresh_token', {
			type: 'apiKey',
			in: 'cookie',
			name: 'refresh_token',
			description: 'JWT refresh token stored in HTTP-only cookie',
		})
		.addTag(
			'Authentication',
			'User authentication, registration, password recovery, and token refresh endpoints',
		)
		.addTag(
			'Users',
			'Customer and administrative user management endpoints',
		)
		.addTag(
			'Products',
			'Product catalog, search, filtering, and administration endpoints',
		)
		.addTag('Categories', 'Category and subcategory hierarchy endpoints')
		.addTag(
			'Cart',
			'Shopping cart items, quantities, and checkout preparation endpoints',
		)
		.addTag(
			'Orders',
			'Customer checkout, order tracking, and administrative order management',
		)
		.addTag(
			'Payments',
			'Payment processing, Wompi integration, cash-on-delivery, and webhooks',
		)
		.addTag(
			'Reviews',
			'Customer product ratings, reviews, and aggregation endpoints',
		)
		.addTag('Favorites', 'Customer saved favorites and wishlist endpoints')
		.addTag(
			'Addresses',
			'Customer address management, Google Maps geocoding, and validation',
		)
		.addTag(
			'Media',
			'Cloudinary media upload signature and asset management endpoints',
		)
		.addTag('Banners', 'Promotional advertising banners endpoints')
		.addTag('Slides', 'Homepage hero carousel slides endpoints')
		.addTag('Blog', 'Blog posts, content management, and author endpoints')
		.addTag(
			'Store Settings',
			'Store branding, logos, isotipo, contact, and social links endpoints',
		)
		.addTag(
			'Health',
			'Service liveness, readiness, and database health probes',
		)
		.build();

	const document = SwaggerModule.createDocument(app, config, {
		operationIdFactory: (_controllerKey: string, methodKey: string) =>
			methodKey,
		extraModels: [
			ApiErrorResponse,
			HateoasLinkDto,
			HateoasResourceResponseDto,
			PaginationMeta,
		],
	});

	SwaggerModule.setup('docs', app, document, {
		swaggerOptions: {
			persistAuthorization: true,
			tagsSorter: 'alpha',
			operationsSorter: 'alpha',
		},
		customSiteTitle: `${swaggerTitle} - Documentation`,
		customfavIcon: '/favicon.ico',
	});
}
