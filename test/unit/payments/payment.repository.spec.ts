import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { PaymentRepository } from '../../../src/repositories/payment.repository';
import { Payment } from '../../../src/database/schemas/payment.schema';
import {
	PaymentMethodType,
	PaymentProvider,
	PaymentStatusType,
} from '../../../src/enums';

describe('PaymentRepository', () => {
	let repository: PaymentRepository;

	const mockPaymentId = new Types.ObjectId().toString();
	const mockOrderId = new Types.ObjectId().toString();
	const mockUserId = new Types.ObjectId().toString();

	const mockPaymentDoc = {
		_id: mockPaymentId,
		orderId: mockOrderId,
		userId: mockUserId,
		provider: PaymentProvider.WOMPI,
		method: PaymentMethodType.WOMPI,
		amount: 150000,
		currency: 'COP',
		status: PaymentStatusType.PENDING,
		transactionId: 'tx-12345',
		reference: 'ARM-order-12345',
		providerResponse: { foo: 'bar' },
		paidAt: new Date('2026-11-30T10:00:00.000Z'),
		createdAt: new Date('2026-11-30T09:00:00.000Z'),
		updatedAt: new Date('2026-11-30T09:00:00.000Z'),
	};

	let mockExec: ReturnType<typeof vi.fn>;
	let mockLean: ReturnType<typeof vi.fn>;
	let mockSort: ReturnType<typeof vi.fn>;

	class MockPaymentModel {
		static find = vi.fn();
		static findOne = vi.fn();
		static findById = vi.fn();
		static findByIdAndUpdate = vi.fn();
		static findOneAndUpdate = vi.fn();

		constructor(public data: any) {}

		save = vi.fn().mockImplementation(() => {
			return Promise.resolve({
				...mockPaymentDoc,
				...this.data,
			});
		});
	}

	beforeEach(async () => {
		vi.clearAllMocks();

		mockExec = vi.fn();
		mockLean = vi.fn().mockReturnValue({ exec: mockExec });
		mockSort = vi.fn().mockReturnValue({ lean: mockLean });

		MockPaymentModel.find.mockReturnValue({ sort: mockSort });
		MockPaymentModel.findOne.mockReturnValue({ lean: mockLean });
		MockPaymentModel.findById.mockReturnValue({ lean: mockLean });
		MockPaymentModel.findByIdAndUpdate.mockReturnValue({ lean: mockLean });
		MockPaymentModel.findOneAndUpdate.mockReturnValue({ lean: mockLean });

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				PaymentRepository,
				{
					provide: getModelToken(Payment.name),
					useValue: MockPaymentModel,
				},
			],
		}).compile();

		repository = module.get<PaymentRepository>(PaymentRepository);
	});

	describe('create', () => {
		it('should create and return a payment model', async () => {
			const result = await repository.create({
				orderId: mockOrderId,
				userId: mockUserId,
				provider: PaymentProvider.WOMPI,
				method: PaymentMethodType.WOMPI,
				amount: 150000,
				currency: 'COP',
				reference: 'ARM-order-12345',
			});

			expect(result.id).toBe(mockPaymentId);
			expect(result.amount).toBe(150000);
			expect(result.provider).toBe(PaymentProvider.WOMPI);
		});
	});

	describe('findById', () => {
		it('should return null if ID is invalid ObjectId', async () => {
			const result = await repository.findById('invalid-id');
			expect(result).toBeNull();
		});

		it('should return payment model if found', async () => {
			mockExec.mockResolvedValue(mockPaymentDoc);
			const result = await repository.findById(mockPaymentId);

			expect(result).not.toBeNull();
			expect(result?.id).toBe(mockPaymentId);
		});

		it('should return null if not found', async () => {
			mockExec.mockResolvedValue(null);
			const result = await repository.findById(mockPaymentId);

			expect(result).toBeNull();
		});
	});

	describe('findByReference', () => {
		it('should find payment by reference', async () => {
			mockExec.mockResolvedValue(mockPaymentDoc);
			const result = await repository.findByReference('ARM-order-12345');

			expect(MockPaymentModel.findOne).toHaveBeenCalledWith({
				reference: 'ARM-order-12345',
			});
			expect(result?.reference).toBe('ARM-order-12345');
		});

		it('should return null if reference not found', async () => {
			mockExec.mockResolvedValue(null);
			const result = await repository.findByReference('non-existent');

			expect(result).toBeNull();
		});
	});

	describe('findByOrderId', () => {
		it('should return empty array if orderId is invalid ObjectId', async () => {
			const result = await repository.findByOrderId('invalid-id');
			expect(result).toEqual([]);
		});

		it('should return payments sorted by creation date', async () => {
			mockExec.mockResolvedValue([mockPaymentDoc]);
			const result = await repository.findByOrderId(mockOrderId);

			expect(result).toHaveLength(1);
			expect(result[0].orderId).toBe(mockOrderId);
		});
	});

	describe('findByTransactionId', () => {
		it('should find payment by external transaction ID', async () => {
			mockExec.mockResolvedValue(mockPaymentDoc);
			const result = await repository.findByTransactionId('tx-12345');

			expect(MockPaymentModel.findOne).toHaveBeenCalledWith({
				transactionId: 'tx-12345',
			});
			expect(result?.transactionId).toBe('tx-12345');
		});
	});

	describe('update', () => {
		it('should return null if ID is invalid ObjectId', async () => {
			const result = await repository.update('invalid-id', {
				status: PaymentStatusType.COMPLETED,
			});
			expect(result).toBeNull();
		});

		it('should update and return payment model', async () => {
			mockExec.mockResolvedValue({
				...mockPaymentDoc,
				status: PaymentStatusType.COMPLETED,
			});

			const result = await repository.update(mockPaymentId, {
				status: PaymentStatusType.COMPLETED,
			});

			expect(result?.status).toBe(PaymentStatusType.COMPLETED);
		});

		it('should return null if document not found', async () => {
			mockExec.mockResolvedValue(null);
			const result = await repository.update(mockPaymentId, {
				status: PaymentStatusType.COMPLETED,
			});

			expect(result).toBeNull();
		});
	});

	describe('updateByReference', () => {
		it('should update by reference and return payment model', async () => {
			mockExec.mockResolvedValue({
				...mockPaymentDoc,
				status: PaymentStatusType.COMPLETED,
			});

			const result = await repository.updateByReference(
				'ARM-order-12345',
				{
					status: PaymentStatusType.COMPLETED,
				},
			);

			expect(MockPaymentModel.findOneAndUpdate).toHaveBeenCalledWith(
				{ reference: 'ARM-order-12345' },
				{ $set: { status: PaymentStatusType.COMPLETED } },
				{ returnDocument: 'after' },
			);
			expect(result?.status).toBe(PaymentStatusType.COMPLETED);
		});

		it('should return null if reference not found', async () => {
			mockExec.mockResolvedValue(null);
			const result = await repository.updateByReference('bad-ref', {
				status: PaymentStatusType.FAILED,
			});

			expect(result).toBeNull();
		});
	});
});
