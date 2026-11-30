import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
	Category,
	CategorySchema,
} from '../../database/schemas/category.schema';
import {
	Subcategory,
	SubcategorySchema,
} from '../../database/schemas/subcategory.schema';
import { CategoryRepository } from '../../repositories/category.repository';
import { SubcategoryRepository } from '../../repositories/subcategory.repository';
import { CategoriesService } from '../../services/categories.service';
import { CategoriesController } from '../../controllers/categories.controller';
import { ProductsModule } from '../products/products.module';

@Module({
	imports: [
		MongooseModule.forFeature([
			{ name: Category.name, schema: CategorySchema },
			{ name: Subcategory.name, schema: SubcategorySchema },
		]),
		forwardRef(() => ProductsModule),
	],
	controllers: [CategoriesController],
	providers: [CategoryRepository, SubcategoryRepository, CategoriesService],
	exports: [CategoryRepository, SubcategoryRepository, CategoriesService],
})
export class CategoriesModule {}
