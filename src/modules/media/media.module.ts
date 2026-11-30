import { Module } from '@nestjs/common';
import { MediaController } from '../../controllers/media.controller';
import { MediaService } from '../../services/media.service';
import { CloudinaryModule } from '../../integrations/cloudinary/cloudinary.module';

@Module({
	imports: [CloudinaryModule],
	controllers: [MediaController],
	providers: [MediaService],
	exports: [MediaService],
})
export class MediaModule {}
