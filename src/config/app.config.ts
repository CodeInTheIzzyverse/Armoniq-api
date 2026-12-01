import { registerAs } from '@nestjs/config';

export interface AppConfig {
	port: number;
	nodeEnv: string;
	apiPrefix: string;
	frontendUrls: string[];
	trustProxy: boolean;
	swaggerEnabled: boolean;
	logLevel: string;
	version: string;
}

function parseBooleanEnv(
	value: string | undefined,
	defaultValue: boolean,
): boolean {
	if (value === undefined || value === '') {
		return defaultValue;
	}
	return value.toLowerCase() === 'true' || value === '1';
}

function normalizeOriginUrl(rawUrl: string): string {
	let trimmed = rawUrl.trim();
	while (trimmed.endsWith('/')) {
		trimmed = trimmed.slice(0, -1);
	}
	return trimmed;
}

export default registerAs('app', (): AppConfig => {
	const nodeEnv = process.env.NODE_ENV || 'development';
	const isProduction = nodeEnv === 'production';

	return {
		port: parseInt(process.env.PORT || '4000', 10),
		nodeEnv,
		apiPrefix: process.env.API_PREFIX || 'api',
		frontendUrls: (
			process.env.FRONTEND_URLS ||
			'http://localhost:3000,http://localhost:3001'
		)
			.split(',')
			.map(normalizeOriginUrl)
			.filter(Boolean),
		trustProxy: parseBooleanEnv(process.env.TRUST_PROXY, isProduction),
		swaggerEnabled: parseBooleanEnv(
			process.env.SWAGGER_ENABLED,
			!isProduction,
		),
		logLevel: process.env.LOG_LEVEL || (isProduction ? 'log' : 'debug'),
		version: process.env.APP_VERSION || '1.0.0',
	};
});
