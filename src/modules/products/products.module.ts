import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, ProductSchema } from '../../database/schemas/product.schema';
import { ProductRepository } from '../../repositories/product.repository';
import { ProductsService } from '../../services/products.service';
import { ProductsController } from '../../controllers/products.controller';
import { CategoriesModule } from '../categories/categories.module';
import { MediaModule } from '../media/media.module';

@Module({
	imports: [
		MongooseModule.forFeature([
			{ name: Product.name, schema: ProductSchema },
		]),
		forwardRef(() => CategoriesModule),
		MediaModule,
	],
	controllers: [ProductsController],
	providers: [ProductRepository, ProductsService],
	exports: [ProductRepository, ProductsService],
})
export class ProductsModule {}
