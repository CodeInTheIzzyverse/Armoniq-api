import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigService } from '@nestjs/config';
import { AppConfig } from '../../../src/config/app.config';
import { UserRole } from '../../../src/enums';
import { EmailService } from '../../../src/integrations/email/email.service';
import { UserRegisteredHandler } from '../../../src/events/user-registered.handler';
import { PasswordResetRequestedHandler } from '../../../src/events/password-reset-requested.handler';
import { PasswordResetRequestedEvent } from '../../../src/events/password-reset-requested.event';
import { UserRegisteredEvent } from '../../../src/events/user-registered.event';

describe('authentication email handlers', () => {
	const emailService = {
		sendEmailVerificationEmail: vi.fn().mockResolvedValue(undefined),
		sendPasswordResetEmail: vi.fn().mockResolvedValue(undefined),
	} as unknown as EmailService;
	const configService = {
		get: vi.fn((key: string) => {
			if (key === 'app.frontendUrls') {
				return [
					'https://armoniq-admin.vercel.app',
					'https://armoniq.vercel.app',
				];
			}
			return undefined;
		}),
	} as unknown as ConfigService<AppConfig>;

	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('routes CLIENT verification links to the storefront URL', async () => {
		const handler = new UserRegisteredHandler(emailService, configService);
		const sendVerification = vi.spyOn(
			emailService,
			'sendEmailVerificationEmail',
		);

		await handler.handleUserRegisteredEvent(
			new UserRegisteredEvent(
				'user-id',
				'client@example.com',
				'Carlos',
				'verification-token',
				UserRole.CLIENT,
			),
		);

		expect(sendVerification).toHaveBeenCalledWith(
			'client@example.com',
			'Carlos',
			'https://armoniq.vercel.app/verify-email?token=verification-token&userId=user-id',
		);
	});

	it('routes ADMIN verification links to the admin console URL', async () => {
		const handler = new UserRegisteredHandler(emailService, configService);
		const sendVerification = vi.spyOn(
			emailService,
			'sendEmailVerificationEmail',
		);

		await handler.handleUserRegisteredEvent(
			new UserRegisteredEvent(
				'admin-id',
				'admin@example.com',
				'Isabela',
				'admin-token',
				UserRole.ADMIN,
			),
		);

		expect(sendVerification).toHaveBeenCalledWith(
			'admin@example.com',
			'Isabela',
			'https://armoniq-admin.vercel.app/verify-email?token=admin-token&userId=admin-id',
		);
	});

	it('routes CLIENT and ADMIN password reset links to their respective frontends', async () => {
		const handler = new PasswordResetRequestedHandler(
			emailService,
			configService,
		);
		const sendReset = vi.spyOn(emailService, 'sendPasswordResetEmail');

		await handler.handle(
			new PasswordResetRequestedEvent(
				'client-id',
				'client@example.com',
				'Carlos',
				'reset-client',
				UserRole.CLIENT,
			),
		);
		await handler.handle(
			new PasswordResetRequestedEvent(
				'admin-id',
				'admin@example.com',
				'Isabela',
				'reset-admin',
				UserRole.ADMIN,
			),
		);

		expect(sendReset).toHaveBeenNthCalledWith(
			1,
			'client@example.com',
			'Carlos',
			'https://armoniq.vercel.app/reset-password?token=reset-client&userId=client-id',
		);
		expect(sendReset).toHaveBeenNthCalledWith(
			2,
			'admin@example.com',
			'Isabela',
			'https://armoniq-admin.vercel.app/reset-password?token=reset-admin&userId=admin-id',
		);
	});
});
