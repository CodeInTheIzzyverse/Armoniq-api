import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { Resend } from 'resend';
import { EmailConfig } from '../../config/email.config';
import {
	buildEmailVerificationTemplate,
	buildPasswordResetTemplate,
	buildWelcomeEmailTemplate,
} from './templates';

interface GasWebhookResponse {
	ok?: boolean;
	error?: string;
}

@Injectable()
export class EmailService {
	private readonly logger = new Logger(EmailService.name);
	private readonly resend: Resend | null;
	private readonly gasWebhookUrl: string;
	private readonly gasWebhookSecret: string;
	private readonly fromEmail: string;
	private readonly fromName: string;

	constructor(private readonly configService: ConfigService<EmailConfig>) {
		const apiKey = this.readConfig('resendApiKey', 'email.resendApiKey');
		this.gasWebhookUrl = this.readConfig(
			'gasWebhookUrl',
			'email.gasWebhookUrl',
		);
		this.gasWebhookSecret = this.readConfig(
			'gasWebhookSecret',
			'email.gasWebhookSecret',
		);
		this.fromEmail =
			this.readConfig('mailFrom', 'email.mailFrom') ||
			'noreply@armoniq.com';
		this.fromName =
			this.readConfig('mailFromName', 'email.mailFromName') || 'Armoniq';

		this.resend = apiKey ? new Resend(apiKey) : null;

		if (this.gasWebhookUrl) {
			this.logger.log(
				'Email transport configured: Google Apps Script HTTPS webhook.',
			);
			return;
		}

		if (!this.resend) {
			this.logger.warn(
				'Neither GAS_MAIL_WEBHOOK_URL nor RESEND_API_KEY is configured. Email sending will be disabled.',
			);
		}
	}

	async sendWelcomeEmail(
		to: string,
		userName: string,
		verificationUrl: string,
	): Promise<void> {
		const html = buildWelcomeEmailTemplate({
			userName,
			verificationUrl,
		});

		await this.dispatchEmail(
			to,
			'Welcome to Armoniq - Verify Your Email',
			html,
			'Failed to send welcome email',
		);
	}

	async sendEmailVerificationEmail(
		to: string,
		userName: string,
		verificationUrl: string,
	): Promise<void> {
		await this.dispatchEmail(
			to,
			'Verify your Armoniq email',
			buildEmailVerificationTemplate({ userName, verificationUrl }),
			'Failed to send email',
		);
	}

	async sendPasswordResetEmail(
		to: string,
		userName: string,
		resetUrl: string,
	): Promise<void> {
		await this.dispatchEmail(
			to,
			'Reset your Armoniq password',
			buildPasswordResetTemplate({ userName, resetUrl }),
			'Failed to send email',
		);
	}

	private readConfig(
		directKey: keyof EmailConfig,
		namespacedKey: string,
	): string {
		const value =
			this.configService.get<string>(directKey, { infer: true }) ||
			this.configService.get<string>(namespacedKey as keyof EmailConfig);
		return typeof value === 'string' ? value.trim() : '';
	}

	private async dispatchEmail(
		to: string,
		subject: string,
		html: string,
		failureMessage: string,
	): Promise<void> {
		if (this.gasWebhookUrl) {
			await this.sendViaGasWebhook(to, subject, html, failureMessage);
			return;
		}

		if (!this.resend) {
			this.logger.warn(
				`Skipping email "${subject}" to ${to} because no email transport is configured.`,
			);
			return;
		}

		await this.sendViaResend(to, subject, html, failureMessage);
	}

	private async sendViaGasWebhook(
		to: string,
		subject: string,
		html: string,
		failureMessage: string,
	): Promise<void> {
		try {
			const response = await axios.post<GasWebhookResponse>(
				this.gasWebhookUrl,
				{
					secret: this.gasWebhookSecret,
					to,
					subject,
					html,
					fromName: this.fromName,
				},
				{
					headers: { 'Content-Type': 'application/json' },
					timeout: 15_000,
					maxRedirects: 5,
				},
			);

			const data = response.data;
			if (!data || data.ok !== true) {
				this.logger.error(
					`Google Apps Script webhook rejected email "${subject}" to ${to}: ${JSON.stringify(data)}`,
				);
				throw new Error(failureMessage);
			}

			this.logger.log(
				`Email "${subject}" sent successfully to ${to} via Google Apps Script`,
			);
		} catch (error) {
			this.logger.error(
				`Failed to send email "${subject}" to ${to} via Google Apps Script`,
				error,
			);
			throw new Error(failureMessage);
		}
	}

	private async sendViaResend(
		to: string,
		subject: string,
		html: string,
		failureMessage: string,
	): Promise<void> {
		if (!this.resend) {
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
				throw new Error(failureMessage);
			}

			this.logger.log(`Email "${subject}" sent successfully to ${to}`);
		} catch (error) {
			this.logger.error(`Failed to send email to ${to}`, error);
			throw new Error(failureMessage);
		}
	}
}
