import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches, MinLength } from 'class-validator';

export class ChangePasswordDto {
	@ApiProperty({
		example: 'CurrentPassword123!',
		description: 'The current account password',
	})
	@IsString()
	@IsNotEmpty()
	currentPassword!: string;

	@ApiProperty({
		example: 'NewSecurePassword123!',
		description:
			'New password (min 8 chars, at least 1 uppercase, 1 lowercase, 1 number and 1 special character)',
	})
	@IsString()
	@MinLength(8, { message: 'Password must be at least 8 characters long' })
	@Matches(
		/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
		{
			message:
				'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
		},
	)
	newPassword!: string;
}
