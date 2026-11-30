import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SubcategoryResponseDto {
	@ApiProperty({ example: '60d0fe4f5311236168a109cb' })
	id!: string;

	@ApiProperty({ example: 'Electric Guitars' })
	name!: string;

	@ApiProperty({ example: 'electric-guitars' })
	slug!: string;

	@ApiProperty({ example: '60d0fe4f5311236168a109ca' })
	categoryId!: string;

	@ApiPropertyOptional({
		example: 'Solid body, hollow body, and semi-hollow electric guitars',
	})
	description?: string;

	@ApiPropertyOptional({
		example: 'https://example.com/images/electric-guitars.jpg',
	})
	image?: string;

	@ApiProperty({ example: true })
	isActive!: boolean;

	@ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
	createdAt!: Date;

	@ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
	updatedAt!: Date;
}
