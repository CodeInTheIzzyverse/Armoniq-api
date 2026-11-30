import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Banner, BannerSchema } from '../../database/schemas/banner.schema';
import { BannerRepository } from '../../repositories/banner.repository';
import { BannersService } from '../../services/banners.service';
import { BannersController } from '../../controllers/banners.controller';

@Module({
	imports: [
		MongooseModule.forFeature([
			{ name: Banner.name, schema: BannerSchema },
		]),
	],
	controllers: [BannersController],
	providers: [BannerRepository, BannersService],
	exports: [BannersService, BannerRepository],
})
export class BannersModule {}
