import { MiddlewareConsumer, Module, NestModule, Type } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import {
	appConfig,
	authConfig,
	cloudinaryConfig,
	databaseConfig,
	emailConfig,
	googleMapsConfig,
	paymentConfig,
	swaggerConfig,
	validate,
} from './config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { AddressesModule } from './modules/addresses/addresses.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { ProductsModule } from './modules/products/products.module';
import { MediaModule } from './modules/media/media.module';
import { CartModule } from './modules/cart/cart.module';
import { FavoritesModule } from './modules/favorites/favorites.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { OrdersModule } from './modules/orders/orders.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { BannersModule } from './modules/banners/banners.module';
import { SlidesModule } from './modules/slides/slides.module';
import { BlogModule } from './modules/blog/blog.module';
import { StoreSettingsModule } from './modules/store-settings/store-settings.module';
import { CloudinaryModule } from './integrations/cloudinary/cloudinary.module';
import { GoogleMapsModule } from './integrations/google-maps/google-maps.module';
import { HealthController } from './controllers/health.controller';
import { HealthService } from './services/health.service';
import { HateoasService } from './services/hateoas.service';
import { HttpExceptionFilter } from './filters/http-exception.filter';
import { LoggingInterceptor } from './interceptors/logging.interceptor';
import { SerializationInterceptor } from './interceptors/serialization.interceptor';
import { HateoasInterceptor } from './interceptors/hateoas.interceptor';
import { MongoSanitizeMiddleware } from './middleware/mongo-sanitize.middleware';

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			load: [
				appConfig,
				authConfig,
				cloudinaryConfig,
				databaseConfig,
				emailConfig,
				googleMapsConfig,
				paymentConfig,
				swaggerConfig,
			],
			validate,
			envFilePath: ['.env', '.env.local'],
		}),
		EventEmitterModule.forRoot(),
		ThrottlerModule.forRoot([
			{
				name: 'default',
				ttl: 60_000,
				limit: 100,
			},
			{
				name: 'auth',
				ttl: 60_000,
				limit: 5,
			},
			{
				name: 'passwordReset',
				ttl: 900_000,
				limit: 3,
			},
		]),
		DatabaseModule,
		UsersModule,
		AuthModule,
		GoogleMapsModule,
		AddressesModule,
		CategoriesModule,
		ProductsModule,
		CloudinaryModule,
		MediaModule,
		CartModule,
		FavoritesModule,
		ReviewsModule,
		OrdersModule,
		PaymentsModule,
		BannersModule,
		SlidesModule,
		BlogModule,
		StoreSettingsModule,
	],
	controllers: [AppController, HealthController],
	providers: [
		AppService,
		HealthService,
		HateoasService,
		{
			provide: APP_FILTER,
			useClass: HttpExceptionFilter as Type,
		},
		{
			provide: APP_GUARD,
			useClass: ThrottlerGuard,
		},
		{
			provide: APP_INTERCEPTOR,
			useClass: SerializationInterceptor,
		},
		{
			provide: APP_INTERCEPTOR,
			useClass: HateoasInterceptor,
		},
		{
			provide: APP_INTERCEPTOR,
			useClass: LoggingInterceptor,
		},
	],
})
export class AppModule implements NestModule {
	configure(consumer: MiddlewareConsumer): void {
		consumer.apply(MongoSanitizeMiddleware).forRoutes('*');
	}
}
