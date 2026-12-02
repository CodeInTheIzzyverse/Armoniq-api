import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
	IsBoolean,
	IsEnum,
	IsInt,
	IsOptional,
	IsString,
	Max,
	Min,
} from 'class-validator';
import { LoginAttemptReason } from '../../enums';

export class LoginAttemptsQueryDto {
	@ApiPropertyOptional({ example: 1, default: 1 })
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	page: number = 1;

	@ApiPropertyOptional({ example: 50, default: 50, maximum: 100 })
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(100)
	limit: number = 50;

	@ApiPropertyOptional({ example: 'admin@armoniq.com' })
	@IsOptional()
	@IsString()
	email?: string;

	@ApiPropertyOptional({ example: true })
	@IsOptional()
	@Transform(({ value }: { value: unknown }) => {
		if (value === 'true' || value === true) return true;
		if (value === 'false' || value === false) return false;
		return value;
	})
	@IsBoolean()
	success?: boolean;

	@ApiPropertyOptional({ enum: LoginAttemptReason })
	@IsOptional()
	@IsEnum(LoginAttemptReason)
	reason?: LoginAttemptReason;
}
