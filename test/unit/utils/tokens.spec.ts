import { describe, expect, it } from 'vitest';
import {
	generateEmailVerificationToken,
	generatePasswordResetToken,
	generateSecureToken,
} from '../../../src/utils/tokens';

describe('token utilities', () => {
	it('generates cryptographically random hex tokens of expected length', () => {
		const token16 = generateSecureToken(16);
		const tokenDefault = generateSecureToken();
		const verifyToken = generateEmailVerificationToken();
		const resetToken = generatePasswordResetToken();

		expect(token16).toMatch(/^[a-f0-9]{32}$/);
		expect(tokenDefault).toMatch(/^[a-f0-9]{64}$/);
		expect(verifyToken).toMatch(/^[a-f0-9]{64}$/);
		expect(resetToken).toMatch(/^[a-f0-9]{64}$/);
		expect(verifyToken).not.toBe(resetToken);
	});
});
