import { buildEmailLayout } from './email-layout.template';

export interface WelcomeEmailData {
	userName: string;
	verificationUrl: string;
}

export function buildWelcomeEmailTemplate({
	userName,
	verificationUrl,
}: WelcomeEmailData): string {
	return buildEmailLayout({
		preheader:
			'Welcome to Armoniq — verify your email address to get started.',
		badgeLabel: 'Welcome to Armoniq',
		heading: `Welcome to Armoniq, ${userName}!`,
		greetingName: userName,
		introParagraphs: [
			'Thank you for joining Armoniq — your destination for musical instruments and professional studio gear.',
			'To activate your account, please verify your email address using the button below:',
		],
		ctaLabel: 'Verify Email Address',
		ctaUrl: verificationUrl,
		expiryNote:
			'For your security, this verification link expires in 24 hours.',
		footerNote:
			'If you did not create an account with Armoniq, you can safely ignore this email.',
	});
}
