import {
	Inject,
	Injectable,
	Logger,
	InternalServerErrorException,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import * as crypto from 'crypto';
import paymentConfig from '../../config/payment.config';
import { WompiWebhookPayloadDto } from '../../dto/payments';

export interface WompiTransactionResponse {
	id: string;
	created_at: string;
	amount_in_cents: number;
	reference: string;
	customer_email?: string;
	currency: string;
	payment_method_type?: string;
	status: string;
	status_message?: string | null;
	shipping_address?: Record<string, unknown> | null;
	redirect_url?: string | null;
	payment_link_id?: string | null;
	payment_source_id?: string | null;
}

@Injectable()
export class WompiService {
	private readonly logger = new Logger(WompiService.name);

	constructor(
		@Inject(paymentConfig.KEY)
		private readonly config: ConfigType<typeof paymentConfig>,
	) {}

	getPublicKey(): string {
		return this.config.wompiPublicKey;
	}

	getBaseUrl(): string {
		return this.config.wompiBaseUrl;
	}

	generateReference(orderId: string): string {
		const timestamp = Date.now();
		const randomSuffix = crypto.randomBytes(3).toString('hex');
		return `ARM-${orderId}-${timestamp}-${randomSuffix}`;
	}

	calculateIntegritySignature(
		reference: string,
		amountInCents: number,
		currency: string,
	): string {
		const integritySecret = this.config.wompiIntegritySecret;
		if (!integritySecret) {
			this.logger.warn(
				'WOMPI_INTEGRITY_SECRET is not configured. Integrity signature cannot be generated.',
			);
			return '';
		}

		const dataToSign = `${reference}${amountInCents}${currency}${integritySecret}`;
		return crypto.createHash('sha256').update(dataToSign).digest('hex');
	}

	verifyWebhookSignature(payload: WompiWebhookPayloadDto): boolean {
		const eventsSecret = this.config.wompiEventsSecret;
		if (!eventsSecret) {
			this.logger.warn(
				'WOMPI_EVENTS_SECRET is not configured. Rejecting webhook validation.',
			);
			return false;
		}

		if (
			!payload ||
			!payload.signature ||
			!payload.signature.properties ||
			!payload.signature.checksum ||
			payload.timestamp === undefined
		) {
			this.logger.warn('Webhook payload is missing signature components');
			return false;
		}

		try {
			let concatenatedValues = '';

			for (const propPath of payload.signature.properties) {
				const val = this.extractNestedProperty(
					payload.data as unknown as Record<string, unknown>,
					propPath,
				);
				if (
					val === undefined ||
					val === null ||
					(typeof val !== 'string' &&
						typeof val !== 'number' &&
						typeof val !== 'boolean')
				) {
					this.logger.warn(
						`Property "${propPath}" not found or not primitive in webhook payload data`,
					);
					return false;
				}
				concatenatedValues += String(val);
			}

			concatenatedValues += String(payload.timestamp);
			concatenatedValues += eventsSecret;

			const computedChecksum = crypto
				.createHash('sha256')
				.update(concatenatedValues)
				.digest('hex');

			const expectedBuf = Buffer.from(computedChecksum, 'utf8');
			const actualBuf = Buffer.from(payload.signature.checksum, 'utf8');

			if (expectedBuf.length !== actualBuf.length) {
				return false;
			}

			return crypto.timingSafeEqual(expectedBuf, actualBuf);
		} catch (error) {
			this.logger.error(
				`Error verifying webhook signature: ${error instanceof Error ? error.message : String(error)}`,
			);
			return false;
		}
	}

	buildCheckoutUrl(
		reference: string,
		amountInCents: number,
		currency: string,
		integritySignature: string,
		redirectUrl?: string,
	): string {
		const baseUrl = 'https://checkout.wompi.co/p/';
		const params = new URLSearchParams({
			'public-key': this.config.wompiPublicKey,
			currency,
			'amount-in-cents': amountInCents.toString(),
			reference,
		});

		if (integritySignature) {
			params.append('signature:integrity', integritySignature);
		}

		if (redirectUrl) {
			params.append('redirect-url', redirectUrl);
		}

		return `${baseUrl}?${params.toString()}`;
	}

	async getTransaction(
		transactionId: string,
	): Promise<WompiTransactionResponse | null> {
		const baseUrl = this.config.wompiBaseUrl.replace(/\/+$/, '');
		const url = `${baseUrl}/transactions/${encodeURIComponent(transactionId)}`;

		try {
			const headers: Record<string, string> = {
				Accept: 'application/json',
			};

			if (this.config.wompiPrivateKey) {
				headers.Authorization = `Bearer ${this.config.wompiPrivateKey}`;
			} else if (this.config.wompiPublicKey) {
				headers.Authorization = `Bearer ${this.config.wompiPublicKey}`;
			}

			const response = await fetch(url, {
				method: 'GET',
				headers,
			});

			if (!response.ok) {
				if (response.status === 404) {
					return null;
				}
				const text = await response.text();
				this.logger.error(
					`Wompi API error (${response.status}): ${text}`,
				);
				throw new InternalServerErrorException(
					`Failed to retrieve transaction from Wompi API: HTTP ${response.status}`,
				);
			}

			const json = (await response.json()) as {
				data: WompiTransactionResponse;
			};
			return json.data;
		} catch (error) {
			if (error instanceof InternalServerErrorException) {
				throw error;
			}
			this.logger.error(
				`Network error connecting to Wompi API: ${error instanceof Error ? error.message : String(error)}`,
			);
			throw new InternalServerErrorException(
				`Network error communicating with Wompi API`,
			);
		}
	}

	private extractNestedProperty(
		data: Record<string, unknown>,
		path: string,
	): unknown {
		const parts = path.split('.');
		let current: unknown = data;

		for (const part of parts) {
			if (current === null || typeof current !== 'object') {
				return undefined;
			}
			current = (current as Record<string, unknown>)[part];
		}

		return current;
	}
}
