import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { InternalServerErrorException } from '@nestjs/common';
import * as crypto from 'crypto';
import { WompiService } from '../../../src/integrations/wompi/wompi.service';
import { PaymentConfig } from '../../../src/config/payment.config';
import { WompiWebhookPayloadDto } from '../../../src/dto/payments';

describe('WompiService', () => {
	let service: WompiService;

	const mockConfig: PaymentConfig = {
		wompiPublicKey: 'pub_test_1234567890',
		wompiPrivateKey: 'prv_test_0987654321',
		wompiBaseUrl: 'https://sandbox.wompi.co/v1',
		wompiEventsSecret: 'test_events_secret_key',
		wompiIntegritySecret: 'test_integrity_secret_key',
	};

	beforeEach(() => {
		service = new WompiService(mockConfig);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe('configuration getters', () => {
		it('should return public key', () => {
			expect(service.getPublicKey()).toBe('pub_test_1234567890');
		});

		it('should return base url', () => {
			expect(service.getBaseUrl()).toBe('https://sandbox.wompi.co/v1');
		});
	});

	describe('generateReference', () => {
		it('should generate a reference with orderId and prefix ARM-', () => {
			const ref = service.generateReference('order-123');
			expect(ref).toMatch(/^ARM-order-123-\d+-[a-f0-9]{6}$/);
		});
	});

	describe('calculateIntegritySignature', () => {
		it('should calculate sha256 hex digest of concatenated string', () => {
			const reference = 'ARM-order-123-1732993200';
			const amountInCents = 15000000;
			const currency = 'COP';

			const expectedHash = crypto
				.createHash('sha256')
				.update(
					`${reference}${amountInCents}${currency}${mockConfig.wompiIntegritySecret}`,
				)
				.digest('hex');

			const result = service.calculateIntegritySignature(
				reference,
				amountInCents,
				currency,
			);
			expect(result).toBe(expectedHash);
		});

		it('should return empty string if integrity secret is not configured', () => {
			const serviceWithoutSecret = new WompiService({
				...mockConfig,
				wompiIntegritySecret: '',
			});

			const result = serviceWithoutSecret.calculateIntegritySignature(
				'ref',
				1000,
				'COP',
			);
			expect(result).toBe('');
		});
	});

	describe('verifyWebhookSignature', () => {
		it('should verify a valid webhook signature successfully', () => {
			const timestamp = 1732993200;
			const payload: WompiWebhookPayloadDto = {
				event: 'transaction.updated',
				data: {
					transaction: {
						id: '12345-tx',
						amount_in_cents: 25000000,
						reference: 'ARM-order-123',
						currency: 'COP',
						status: 'APPROVED',
					},
				},
				sent_at: '2026-11-30T14:00:00.000Z',
				timestamp,
				signature: {
					properties: [
						'transaction.id',
						'transaction.status',
						'transaction.amount_in_cents',
					],
					checksum: '',
				},
			};

			const concatenated = `12345-txAPPROVED25000000${timestamp}${mockConfig.wompiEventsSecret}`;
			const validChecksum = crypto
				.createHash('sha256')
				.update(concatenated)
				.digest('hex');

			payload.signature.checksum = validChecksum;

			const result = service.verifyWebhookSignature(payload);
			expect(result).toBe(true);
		});

		it('should return false if events secret is not configured', () => {
			const unconfiguredService = new WompiService({
				...mockConfig,
				wompiEventsSecret: '',
			});

			const result = unconfiguredService.verifyWebhookSignature({
				event: 'transaction.updated',
				data: { transaction: {} as never },
				sent_at: '2026-11-30T14:00:00.000Z',
				signature: { properties: ['transaction.id'], checksum: 'abc' },
				timestamp: 12345,
			});

			expect(result).toBe(false);
		});

		it('should return false if payload is missing signature components', () => {
			expect(
				service.verifyWebhookSignature(
					null as unknown as WompiWebhookPayloadDto,
				),
			).toBe(false);
			expect(
				service.verifyWebhookSignature(
					{} as unknown as WompiWebhookPayloadDto,
				),
			).toBe(false);
			expect(
				service.verifyWebhookSignature({
					event: 'transaction.updated',
					data: { transaction: {} as never },
					sent_at: '2026-11-30T14:00:00.000Z',
					signature: {} as never,
					timestamp: 12345,
				}),
			).toBe(false);
		});

		it('should return false if a property is not found in payload data', () => {
			const payload: WompiWebhookPayloadDto = {
				event: 'transaction.updated',
				data: {
					transaction: {
						id: '12345-tx',
						amount_in_cents: 25000000,
						reference: 'ARM-order-123',
						currency: 'COP',
						status: 'APPROVED',
					},
				},
				sent_at: '2026-11-30T14:00:00.000Z',
				timestamp: 12345,
				signature: {
					properties: ['transaction.non_existent_prop'],
					checksum: 'abc',
				},
			};

			const result = service.verifyWebhookSignature(payload);
			expect(result).toBe(false);
		});

		it('should return false if checksum does not match', () => {
			const payload: WompiWebhookPayloadDto = {
				event: 'transaction.updated',
				data: {
					transaction: {
						id: '12345-tx',
						amount_in_cents: 25000000,
						reference: 'ARM-order-123',
						currency: 'COP',
						status: 'APPROVED',
					},
				},
				sent_at: '2026-11-30T14:00:00.000Z',
				timestamp: 12345,
				signature: {
					properties: ['transaction.id'],
					checksum:
						'0000000000000000000000000000000000000000000000000000000000000000',
				},
			};

			const result = service.verifyWebhookSignature(payload);
			expect(result).toBe(false);
		});

		it('should return false if checksum length differs', () => {
			const payload: WompiWebhookPayloadDto = {
				event: 'transaction.updated',
				data: {
					transaction: {
						id: '12345-tx',
						amount_in_cents: 25000000,
						reference: 'ARM-order-123',
						currency: 'COP',
						status: 'APPROVED',
					},
				},
				sent_at: '2026-11-30T14:00:00.000Z',
				timestamp: 12345,
				signature: {
					properties: ['transaction.id'],
					checksum: 'short',
				},
			};

			const result = service.verifyWebhookSignature(payload);
			expect(result).toBe(false);
		});
	});

	describe('buildCheckoutUrl', () => {
		it('should build proper checkout url with query params', () => {
			const url = service.buildCheckoutUrl(
				'ARM-123',
				500000,
				'COP',
				'sig123',
				'http://localhost:3000/done',
			);

			expect(url).toContain('https://checkout.wompi.co/p/?');
			expect(url).toContain('public-key=pub_test_1234567890');
			expect(url).toContain('currency=COP');
			expect(url).toContain('amount-in-cents=500000');
			expect(url).toContain('reference=ARM-123');
			expect(url).toContain('signature%3Aintegrity=sig123');
			expect(url).toContain(
				'redirect-url=http%3A%2F%2Flocalhost%3A3000%2Fdone',
			);
		});

		it('should omit optional params if not provided', () => {
			const url = service.buildCheckoutUrl('ARM-123', 500000, 'COP', '');

			expect(url).not.toContain('signature%3Aintegrity');
			expect(url).not.toContain('redirect-url');
		});
	});

	describe('getTransaction', () => {
		it('should fetch transaction with private key', async () => {
			const mockResponseData = {
				id: 'tx-123',
				status: 'APPROVED',
				reference: 'ARM-123',
				amount_in_cents: 100000,
				currency: 'COP',
			};

			global.fetch = vi.fn().mockResolvedValue({
				ok: true,
				status: 200,
				json: vi.fn().mockResolvedValue({ data: mockResponseData }),
			});

			const result = await service.getTransaction('tx-123');
			expect(result).toEqual(mockResponseData);
			expect(global.fetch).toHaveBeenCalled();
			const fetchCalls = (
				global.fetch as unknown as {
					mock: {
						calls: Array<
							[string, { headers: Record<string, string> }]
						>;
					};
				}
			).mock.calls;
			expect(fetchCalls[0][0]).toBe(
				'https://sandbox.wompi.co/v1/transactions/tx-123',
			);
			expect(fetchCalls[0][1].headers.Authorization).toBe(
				'Bearer prv_test_0987654321',
			);
		});

		it('should fetch transaction with public key when private key is empty', async () => {
			const serviceWithPubKeyOnly = new WompiService({
				...mockConfig,
				wompiPrivateKey: '',
			});

			global.fetch = vi.fn().mockResolvedValue({
				ok: true,
				status: 200,
				json: vi.fn().mockResolvedValue({ data: { id: 'tx-123' } }),
			});

			await serviceWithPubKeyOnly.getTransaction('tx-123');
			expect(global.fetch).toHaveBeenCalled();
			const fetchCalls = (
				global.fetch as unknown as {
					mock: {
						calls: Array<
							[string, { headers: Record<string, string> }]
						>;
					};
				}
			).mock.calls;
			expect(fetchCalls[0][0]).toBe(
				'https://sandbox.wompi.co/v1/transactions/tx-123',
			);
			expect(fetchCalls[0][1].headers.Authorization).toBe(
				'Bearer pub_test_1234567890',
			);
		});

		it('should return null when transaction is not found (404)', async () => {
			global.fetch = vi.fn().mockResolvedValue({
				ok: false,
				status: 404,
				text: vi.fn().mockResolvedValue('Not found'),
			});

			const result = await service.getTransaction('tx-unknown');
			expect(result).toBeNull();
		});

		it('should throw InternalServerErrorException on API error', async () => {
			global.fetch = vi.fn().mockResolvedValue({
				ok: false,
				status: 500,
				text: vi.fn().mockResolvedValue('Internal error'),
			});

			await expect(service.getTransaction('tx-err')).rejects.toThrow(
				InternalServerErrorException,
			);
		});

		it('should throw InternalServerErrorException on network failure', async () => {
			global.fetch = vi
				.fn()
				.mockRejectedValue(new Error('Connection timeout'));

			await expect(service.getTransaction('tx-err')).rejects.toThrow(
				InternalServerErrorException,
			);
		});
	});
});
