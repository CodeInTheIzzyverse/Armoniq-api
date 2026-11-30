import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CashOnDeliveryStrategy } from '../../../src/services/payments/strategies/cash-on-delivery.strategy';
import { PaymentRepository } from '../../../src/repositories/payment.repository';
import {
	OrderStatus,
	PaymentMethod,
	PaymentMethodType,
	PaymentProvider,
	PaymentStatus,
	PaymentStatusType,
} from '../../../src/enums';
import { OrderModel } from '../../../src/models/order.model';

describe('CashOnDeliveryStrategy', () => {
	let strategy: CashOnDeliveryStrategy;
	let mockPaymentRepository: {
		create: ReturnType<typeof vi.fn>;
	};

	const mockOrder: OrderModel = {
		id: 'order-123',
		userId: 'user-123',
		items: [],
		subtotal: 150000,
		shippingCost: 0,
		total: 150000,
		status: OrderStatus.PENDING,
		paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
		paymentStatus: PaymentStatus.PENDING,
		shippingAddress: {
			name: 'Test Customer',
			address: 'Calle 100 #15-20',
			city: 'Bogota',
			state: 'Cundinamarca',
			country: 'Colombia',
		},
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(() => {
		mockPaymentRepository = {
			create: vi.fn().mockImplementation((data) =>
				Promise.resolve({
					id: 'payment-123',
					...data,
					createdAt: new Date(),
					updatedAt: new Date(),
				}),
			),
		};

		strategy = new CashOnDeliveryStrategy(
			mockPaymentRepository as unknown as PaymentRepository,
		);
	});

	it('should have correct provider and method', () => {
		expect(strategy.provider).toBe(PaymentProvider.CASH_ON_DELIVERY);
		expect(strategy.method).toBe(PaymentMethod.CASH_ON_DELIVERY);
	});

	it('should initiate cash on delivery payment and return instructions', async () => {
		const result = await strategy.initiate({
			order: mockOrder,
			customerEmail: 'customer@example.com',
			customerName: 'Test Customer',
		});

		expect(mockPaymentRepository.create).toHaveBeenCalled();
		const callArgs = mockPaymentRepository.create.mock.calls[0][0] as {
			orderId: string;
			userId: string;
			provider: PaymentProvider;
			method: PaymentMethodType;
			amount: number;
			currency: string;
			status: PaymentStatusType;
			reference: string;
		};
		expect(callArgs.orderId).toBe('order-123');
		expect(callArgs.userId).toBe('user-123');
		expect(callArgs.provider).toBe(PaymentProvider.CASH_ON_DELIVERY);
		expect(callArgs.method).toBe(PaymentMethodType.CASH_ON_DELIVERY);
		expect(callArgs.amount).toBe(150000);
		expect(callArgs.currency).toBe('COP');
		expect(callArgs.status).toBe(PaymentStatusType.PENDING);
		expect(callArgs.reference).toMatch(/^COD-order-123-\d+$/);

		expect(result.payment.id).toBe('payment-123');
		expect(result.instructions).toContain('Cash on delivery');
	});
});
