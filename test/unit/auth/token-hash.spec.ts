import { describe, expect, it } from 'vitest';
import { hashPassword } from '../../../src/utils/password';
import {
	hashRefreshToken,
	verifyRefreshTokenHash,
} from '../../../src/utils/token-hash';

describe('refresh token hashing utility', () => {
	it('hashes and verifies refresh tokens using SHA-256', async () => {
		const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.refresh-payload';
		const hash = hashRefreshToken(token);

		expect(hash.startsWith('sha256:')).toBe(true);
		await expect(verifyRefreshTokenHash(token, hash)).resolves.toBe(true);
		await expect(
			verifyRefreshTokenHash(`${token}-tampered`, hash),
		).resolves.toBe(false);
	});

	it('remains backwards-compatible with legacy Argon2 refresh token hashes', async () => {
		const token = 'legacy-refresh-token-value';
		const legacyHash = await hashPassword(token);

		await expect(verifyRefreshTokenHash(token, legacyHash)).resolves.toBe(
			true,
		);
		await expect(
			verifyRefreshTokenHash('wrong-token', legacyHash),
		).resolves.toBe(false);
	});
});
