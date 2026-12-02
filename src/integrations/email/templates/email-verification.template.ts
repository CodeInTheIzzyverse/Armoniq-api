import { buildEmailLayout } from './email-layout.template';

export interface EmailVerificationData {
	userName: string;
	verificationUrl: string;
}

export function buildEmailVerificationTemplate({
	userName,
	verificationUrl,
}: EmailVerificationData): string {
	return buildEmailLayout({
		preheader:
			'Confirm your email address to activate your Armoniq account.',
		badgeLabel: 'Account Verification',
		heading: 'Verify your Armoniq email',
		greetingName: userName,
		introParagraphs: [
			'Welcome to Armoniq! Confirm your email address to activate your account and get full access to the platform.',
			'Click the button below to complete your verification securely:',
		],
		ctaLabel: 'Verify Email Address',
		ctaUrl: verificationUrl,
		expiryNote:
			'For your security, this verification link is single-use and expires in 24 hours.',
		footerNote:
			'If you did not create an Armoniq account, you can safely ignore this email.',
	});
}
