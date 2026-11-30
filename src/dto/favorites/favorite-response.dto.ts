import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProductResponseDto } from '../products/product-response.dto';

export class FavoriteResponseDto {
	@ApiProperty({ example: '507f1f77bcf86cd799439033' })
	id!: string;

	@ApiProperty({ example: '507f1f77bcf86cd799439099' })
	userId!: string;

	@ApiProperty({ example: '507f1f77bcf86cd799439011' })
	productId!: string;

	@ApiPropertyOptional({ type: ProductResponseDto })
	product?: ProductResponseDto;

	@ApiProperty({ example: '2026-11-30T12:00:00Z' })
	createdAt!: Date;
}
