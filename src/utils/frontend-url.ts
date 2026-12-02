import { UserRole } from '../enums';

const DEFAULT_CLIENT_URL = 'http://localhost:3000';
const DEFAULT_ADMIN_URL = 'http://localhost:3001';

function isAdminFrontendUrl(url: string): boolean {
	try {
		const parsed = new URL(url);
		return (
			parsed.hostname.toLowerCase().includes('admin') ||
			parsed.port === '3001'
		);
	} catch {
		const lower = url.toLowerCase();
		return lower.includes('admin') || lower.includes(':3001');
	}
}

export function resolveFrontendUrlForRole(
	frontendUrls: string | string[] | undefined,
	role: UserRole = UserRole.CLIENT,
): string {
	const rawList = Array.isArray(frontendUrls)
		? frontendUrls
		: typeof frontendUrls === 'string'
			? frontendUrls.split(',')
			: [];
	const normalized = rawList
		.map((url) => url.trim().replace(/\/+$/, ''))
		.filter(Boolean);

	if (normalized.length === 0) {
		return role === UserRole.ADMIN ? DEFAULT_ADMIN_URL : DEFAULT_CLIENT_URL;
	}

	if (role === UserRole.ADMIN) {
		return (
			normalized.find((url) => isAdminFrontendUrl(url)) ?? normalized[0]
		);
	}

	return normalized.find((url) => !isAdminFrontendUrl(url)) ?? normalized[0];
}
