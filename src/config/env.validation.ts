import { plainToInstance } from 'class-transformer';
import {
	IsEnum,
	IsNumber,
	IsOptional,
	IsString,
	IsUrl,
	ValidateIf,
	validateSync,
} from 'class-validator';

enum Environment {
	Development = 'development',
	Staging = 'staging',
	Production = 'production',
	Test = 'test',
}

class EnvironmentVariables {
	@IsEnum(Environment)
	@IsOptional()
	NODE_ENV?: Environment;

	@IsNumber()
	@IsOptional()
	PORT?: number;

	@IsString()
	@IsOptional()
	API_PREFIX?: string;

	@IsString()
	@IsOptional()
	FRONTEND_URLS?: string;

	@IsString()
	@IsOptional()
	MONGODB_URI?: string;

	@IsString()
	@IsOptional()
	JWT_ACCESS_SECRET?: string;

	@IsString()
	@IsOptional()
	JWT_REFRESH_SECRET?: string;

	@IsString()
	@IsOptional()
	JWT_ACCESS_EXPIRES_IN?: string;

	@IsString()
	@IsOptional()
	JWT_REFRESH_EXPIRES_IN?: string;

	@IsString()
	@IsOptional()
	CLOUDINARY_CLOUD_NAME?: string;

	@IsString()
	@IsOptional()
	CLOUDINARY_API_KEY?: string;

	@IsString()
	@IsOptional()
	CLOUDINARY_API_SECRET?: string;

	@IsString()
	@IsOptional()
	WOMPI_PUBLIC_KEY?: string;

	@IsString()
	@IsOptional()
	WOMPI_PRIVATE_KEY?: string;

	@IsUrl()
	@IsOptional()
	WOMPI_BASE_URL?: string;

	@IsString()
	@IsOptional()
	WOMPI_EVENTS_SECRET?: string;

	@IsString()
	@IsOptional()
	WOMPI_INTEGRITY_SECRET?: string;

	@IsString()
	@IsOptional()
	RESEND_API_KEY?: string;

	@IsString()
	@IsOptional()
	MAIL_FROM?: string;

	@IsString()
	@IsOptional()
	MAIL_FROM_NAME?: string;

	@ValidateIf(
		(_obj: unknown, value: unknown) =>
			typeof value === 'string' && value.trim().length > 0,
	)
	@IsUrl()
	@IsOptional()
	GAS_MAIL_WEBHOOK_URL?: string;

	@IsString()
	@IsOptional()
	GAS_MAIL_WEBHOOK_SECRET?: string;

	@IsString()
	@IsOptional()
	GOOGLE_MAPS_API_KEY?: string;

	@IsString()
	@IsOptional()
	SWAGGER_TITLE?: string;

	@IsString()
	@IsOptional()
	SWAGGER_DESCRIPTION?: string;

	@IsString()
	@IsOptional()
	SWAGGER_VERSION?: string;

	@IsString()
	@IsOptional()
	SWAGGER_ENABLED?: string;

	@IsString()
	@IsOptional()
	TRUST_PROXY?: string;

	@IsString()
	@IsOptional()
	LOG_LEVEL?: string;

	@IsString()
	@IsOptional()
	APP_VERSION?: string;
}

export function validate(config: Record<string, unknown>) {
	const validatedConfig = plainToInstance(EnvironmentVariables, config, {
		enableImplicitConversion: true,
	});
	const errors = validateSync(validatedConfig, {
		skipMissingProperties: false,
		forbidUnknownValues: true,
	});

	if (errors.length > 0) {
		throw new Error(
			`Environment validation failed:\n${errors.map((e) => e.toString()).join('\n')}`,
		);
	}

	return validatedConfig;
}
