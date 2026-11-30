import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
	BadRequestException,
	ForbiddenException,
	NotFoundException,
} from '@nestjs/common';
import { PaymentsService } from '../../../src/services/payments.service';
import { PaymentRepository } from '../../../src/repositories/payment.repository';
import { OrderRepository } from '../../../src/repositories/order.repository';
import { UserRepository } from '../../../src/repositories/user.repository';
import { WompiService } from '../../../src/integrations/wompi/wompi.service';
import { PaymentStrategyFactory } from '../../../src/services/payments/strategies';
import {
	OrderStatus,
	PaymentMethod,
	PaymentMethodType,
	PaymentProvider,
	PaymentStatus,
	PaymentStatusType,
	UserRole,
} from '../../../src/enums';
import { PaymentModel } from '../../../src/models/payment.model';
import { OrderModel } from '../../../src/models/order.model';
import { UserModel } from '../../../src/models/user.model';
import { WompiWebhookPayloadDto } from '../../../src/dto/payments';

describe('PaymentsService', () => {
	let service: PaymentsService;
	let mockPaymentRepository: {
		findById: ReturnType<typeof vi.fn>;
		findByReference: ReturnType<typeof vi.fn>;
		findByOrderId: ReturnType<typeof vi.fn>;
		update: ReturnType<typeof vi.fn>;
	};
	let mockOrderRepository: {
		findById: ReturnType<typeof vi.fn>;
		update: ReturnType<typeof vi.fn>;
	};
	let mockUserRepository: {
		findById: ReturnType<typeof vi.fn>;
	};
	let mockWompiService: {
		verifyWebhookSignature: ReturnType<typeof vi.fn>;
	};
	let mockStrategy: {
		initiate: ReturnType<typeof vi.fn>;
	};
	let mockStrategyFactory: {
		getStrategy: ReturnType<typeof vi.fn>;
	};

	const mockUserId = 'user-123';
	const mockOrderId = 'order-123';
	const mockPaymentId = 'payment-123';

	const mockOrder: OrderModel = {
		id: mockOrderId,
		userId: mockUserId,
		items: [],
		subtotal: 100000,
		shippingCost: 0,
		total: 100000,
		status: OrderStatus.PENDING,
		paymentMethod: PaymentMethod.WOMPI,
		paymentStatus: PaymentStatus.PENDING,
		shippingAddress: {
			name: 'Test Customer',
			address: 'Calle 100',
			city: 'Bogota',
			state: 'Cundinamarca',
			country: 'Colombia',
		},
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockUser: UserModel = {
		id: mockUserId,
		email: 'test@example.com',
		firstName: 'Carlos',
		lastName: 'Santana',
		role: UserRole.CLIENT,
		passwordHash: 'hashed-pwd',
		isActive: true,
		isEmailVerified: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockPayment: PaymentModel = {
		id: mockPaymentId,
		orderId: mockOrderId,
		userId: mockUserId,
		provider: PaymentProvider.WOMPI,
		method: PaymentMethodType.WOMPI,
		amount: 100000,
		currency: 'COP',
		status: PaymentStatusType.PENDING,
		reference: 'ARM-order-123-1732993200',
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(() => {
		mockPaymentRepository = {
			findById: vi.fn(),
			findByReference: vi.fn(),
			findByOrderId: vi.fn(),
			update: vi.fn(),
		};
		mockOrderRepository = {
			findById: vi.fn(),
			update: vi.fn(),
		};
		mockUserRepository = {
			findById: vi.fn(),
		};
		mockWompiService = {
			verifyWebhookSignature: vi.fn(),
		};
		mockStrategy = {
			initiate: vi.fn().mockResolvedValue({
				payment: mockPayment,
				wompiCheckout: {
					publicKey: 'pub_test_123',
					reference: 'ARM-order-123-1732993200',
					amountInCents: 10000000,
					currency: 'COP',
					integritySignature: 'sig123',
				},
				instructions: 'Wompi payment instructions',
			}),
		};
		mockStrategyFactory = {
			getStrategy: vi.fn().mockReturnValue(mockStrategy),
		};

		service = new PaymentsService(
			mockPaymentRepository as unknown as PaymentRepository,
			mockOrderRepository as unknown as OrderRepository,
			mockUserRepository as unknown as UserRepository,
			mockWompiService as unknown as WompiService,
			mockStrategyFactory as unknown as PaymentStrategyFactory,
		);
	});

	describe('initiatePayment', () => {
		it('should throw NotFoundException if order does not exist', async () => {
			mockOrderRepository.findById.mockResolvedValue(null);

			await expect(
				service.initiatePayment(mockUserId, { orderId: mockOrderId }),
			).rejects.toThrow(NotFoundException);
		});

		it('should throw ForbiddenException if order belongs to another customer', async () => {
			mockOrderRepository.findById.mockResolvedValue({
				...mockOrder,
				userId: 'different-user',
			});

			await expect(
				service.initiatePayment(mockUserId, { orderId: mockOrderId }),
			).rejects.toThrow(ForbiddenException);
		});

		it('should throw BadRequestException if order is CANCELLED', async () => {
			mockOrderRepository.findById.mockResolvedValue({
				...mockOrder,
				status: OrderStatus.CANCELLED,
			});

			await expect(
				service.initiatePayment(mockUserId, { orderId: mockOrderId }),
			).rejects.toThrow(BadRequestException);
		});

		it('should throw BadRequestException if order paymentStatus is COMPLETED', async () => {
			mockOrderRepository.findById.mockResolvedValue({
				...mockOrder,
				paymentStatus: PaymentStatus.COMPLETED,
			});

			await expect(
				service.initiatePayment(mockUserId, { orderId: mockOrderId }),
			).rejects.toThrow(BadRequestException);
		});

		it('should initiate payment successfully with user details', async () => {
			mockOrderRepository.findById.mockResolvedValue(mockOrder);
			mockUserRepository.findById.mockResolvedValue(mockUser);

			const result = await service.initiatePayment(mockUserId, {
				orderId: mockOrderId,
				redirectUrl: 'http://localhost:3000/done',
			});

			expect(mockStrategyFactory.getStrategy).toHaveBeenCalledWith(
				PaymentMethod.WOMPI,
			);
			expect(mockStrategy.initiate).toHaveBeenCalledWith({
				order: mockOrder,
				customerEmail: 'test@example.com',
				customerName: 'Carlos Santana',
				redirectUrl: 'http://localhost:3000/done',
			});
			expect(result.id).toBe(mockPaymentId);
			expect(result.wompiCheckout?.publicKey).toBe('pub_test_123');
		});

		it('should fallback to defaults when user is not found in database', async () => {
			mockOrderRepository.findById.mockResolvedValue(mockOrder);
			mockUserRepository.findById.mockResolvedValue(null);

			await service.initiatePayment(mockUserId, {
				orderId: mockOrderId,
			});

			expect(mockStrategy.initiate).toHaveBeenCalledWith(
				expect.objectContaining({
					customerEmail: 'customer@armoniq.com',
					customerName: 'Valued Customer',
				}),
			);
		});
	});

	describe('getPaymentById', () => {
		it('should throw NotFoundException if payment not found', async () => {
			mockPaymentRepository.findById.mockResolvedValue(null);

			await expect(
				service.getPaymentById(mockPaymentId, mockUserId),
			).rejects.toThrow(NotFoundException);
		});

		it('should throw ForbiddenException if payment belongs to another user and caller is not ADMIN', async () => {
			mockPaymentRepository.findById.mockResolvedValue({
				...mockPayment,
				userId: 'other-user',
			});

			await expect(
				service.getPaymentById(
					mockPaymentId,
					mockUserId,
					UserRole.CLIENT,
				),
			).rejects.toThrow(ForbiddenException);
		});

		it('should return payment if caller is owner', async () => {
			mockPaymentRepository.findById.mockResolvedValue(mockPayment);

			const result = await service.getPaymentById(
				mockPaymentId,
				mockUserId,
				UserRole.CLIENT,
			);
			expect(result.id).toBe(mockPaymentId);
		});

		it('should return payment if caller is ADMIN even if not owner', async () => {
			mockPaymentRepository.findById.mockResolvedValue({
				...mockPayment,
				userId: 'other-user',
			});

			const result = await service.getPaymentById(
				mockPaymentId,
				'admin-user',
				UserRole.ADMIN,
			);
			expect(result.id).toBe(mockPaymentId);
		});
	});

	describe('getPaymentsByOrderId', () => {
		it('should throw NotFoundException if order not found', async () => {
			mockOrderRepository.findById.mockResolvedValue(null);

			await expect(
				service.getPaymentsByOrderId(mockOrderId, mockUserId),
			).rejects.toThrow(NotFoundException);
		});

		it('should throw ForbiddenException if order belongs to another user and caller is not ADMIN', async () => {
			mockOrderRepository.findById.mockResolvedValue({
				...mockOrder,
				userId: 'different-user',
			});

			await expect(
				service.getPaymentsByOrderId(
					mockOrderId,
					mockUserId,
					UserRole.CLIENT,
				),
			).rejects.toThrow(ForbiddenException);
		});

		it('should return payments if caller is owner', async () => {
			mockOrderRepository.findById.mockResolvedValue(mockOrder);
			mockPaymentRepository.findByOrderId.mockResolvedValue([
				mockPayment,
			]);

			const result = await service.getPaymentsByOrderId(
				mockOrderId,
				mockUserId,
			);
			expect(result).toHaveLength(1);
			expect(result[0].id).toBe(mockPaymentId);
		});
	});

	describe('processWompiWebhook', () => {
		const validPayload: WompiWebhookPayloadDto = {
			event: 'transaction.updated',
			data: {
				transaction: {
					id: 'tx-wompi-999',
					amount_in_cents: 10000000,
					reference: 'ARM-order-123-1732993200',
					currency: 'COP',
					status: 'APPROVED',
				},
			},
			sent_at: '2026-11-30T14:00:00.000Z',
			timestamp: 1732993200,
			signature: {
				properties: ['transaction.id'],
				checksum: 'checksum123',
			},
		};

		it('should throw BadRequestException if signature is invalid', async () => {
			mockWompiService.verifyWebhookSignature.mockReturnValue(false);

			await expect(
				service.processWompiWebhook(validPayload),
			).rejects.toThrow(BadRequestException);
		});

		it('should ignore non-transaction events gracefully', async () => {
			mockWompiService.verifyWebhookSignature.mockReturnValue(true);

			const result = await service.processWompiWebhook({
				...validPayload,
				event: 'merchant.updated',
			});

			expect(result.success).toBe(true);
			expect(result.message).toContain('ignored');
		});

		it('should handle payload with missing transaction gracefully', async () => {
			mockWompiService.verifyWebhookSignature.mockReturnValue(true);

			const result = await service.processWompiWebhook({
				...validPayload,
				data: {} as unknown as WompiWebhookPayloadDto['data'],
			});

			expect(result.success).toBe(true);
			expect(result.message).toBe('Missing transaction data');
		});

		it('should return acknowledged if reference is not found in database', async () => {
			mockWompiService.verifyWebhookSignature.mockReturnValue(true);
			mockPaymentRepository.findByReference.mockResolvedValue(null);

			const result = await service.processWompiWebhook(validPayload);
			expect(result.success).toBe(true);
			expect(result.message).toContain('not found');
		});

		it('should return early if payment is already COMPLETED (idempotency)', async () => {
			mockWompiService.verifyWebhookSignature.mockReturnValue(true);
			mockPaymentRepository.findByReference.mockResolvedValue({
				...mockPayment,
				status: PaymentStatusType.COMPLETED,
			});

			const result = await service.processWompiWebhook(validPayload);
			expect(result.success).toBe(true);
			expect(result.message).toContain('already processed');
			expect(mockPaymentRepository.update).not.toHaveBeenCalled();
		});

		it('should handle APPROVED status: update payment COMPLETED and order CONFIRMED/COMPLETED', async () => {
			mockWompiService.verifyWebhookSignature.mockReturnValue(true);
			mockPaymentRepository.findByReference.mockResolvedValue(
				mockPayment,
			);

			const result = await service.processWompiWebhook(validPayload);

			expect(mockPaymentRepository.update).toHaveBeenCalled();
			const updateArgs = mockPaymentRepository.update.mock.calls[0] as [
				string,
				Partial<PaymentModel>,
			];
			expect(updateArgs[0]).toBe(mockPaymentId);
			expect(updateArgs[1].status).toBe(PaymentStatusType.COMPLETED);
			expect(updateArgs[1].transactionId).toBe('tx-wompi-999');
			expect(updateArgs[1].paidAt).toBeInstanceOf(Date);

			expect(mockOrderRepository.update).toHaveBeenCalledWith(
				mockOrderId,
				{
					paymentStatus: PaymentStatus.COMPLETED,
					status: OrderStatus.CONFIRMED,
				},
			);

			expect(result.success).toBe(true);
		});

		it('should handle DECLINED status: update payment FAILED and order paymentStatus FAILED', async () => {
			mockWompiService.verifyWebhookSignature.mockReturnValue(true);
			mockPaymentRepository.findByReference.mockResolvedValue(
				mockPayment,
			);

			const declinedPayload: WompiWebhookPayloadDto = {
				...validPayload,
				data: {
					transaction: {
						...validPayload.data.transaction,
						status: 'DECLINED',
					},
				},
			};

			await service.processWompiWebhook(declinedPayload);

			expect(mockPaymentRepository.update).toHaveBeenCalled();
			const updateArgs = mockPaymentRepository.update.mock.calls[0] as [
				string,
				Partial<PaymentModel>,
			];
			expect(updateArgs[0]).toBe(mockPaymentId);
			expect(updateArgs[1].status).toBe(PaymentStatusType.FAILED);
			expect(mockOrderRepository.update).toHaveBeenCalledWith(
				mockOrderId,
				{
					paymentStatus: PaymentStatus.FAILED,
				},
			);
		});

		it('should handle VOIDED status: update payment REFUNDED and order paymentStatus REFUNDED', async () => {
			mockWompiService.verifyWebhookSignature.mockReturnValue(true);
			mockPaymentRepository.findByReference.mockResolvedValue(
				mockPayment,
			);

			const voidedPayload: WompiWebhookPayloadDto = {
				...validPayload,
				data: {
					transaction: {
						...validPayload.data.transaction,
						status: 'VOIDED',
					},
				},
			};

			await service.processWompiWebhook(voidedPayload);

			expect(mockPaymentRepository.update).toHaveBeenCalled();
			const updateArgs = mockPaymentRepository.update.mock.calls[0] as [
				string,
				Partial<PaymentModel>,
			];
			expect(updateArgs[0]).toBe(mockPaymentId);
			expect(updateArgs[1].status).toBe(PaymentStatusType.REFUNDED);
			expect(mockOrderRepository.update).toHaveBeenCalledWith(
				mockOrderId,
				{
					paymentStatus: PaymentStatus.REFUNDED,
				},
			);
		});

		it('should handle ERROR status: update payment FAILED and order paymentStatus FAILED', async () => {
			mockWompiService.verifyWebhookSignature.mockReturnValue(true);
			mockPaymentRepository.findByReference.mockResolvedValue(
				mockPayment,
			);

			const errorPayload: WompiWebhookPayloadDto = {
				...validPayload,
				data: {
					transaction: {
						...validPayload.data.transaction,
						status: 'ERROR',
					},
				},
			};

			await service.processWompiWebhook(errorPayload);

			expect(mockPaymentRepository.update).toHaveBeenCalled();
			const updateArgs = mockPaymentRepository.update.mock.calls[0] as [
				string,
				Partial<PaymentModel>,
			];
			expect(updateArgs[0]).toBe(mockPaymentId);
			expect(updateArgs[1].status).toBe(PaymentStatusType.FAILED);
		});

		it('should handle PENDING status: leave payment PENDING', async () => {
			mockWompiService.verifyWebhookSignature.mockReturnValue(true);
			mockPaymentRepository.findByReference.mockResolvedValue(
				mockPayment,
			);

			const pendingPayload: WompiWebhookPayloadDto = {
				...validPayload,
				data: {
					transaction: {
						...validPayload.data.transaction,
						status: 'PENDING',
					},
				},
			};

			await service.processWompiWebhook(pendingPayload);

			expect(mockPaymentRepository.update).toHaveBeenCalled();
			const updateArgs = mockPaymentRepository.update.mock.calls[0] as [
				string,
				Partial<PaymentModel>,
			];
			expect(updateArgs[0]).toBe(mockPaymentId);
			expect(updateArgs[1].status).toBe(PaymentStatusType.PENDING);
		});

		it('should handle unknown status gracefully without throwing', async () => {
			mockWompiService.verifyWebhookSignature.mockReturnValue(true);
			mockPaymentRepository.findByReference.mockResolvedValue(
				mockPayment,
			);

			const unknownPayload: WompiWebhookPayloadDto = {
				...validPayload,
				data: {
					transaction: {
						...validPayload.data.transaction,
						status: 'SOME_WEIRD_STATUS',
					},
				},
			};

			const result = await service.processWompiWebhook(unknownPayload);
			expect(result.success).toBe(true);
		});
	});
});
