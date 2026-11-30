import { describe, it, expect, vi, beforeEach } from 'vitest';
import { WompiStrategy } from '../../../src/services/payments/strategies/wompi.strategy';
import { PaymentRepository } from '../../../src/repositories/payment.repository';
import { WompiService } from '../../../src/integrations/wompi/wompi.service';
import {
	OrderStatus,
	PaymentMethod,
	PaymentMethodType,
	PaymentProvider,
	PaymentStatus,
	PaymentStatusType,
} from '../../../src/enums';
import { OrderModel } from '../../../src/models/order.model';

describe('WompiStrategy', () => {
	let strategy: WompiStrategy;
	let mockPaymentRepository: {
		create: ReturnType<typeof vi.fn>;
	};
	let mockWompiService: {
		generateReference: ReturnType<typeof vi.fn>;
		calculateIntegritySignature: ReturnType<typeof vi.fn>;
		buildCheckoutUrl: ReturnType<typeof vi.fn>;
		getPublicKey: ReturnType<typeof vi.fn>;
	};

	const mockOrder: OrderModel = {
		id: 'order-456',
		userId: 'user-456',
		items: [],
		subtotal: 250000,
		shippingCost: 0,
		total: 250000,
		status: OrderStatus.PENDING,
		paymentMethod: PaymentMethod.WOMPI,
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
					id: 'payment-456',
					...data,
					createdAt: new Date(),
					updatedAt: new Date(),
				}),
			),
		};

		mockWompiService = {
			generateReference: vi
				.fn()
				.mockReturnValue('ARM-order-456-1732993200-abcdef'),
			calculateIntegritySignature: vi
				.fn()
				.mockReturnValue('mock-signature-hash'),
			buildCheckoutUrl: vi
				.fn()
				.mockReturnValue('https://checkout.wompi.co/p/?mock=1'),
			getPublicKey: vi.fn().mockReturnValue('pub_test_123'),
		};

		strategy = new WompiStrategy(
			mockPaymentRepository as unknown as PaymentRepository,
			mockWompiService as unknown as WompiService,
		);
	});

	it('should have correct provider and method', () => {
		expect(strategy.provider).toBe(PaymentProvider.WOMPI);
		expect(strategy.method).toBe(PaymentMethod.WOMPI);
	});

	it('should initiate Wompi payment, calculate signature, and return checkout info', async () => {
		const result = await strategy.initiate({
			order: mockOrder,
			customerEmail: 'customer@example.com',
			customerName: 'Test Customer',
			redirectUrl: 'http://localhost:3000/orders/123',
		});

		expect(mockWompiService.generateReference).toHaveBeenCalledWith(
			'order-456',
		);
		expect(
			mockWompiService.calculateIntegritySignature,
		).toHaveBeenCalledWith(
			'ARM-order-456-1732993200-abcdef',
			25000000,
			'COP',
		);
		expect(mockWompiService.buildCheckoutUrl).toHaveBeenCalledWith(
			'ARM-order-456-1732993200-abcdef',
			25000000,
			'COP',
			'mock-signature-hash',
			'http://localhost:3000/orders/123',
		);

		expect(mockPaymentRepository.create).toHaveBeenCalledWith(
			expect.objectContaining({
				orderId: 'order-456',
				userId: 'user-456',
				provider: PaymentProvider.WOMPI,
				method: PaymentMethodType.WOMPI,
				amount: 250000,
				currency: 'COP',
				status: PaymentStatusType.PENDING,
				reference: 'ARM-order-456-1732993200-abcdef',
			}),
		);

		expect(result.payment.id).toBe('payment-456');
		expect(result.wompiCheckout).toEqual({
			publicKey: 'pub_test_123',
			reference: 'ARM-order-456-1732993200-abcdef',
			amountInCents: 25000000,
			currency: 'COP',
			integritySignature: 'mock-signature-hash',
			redirectUrl: 'http://localhost:3000/orders/123',
			checkoutUrl: 'https://checkout.wompi.co/p/?mock=1',
		});
		expect(result.instructions).toContain('Wompi payment');
	});
});
