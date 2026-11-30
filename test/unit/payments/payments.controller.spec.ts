import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PaymentsController } from '../../../src/controllers/payments.controller';
import { PaymentsService } from '../../../src/services/payments.service';
import {
	PaymentMethodType,
	PaymentProvider,
	PaymentStatusType,
	UserRole,
} from '../../../src/enums';
import {
	PaymentResponseDto,
	WompiWebhookPayloadDto,
} from '../../../src/dto/payments';

describe('PaymentsController', () => {
	let controller: PaymentsController;
	let mockPaymentsService: {
		initiatePayment: ReturnType<typeof vi.fn>;
		getPaymentById: ReturnType<typeof vi.fn>;
		getPaymentsByOrderId: ReturnType<typeof vi.fn>;
		processWompiWebhook: ReturnType<typeof vi.fn>;
	};

	const mockPaymentResponse: PaymentResponseDto = {
		id: 'payment-123',
		orderId: 'order-123',
		userId: 'user-123',
		provider: PaymentProvider.WOMPI,
		method: PaymentMethodType.WOMPI,
		amount: 120000,
		currency: 'COP',
		status: PaymentStatusType.PENDING,
		reference: 'ARM-order-123',
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(() => {
		mockPaymentsService = {
			initiatePayment: vi.fn().mockResolvedValue(mockPaymentResponse),
			getPaymentById: vi.fn().mockResolvedValue(mockPaymentResponse),
			getPaymentsByOrderId: vi
				.fn()
				.mockResolvedValue([mockPaymentResponse]),
			processWompiWebhook: vi
				.fn()
				.mockResolvedValue({ success: true, message: 'Processed' }),
		};

		controller = new PaymentsController(
			mockPaymentsService as unknown as PaymentsService,
		);
	});

	describe('initiatePayment', () => {
		it('should call paymentsService.initiatePayment and return result', async () => {
			const dto = {
				orderId: 'order-123',
				redirectUrl: 'http://localhost:3000/orders',
			};

			const result = await controller.initiatePayment('user-123', dto);

			expect(mockPaymentsService.initiatePayment).toHaveBeenCalledWith(
				'user-123',
				dto,
			);
			expect(result).toBe(mockPaymentResponse);
		});
	});

	describe('getPaymentsByOrderId', () => {
		it('should call paymentsService.getPaymentsByOrderId and return result', async () => {
			const result = await controller.getPaymentsByOrderId(
				'order-123',
				'user-123',
				UserRole.CLIENT,
			);

			expect(
				mockPaymentsService.getPaymentsByOrderId,
			).toHaveBeenCalledWith('order-123', 'user-123', UserRole.CLIENT);
			expect(result).toEqual([mockPaymentResponse]);
		});
	});

	describe('getPaymentById', () => {
		it('should call paymentsService.getPaymentById and return result', async () => {
			const result = await controller.getPaymentById(
				'payment-123',
				'user-123',
				UserRole.CLIENT,
			);

			expect(mockPaymentsService.getPaymentById).toHaveBeenCalledWith(
				'payment-123',
				'user-123',
				UserRole.CLIENT,
			);
			expect(result).toBe(mockPaymentResponse);
		});
	});

	describe('processWompiWebhook', () => {
		it('should call paymentsService.processWompiWebhook and return result', async () => {
			const payload: WompiWebhookPayloadDto = {
				event: 'transaction.updated',
				data: {
					transaction: {
						id: 'tx-123',
						amount_in_cents: 10000000,
						reference: 'ARM-order-123',
						currency: 'COP',
						status: 'APPROVED',
					},
				},
				sent_at: '2026-11-30T14:00:00.000Z',
				timestamp: 1732993200,
				signature: {
					properties: ['transaction.id'],
					checksum: 'abc',
				},
			};

			const result = await controller.processWompiWebhook(payload);

			expect(
				mockPaymentsService.processWompiWebhook,
			).toHaveBeenCalledWith(payload);
			expect(result).toEqual({ success: true, message: 'Processed' });
		});
	});
});
