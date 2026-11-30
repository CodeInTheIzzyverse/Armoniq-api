import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsMongoId, IsNotEmpty, Min } from 'class-validator';

export class AddToCartDto {
	@ApiProperty({
		description: 'Product MongoDB ID',
		example: '507f1f77bcf86cd799439011',
	})
	@IsMongoId()
	@IsNotEmpty()
	productId!: string;

	@ApiProperty({
		description: 'Quantity to add',
		example: 1,
		minimum: 1,
		default: 1,
	})
	@IsInt()
	@Min(1)
	quantity: number = 1;
}
