import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AddressResponseDto {
	@ApiProperty({ example: '60d0fe4f5311236168a109ca' })
	id!: string;

	@ApiProperty({ example: '60d0fe4f5311236168a109cb' })
	userId!: string;

	@ApiProperty({ example: 'Home' })
	name!: string;

	@ApiProperty({ example: 'Calle 100 # 15-20' })
	address!: string;

	@ApiPropertyOptional({ example: 'Apt 501, Torre 2' })
	details?: string;

	@ApiProperty({ example: 'Bogotá' })
	city!: string;

	@ApiProperty({ example: 'Cundinamarca' })
	state!: string;

	@ApiProperty({ example: 'Colombia' })
	country!: string;

	@ApiPropertyOptional({ example: '110111' })
	postalCode?: string;

	@ApiPropertyOptional({ example: 4.60971 })
	latitude?: number;

	@ApiPropertyOptional({ example: -74.08175 })
	longitude?: number;

	@ApiProperty({ example: true })
	isDefault!: boolean;

	@ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
	createdAt!: Date;

	@ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
	updatedAt!: Date;
}
