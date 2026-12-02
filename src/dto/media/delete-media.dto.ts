import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class DeleteMediaDto {
	@ApiPropertyOptional({
		description:
			'Cloudinary public identifier of the asset to delete (can alternatively be provided via ?publicId= query parameter)',
		example: 'armoniq/products/fender-strat',
	})
	@IsOptional()
	@IsString()
	@IsNotEmpty()
	publicId?: string;
}
