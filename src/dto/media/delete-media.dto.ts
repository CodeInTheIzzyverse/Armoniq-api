import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class DeleteMediaDto {
	@ApiProperty({
		description: 'Cloudinary public identifier of the asset to delete',
		example: 'armoniq/products/fender-strat',
	})
	@IsString()
	@IsNotEmpty()
	publicId!: string;
}
