import { ApiProperty } from '@nestjs/swagger';

export class CheckFavoriteResponseDto {
	@ApiProperty({ example: true })
	isFavorite!: boolean;

	@ApiProperty({ example: '507f1f77bcf86cd799439011' })
	productId!: string;
}
