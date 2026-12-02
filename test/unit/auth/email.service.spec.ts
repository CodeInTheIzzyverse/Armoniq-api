import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigService } from '@nestjs/config';
import { EmailConfig } from '../../../src/config/email.config';
import { EmailService } from '../../../src/integrations/email/email.service';
import { buildEmailVerificationTemplate } from '../../../src/integrations/email/templates/email-verification.template';
import { buildPasswordResetTemplate } from '../../../src/integrations/email/templates/password-reset.template';

const { send, axiosPost } = vi.hoisted(() => ({
	send: vi.fn(),
	axiosPost: vi.fn(),
}));

vi.mock('resend', () => ({
	Resend: class {
		emails = { send };
	},
}));

vi.mock('axios', () => ({
	default: {
		post: axiosPost,
	},
}));

describe('EmailService and templates', () => {
	let service: EmailService;

	beforeEach(() => {
		send.mockReset();
		axiosPost.mockReset();
		send.mockResolvedValue({ data: { id: 'email-id' }, error: null });
		axiosPost.mockResolvedValue({ data: { ok: true } });
		service = new EmailService({
			get: vi.fn((key: string) => {
				if (key === 'resendApiKey') return 'resend-key';
				if (key === 'mailFrom') return 'noreply@example.com';
				if (key === 'mailFromName') return 'Armoniq';
				return undefined;
			}),
		} as unknown as ConfigService<EmailConfig>);
	});

	it('sends verification and password-reset templates through Resend', async () => {
		await service.sendEmailVerificationEmail(
			'user@example.com',
			'John',
			'https://example.com/verify',
		);
		await service.sendPasswordResetEmail(
			'user@example.com',
			'John',
			'https://example.com/reset',
		);

		expect(send).toHaveBeenCalledTimes(2);
		expect(send).toHaveBeenNthCalledWith(
			1,
			expect.objectContaining({ subject: 'Verify your Armoniq email' }),
		);
		expect(send).toHaveBeenNthCalledWith(
			2,
			expect.objectContaining({ subject: 'Reset your Armoniq password' }),
		);
	});

	it('throws when Resend returns an error', async () => {
		send.mockResolvedValueOnce({ error: { message: 'provider failure' } });

		await expect(
			service.sendPasswordResetEmail(
				'user@example.com',
				'John',
				'https://example.com/reset',
			),
		).rejects.toThrow('Failed to send email');
	});

	it('renders the token URLs in both templates', () => {
		expect(
			buildEmailVerificationTemplate({
				userName: 'John',
				verificationUrl: 'https://example.com/verify',
			}),
		).toContain('https://example.com/verify');
		expect(
			buildPasswordResetTemplate({
				userName: 'John',
				resetUrl: 'https://example.com/reset',
			}),
		).toContain('https://example.com/reset');
	});

	it('sends welcome email and handles provider failures', async () => {
		await service.sendWelcomeEmail(
			'user@example.com',
			'John',
			'https://example.com/verify',
		);

		expect(send).toHaveBeenCalledWith(
			expect.objectContaining({
				subject: 'Welcome to Armoniq - Verify Your Email',
			}),
		);

		send.mockResolvedValueOnce({ error: { message: 'rate limit' } });
		await expect(
			service.sendWelcomeEmail(
				'user@example.com',
				'John',
				'https://example.com/verify',
			),
		).rejects.toThrow('Failed to send welcome email');
	});

	it('disables email sending gracefully when RESEND_API_KEY is not configured', async () => {
		const unconfiguredService = new EmailService({
			get: vi.fn(() => undefined),
		} as unknown as ConfigService<EmailConfig>);

		await expect(
			unconfiguredService.sendWelcomeEmail(
				'user@example.com',
				'John',
				'https://example.com/verify',
			),
		).resolves.toBeUndefined();
		await expect(
			unconfiguredService.sendEmailVerificationEmail(
				'user@example.com',
				'John',
				'https://example.com/verify',
			),
		).resolves.toBeUndefined();
		expect(send).not.toHaveBeenCalled();
		expect(axiosPost).not.toHaveBeenCalled();
	});

	it('sends emails via Google Apps Script webhook when GAS_MAIL_WEBHOOK_URL is configured (taking priority over Resend)', async () => {
		const gasService = new EmailService({
			get: vi.fn((key: string) => {
				if (key === 'email.gasWebhookUrl') {
					return 'https://script.google.com/macros/s/test-deploy-id/exec';
				}
				if (key === 'email.gasWebhookSecret') {
					return 'super-secret-token';
				}
				if (key === 'email.resendApiKey') return 'resend-key';
				if (key === 'email.mailFromName') return 'Armoniq';
				return undefined;
			}),
		} as unknown as ConfigService<EmailConfig>);

		await gasService.sendEmailVerificationEmail(
			'customer@outlook.com',
			'Isabela',
			'https://armoniq.vercel.app/api/v1/auth/verify-email?token=abc',
		);

		expect(send).not.toHaveBeenCalled();
		expect(axiosPost).toHaveBeenCalledWith(
			'https://script.google.com/macros/s/test-deploy-id/exec',
			expect.objectContaining({
				secret: 'super-secret-token',
				to: 'customer@outlook.com',
				subject: 'Verify your Armoniq email',
				fromName: 'Armoniq',
				html: expect.stringContaining('token=abc'),
			}),
			expect.objectContaining({
				headers: { 'Content-Type': 'application/json' },
				timeout: 15_000,
			}),
		);
	});

	it('throws when Google Apps Script webhook returns ok: false or rejects', async () => {
		const gasService = new EmailService({
			get: vi.fn((key: string) => {
				if (key === 'gasWebhookUrl') {
					return 'https://script.google.com/macros/s/test-deploy-id/exec';
				}
				if (key === 'gasWebhookSecret') return 'secret';
				return undefined;
			}),
		} as unknown as ConfigService<EmailConfig>);

		axiosPost.mockResolvedValueOnce({
			data: { ok: false, error: 'Unauthorized' },
		});
		await expect(
			gasService.sendEmailVerificationEmail(
				'customer@outlook.com',
				'Isabela',
				'https://example.com/verify',
			),
		).rejects.toThrow('Failed to send email');

		axiosPost.mockRejectedValueOnce(new Error('Network error'));
		await expect(
			gasService.sendWelcomeEmail(
				'customer@outlook.com',
				'Isabela',
				'https://example.com/verify',
			),
		).rejects.toThrow('Failed to send welcome email');
	});
});
