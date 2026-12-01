import { registerAs } from '@nestjs/config';

export interface AuthConfig {
	jwtAccessSecret: string;
	jwtRefreshSecret: string;
	jwtAccessExpiresIn: string;
	jwtRefreshExpiresIn: string;
}

export default registerAs('auth', () => ({
	jwtAccessSecret:
		process.env.JWT_ACCESS_SECRET ||
		(process.env.NODE_ENV === 'test'
			? 'test-jwt-access-secret-32-chars-long-fallback!'
			: ''),
	jwtRefreshSecret:
		process.env.JWT_REFRESH_SECRET ||
		(process.env.NODE_ENV === 'test'
			? 'test-jwt-refresh-secret-32-chars-long-fallback!'
			: ''),
	jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
	jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
}));
