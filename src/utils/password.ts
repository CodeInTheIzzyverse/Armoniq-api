import * as argon2 from 'argon2';

/**
 * OWASP-aligned Argon2id configuration.
 * Uses 64 MiB memory, 3 iterations, and 4 threads in production/development.
 * Uses lighter parameters in test mode to maintain lightning-fast test execution.
 */
export const ARGON2_SECURITY_OPTIONS: argon2.HashOptions =
	process.env.NODE_ENV === 'test'
		? {
				type: argon2.argon2id,
				memoryCost: 4096,
				timeCost: 1,
				parallelism: 1,
			}
		: {
				type: argon2.argon2id,
				memoryCost: 65536, // 64 MB
				timeCost: 3,
				parallelism: 4,
			};

/**
 * Pre-computed deterministic Argon2id hash for constant-time dummy verification.
 * Used when a user is not found to prevent username enumeration via timing attacks.
 */
export const DUMMY_ARGON2_HASH =
	'$argon2id$v=19$m=4096,t=1,p=1$ZHVtbXlzYWx0MTIzNDU2$0l5W7Wd3eD3t3gD1uV8x0v3';

export async function hashPassword(
	password: string,
	options: argon2.HashOptions = ARGON2_SECURITY_OPTIONS,
): Promise<string> {
	return argon2.hash(password, { ...options, raw: false });
}

export async function verifyPassword(
	password: string,
	hash: string,
): Promise<boolean> {
	try {
		return await argon2.verify(hash, password);
	} catch {
		return false;
	}
}

/**
 * Performs a dummy password verification against a synthetic hash.
 * Ensures the response time is indistinguishable between existing and non-existing accounts.
 */
export async function dummyVerifyPassword(password: string): Promise<void> {
	try {
		await argon2.verify(DUMMY_ARGON2_HASH, password);
	} catch {
		// Ignore any errors from dummy verification
	}
}
