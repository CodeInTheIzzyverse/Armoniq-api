import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { MediaFolder } from './media-folder.enum';

export class SignUploadDto {
	@ApiPropertyOptional({
		enum: MediaFolder,
		default: MediaFolder.PRODUCTS,
		description: 'Target storage folder in Cloudinary',
	})
	@IsOptional()
	@IsEnum(MediaFolder)
	folder?: MediaFolder;

	@ApiPropertyOptional({
		description: 'Optional custom public ID to assign to the asset',
		example: 'stratocaster-sunburst-front',
	})
	@IsOptional()
	@IsString()
	customPublicId?: string;

	@ApiPropertyOptional({
		description: 'Optional transformation string (e.g., w_1200,c_limit)',
		example: 'w_1200,c_limit,q_auto',
	})
	@IsOptional()
	@IsString()
	transformation?: string;

	@ApiPropertyOptional({
		description: 'Optional comma-separated tags or single tag',
		example: 'catalog,guitar',
	})
	@IsOptional()
	@IsString()
	tags?: string;
}
