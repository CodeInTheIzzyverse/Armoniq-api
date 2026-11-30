import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CancelOrderDto {
	@ApiPropertyOptional({
		example: 'Customer requested cancellation due to change of mind',
		description: 'Reason for cancelling the order',
	})
	@IsOptional()
	@IsString()
	@MaxLength(500)
	reason?: string;
}
