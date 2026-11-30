import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
	Favorite,
	FavoriteSchema,
} from '../../database/schemas/favorite.schema';
import { FavoriteRepository } from '../../repositories/favorite.repository';
import { FavoritesService } from '../../services/favorites.service';
import { FavoritesController } from '../../controllers/favorites.controller';
import { ProductsModule } from '../products/products.module';

@Module({
	imports: [
		MongooseModule.forFeature([
			{ name: Favorite.name, schema: FavoriteSchema },
		]),
		ProductsModule,
	],
	controllers: [FavoritesController],
	providers: [FavoriteRepository, FavoritesService],
	exports: [FavoriteRepository, FavoritesService],
})
export class FavoritesModule {}
