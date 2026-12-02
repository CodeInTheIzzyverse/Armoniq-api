import { buildEmailLayout } from './email-layout.template';

export interface PasswordResetData {
	userName: string;
	resetUrl: string;
}

export function buildPasswordResetTemplate({
	userName,
	resetUrl,
}: PasswordResetData): string {
	return buildEmailLayout({
		preheader: 'Reset your Armoniq account password securely.',
		badgeLabel: 'Password Recovery',
		heading: 'Reset your Armoniq password',
		greetingName: userName,
		introParagraphs: [
			'We received a request to reset the password associated with your Armoniq account.',
			'Click the button below to choose a new password:',
		],
		ctaLabel: 'Reset Password',
		ctaUrl: resetUrl,
		expiryNote:
			'For your security, this single-use password reset link expires in 15 minutes.',
		footerNote:
			'If you did not request a password reset, you can safely ignore this email — your password will remain unchanged.',
	});
}
