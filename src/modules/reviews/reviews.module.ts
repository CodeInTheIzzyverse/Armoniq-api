import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Review, ReviewSchema } from '../../database/schemas/review.schema';
import { ReviewRepository } from '../../repositories/review.repository';
import { ReviewsService } from '../../services/reviews.service';
import { ReviewsController } from '../../controllers/reviews.controller';
import { ProductsModule } from '../products/products.module';

@Module({
	imports: [
		MongooseModule.forFeature([
			{ name: Review.name, schema: ReviewSchema },
		]),
		ProductsModule,
	],
	controllers: [ReviewsController],
	providers: [ReviewRepository, ReviewsService],
	exports: [ReviewRepository, ReviewsService],
})
export class ReviewsModule {}
