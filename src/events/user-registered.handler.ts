import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OnEvent } from '@nestjs/event-emitter';
import { EmailService } from '../integrations/email/email.service';
import { UserRegisteredEvent } from './user-registered.event';
import { AppConfig } from '../config/app.config';
import { resolveFrontendUrlForRole } from '../utils/frontend-url';

@Injectable()
export class UserRegisteredHandler {
	private readonly logger = new Logger(UserRegisteredHandler.name);

	constructor(
		private readonly emailService: EmailService,
		private readonly configService: ConfigService<AppConfig>,
	) {}

	@OnEvent('user.registered')
	async handleUserRegisteredEvent(event: UserRegisteredEvent): Promise<void> {
		const { userId, email, firstName, verificationToken, role } = event;

		const frontendUrls =
			this.configService.get<string[]>(
				'app.frontendUrls' as keyof AppConfig,
			) ||
			this.configService.get<string[]>('frontendUrls', {
				infer: true,
			});
		const frontendUrl = resolveFrontendUrlForRole(frontendUrls, role);

		const verificationUrl = `${frontendUrl}/verify-email?token=${encodeURIComponent(verificationToken)}&userId=${encodeURIComponent(userId)}`;

		try {
			await this.emailService.sendEmailVerificationEmail(
				email,
				firstName,
				verificationUrl,
			);
			this.logger.log(
				`Verification email sent to user ${userId} (${email})`,
			);
		} catch (error) {
			this.logger.error(
				`Failed to send verification email to user ${userId} (${email})`,
				error,
			);
		}
	}
}
