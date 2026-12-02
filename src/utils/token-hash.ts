import { createHash, timingSafeEqual } from 'node:crypto';
import { verifyPassword } from './password';

const SHA256_PREFIX = 'sha256:';

function sha256Hex(value: string): string {
	return createHash('sha256').update(value).digest('hex');
}

/**
 * Fast, deterministic cryptographic hash for high-entropy JWT refresh tokens.
 * Unlike human passwords (which require Argon2), signed JWTs already carry
 * cryptographic entropy, so SHA-256 avoids multi-second CPU stalls on logout/refresh.
 */
export function hashRefreshToken(token: string): string {
	return `${SHA256_PREFIX}${sha256Hex(token)}`;
}

/**
 * Verifies a refresh token against either a SHA-256 hash or a legacy Argon2 hash.
 */
export async function verifyRefreshTokenHash(
	token: string,
	storedHash: string,
): Promise<boolean> {
	if (storedHash.startsWith(SHA256_PREFIX)) {
		const expectedHex = storedHash.slice(SHA256_PREFIX.length);
		const actualHex = sha256Hex(token);
		const expectedBuf = Buffer.from(expectedHex, 'utf8');
		const actualBuf = Buffer.from(actualHex, 'utf8');
		if (expectedBuf.length !== actualBuf.length) {
			return false;
		}
		return timingSafeEqual(expectedBuf, actualBuf);
	}

	return verifyPassword(token, storedHash);
}
