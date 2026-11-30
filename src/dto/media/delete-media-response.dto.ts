import { ApiProperty } from '@nestjs/swagger';

export class DeleteMediaResponseDto {
	@ApiProperty({
		description: 'Response message',
		example: 'Media asset deleted successfully',
	})
	message!: string;

	@ApiProperty({
		description: 'Cloudinary public identifier',
		example: 'armoniq/products/fender-strat',
	})
	publicId!: string;

	@ApiProperty({
		description:
			'Status result returned by Cloudinary (e.g., ok or not found)',
		example: 'ok',
	})
	result!: string;
}
