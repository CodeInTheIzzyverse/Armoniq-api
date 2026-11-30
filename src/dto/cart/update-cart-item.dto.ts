import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';

export class UpdateCartItemDto {
	@ApiProperty({
		description: 'New quantity for the item in cart (0 to remove)',
		example: 2,
		minimum: 0,
	})
	@IsInt()
	@Min(0)
	quantity!: number;
}
