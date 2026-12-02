import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { EmailConfig } from '../../config/email.config';
import {
	buildEmailVerificationTemplate,
	buildPasswordResetTemplate,
	buildWelcomeEmailTemplate,
} from './templates';

@Injectable()
export class EmailService {
	private readonly logger = new Logger(EmailService.name);
	private readonly resend: Resend | null;
	private readonly fromEmail: string;
	private readonly fromName: string;

	constructor(private readonly configService: ConfigService<EmailConfig>) {
		const apiKey =
			this.configService.get<string>('resendApiKey', { infer: true }) ||
			this.configService.get<string>(
				'email.resendApiKey' as keyof EmailConfig,
			);
		this.fromEmail =
			this.configService.get<string>('mailFrom', { infer: true }) ||
			this.configService.get<string>(
				'email.mailFrom' as keyof EmailConfig,
			) ||
			'noreply@armoniq.com';
		this.fromName =
			this.configService.get<string>('mailFromName', { infer: true }) ||
			this.configService.get<string>(
				'email.mailFromName' as keyof EmailConfig,
			) ||
			'Armoniq';

		if (!apiKey) {
			this.logger.warn(
				'RESEND_API_KEY is not configured. Email sending will be disabled.',
			);
			this.resend = null;
			return;
		}

		this.resend = new Resend(apiKey);
	}

	async sendWelcomeEmail(
		to: string,
		userName: string,
		verificationUrl: string,
	): Promise<void> {
		if (!this.resend) {
			this.logger.warn(
				`Skipping welcome email to ${to} because RESEND_API_KEY is not configured.`,
			);
			return;
		}

		const html = buildWelcomeEmailTemplate({
			userName,
			verificationUrl,
		});

		try {
			const result = await this.resend.emails.send({
				from: `${this.fromName} <${this.fromEmail}>`,
				to,
				subject: 'Welcome to Armoniq - Verify Your Email',
				html,
			});

			if (result.error) {
				this.logger.error(
					`Failed to send welcome email to ${to}`,
					result.error,
				);
				throw new Error('Failed to send welcome email');
			}

			this.logger.log(`Welcome email sent successfully to ${to}`);
		} catch (error) {
			this.logger.error(`Failed to send welcome email to ${to}`, error);
			throw new Error('Failed to send welcome email');
		}
	}

	async sendEmailVerificationEmail(
		to: string,
		userName: string,
		verificationUrl: string,
	): Promise<void> {
		await this.sendTemplateEmail(
			to,
			'Verify your Armoniq email',
			buildEmailVerificationTemplate({ userName, verificationUrl }),
		);
	}

	async sendPasswordResetEmail(
		to: string,
		userName: string,
		resetUrl: string,
	): Promise<void> {
		await this.sendTemplateEmail(
			to,
			'Reset your Armoniq password',
			buildPasswordResetTemplate({ userName, resetUrl }),
		);
	}

	private async sendTemplateEmail(
		to: string,
		subject: string,
		html: string,
	): Promise<void> {
		if (!this.resend) {
			this.logger.warn(
				`Skipping email "${subject}" to ${to} because RESEND_API_KEY is not configured.`,
			);
			return;
		}

		try {
			const result = await this.resend.emails.send({
				from: `${this.fromName} <${this.fromEmail}>`,
				to,
				subject,
				html,
			});

			if (result.error) {
				this.logger.error(
					`Resend rejected email "${subject}" to ${to} (from: ${this.fromEmail}): ${JSON.stringify(result.error)}`,
				);
				throw new Error('Failed to send email');
			}

			this.logger.log(`Email "${subject}" sent successfully to ${to}`);
		} catch (error) {
			this.logger.error(`Failed to send email to ${to}`, error);
			throw new Error('Failed to send email');
		}
	}
}
