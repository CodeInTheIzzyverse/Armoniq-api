import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Slide, SlideSchema } from '../../database/schemas/slide.schema';
import { SlideRepository } from '../../repositories/slide.repository';
import { SlidesService } from '../../services/slides.service';
import { SlidesController } from '../../controllers/slides.controller';

@Module({
	imports: [
		MongooseModule.forFeature([{ name: Slide.name, schema: SlideSchema }]),
	],
	controllers: [SlidesController],
	providers: [SlideRepository, SlidesService],
	exports: [SlidesService, SlideRepository],
})
export class SlidesModule {}
