import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserResponseDto } from './user-response.dto';
import { AddressResponseDto } from '../addresses/address-response.dto';

export class AccountDashboardDto {
	@ApiProperty({ type: UserResponseDto })
	user!: UserResponseDto;

	@ApiPropertyOptional({
		type: AddressResponseDto,
		description: 'Default shipping address if set',
	})
	defaultAddress?: AddressResponseDto | null;

	@ApiProperty({ example: 2, description: 'Total number of saved addresses' })
	addressesCount!: number;

	@ApiProperty({ example: 0, description: 'Total number of orders placed' })
	ordersCount!: number;

	@ApiProperty({
		example: 0,
		description: 'Total number of favorite products',
	})
	favoritesCount!: number;
}
