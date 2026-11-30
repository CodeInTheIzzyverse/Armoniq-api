import { registerAs } from '@nestjs/config';

export interface PaymentConfig {
	wompiPublicKey: string;
	wompiPrivateKey: string;
	wompiBaseUrl: string;
	wompiEventsSecret: string;
	wompiIntegritySecret: string;
}

export default registerAs('payment', () => ({
	wompiPublicKey: process.env.WOMPI_PUBLIC_KEY || '',
	wompiPrivateKey: process.env.WOMPI_PRIVATE_KEY || '',
	wompiBaseUrl: process.env.WOMPI_BASE_URL || 'https://sandbox.wompi.co/v1',
	wompiEventsSecret: process.env.WOMPI_EVENTS_SECRET || '',
	wompiIntegritySecret: process.env.WOMPI_INTEGRITY_SECRET || '',
}));
