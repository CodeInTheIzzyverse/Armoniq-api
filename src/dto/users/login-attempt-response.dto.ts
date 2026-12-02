import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LoginAttemptReason } from '../../enums';

export class LoginAttemptResponseDto {
	@ApiProperty({ example: '507f1f77bcf86cd799439011' })
	id!: string;

	@ApiProperty({ example: 'admin@armoniq.com' })
	email!: string;

	@ApiPropertyOptional({ example: '507f1f77bcf86cd799439012' })
	userId?: string;

	@ApiProperty({ example: '127.0.0.1' })
	ip!: string;

	@ApiProperty({ example: 'Mozilla/5.0' })
	userAgent!: string;

	@ApiProperty({ example: '2026-12-01T12:00:00.000Z' })
	timestamp!: Date;

	@ApiProperty({ example: true })
	success!: boolean;

	@ApiProperty({ enum: LoginAttemptReason })
	reason!: LoginAttemptReason;
}
