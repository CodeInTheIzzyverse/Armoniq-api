import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CategoryResponseDto {
	@ApiProperty({ example: '60d0fe4f5311236168a109ca' })
	id!: string;

	@ApiProperty({ example: 'Guitars' })
	name!: string;

	@ApiProperty({ example: 'guitars' })
	slug!: string;

	@ApiPropertyOptional({
		example: 'Electric, acoustic, and classical guitars',
	})
	description?: string;

	@ApiPropertyOptional({ example: 'https://example.com/images/guitars.jpg' })
	image?: string;

	@ApiProperty({ example: true })
	isActive!: boolean;

	@ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
	createdAt!: Date;

	@ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
	updatedAt!: Date;
}
