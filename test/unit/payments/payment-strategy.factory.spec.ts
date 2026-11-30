import { describe, it, expect } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { PaymentStrategyFactory } from '../../../src/services/payments/strategies/payment-strategy.factory';
import { CashOnDeliveryStrategy } from '../../../src/services/payments/strategies/cash-on-delivery.strategy';
import { WompiStrategy } from '../../../src/services/payments/strategies/wompi.strategy';
import { PaymentMethod, PaymentProvider } from '../../../src/enums';

describe('PaymentStrategyFactory', () => {
	const mockCodStrategy = {
		provider: PaymentProvider.CASH_ON_DELIVERY,
		method: PaymentMethod.CASH_ON_DELIVERY,
		initiate: () => Promise.resolve({} as never),
	} as unknown as CashOnDeliveryStrategy;

	const mockWompiStrategy = {
		provider: PaymentProvider.WOMPI,
		method: PaymentMethod.WOMPI,
		initiate: () => Promise.resolve({} as never),
	} as unknown as WompiStrategy;

	const factory = new PaymentStrategyFactory(
		mockCodStrategy,
		mockWompiStrategy,
	);

	describe('getStrategy', () => {
		it('should return CashOnDeliveryStrategy for CASH_ON_DELIVERY', () => {
			const strategy = factory.getStrategy(
				PaymentMethod.CASH_ON_DELIVERY,
			);
			expect(strategy).toBe(mockCodStrategy);
		});

		it('should return WompiStrategy for WOMPI', () => {
			const strategy = factory.getStrategy(PaymentMethod.WOMPI);
			expect(strategy).toBe(mockWompiStrategy);
		});

		it('should throw BadRequestException for unsupported payment method', () => {
			expect(() =>
				factory.getStrategy('UNSUPPORTED' as unknown as PaymentMethod),
			).toThrow(BadRequestException);
		});
	});

	describe('getStrategyByProvider', () => {
		it('should return CashOnDeliveryStrategy for CASH_ON_DELIVERY provider', () => {
			const strategy = factory.getStrategyByProvider(
				PaymentProvider.CASH_ON_DELIVERY,
			);
			expect(strategy).toBe(mockCodStrategy);
		});

		it('should return WompiStrategy for WOMPI provider', () => {
			const strategy = factory.getStrategyByProvider(
				PaymentProvider.WOMPI,
			);
			expect(strategy).toBe(mockWompiStrategy);
		});

		it('should throw BadRequestException for unsupported provider', () => {
			expect(() =>
				factory.getStrategyByProvider(
					'UNKNOWN_PROVIDER' as unknown as PaymentProvider,
				),
			).toThrow(BadRequestException);
		});
	});
});
