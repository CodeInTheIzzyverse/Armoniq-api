import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryTestHelper } from '../../helpers/mongo-memory.helper';
import { OrderRepository } from '../../../src/repositories/order.repository';
import {
	Order,
	OrderDocument,
	OrderSchema,
} from '../../../src/database/schemas/order.schema';
import { User, UserSchema } from '../../../src/database/schemas/user.schema';
import { OrderStatus, PaymentMethod, PaymentStatus } from '../../../src/enums';

describe('OrderRepository (Integration with Real MongoDB)', () => {
	let repository: OrderRepository;
	let orderModel: mongoose.Model<OrderDocument>;
	const testUserId = new mongoose.Types.ObjectId().toString();
	const testProductId = new mongoose.Types.ObjectId().toString();

	beforeAll(async () => {
		await MongoMemoryTestHelper.start();
		// Register User schema so populate('userId') succeeds
		if (!mongoose.models.User) {
			mongoose.model<User>('User', UserSchema);
		}
		orderModel = (mongoose.models.Order ||
			mongoose.model<Order>(
				'Order',
				OrderSchema,
			)) as unknown as mongoose.Model<OrderDocument>;
		repository = new OrderRepository(orderModel);
	});

	afterAll(async () => {
		await MongoMemoryTestHelper.stop();
	});

	afterEach(async () => {
		await MongoMemoryTestHelper.clearDatabase();
	});

	it('should persist a new order with items, totals, and initial status', async () => {
		const order = await repository.create({
			userId: testUserId,
			items: [
				{
					productId: testProductId,
					name: 'Shure SM58 Dynamic Microphone',
					price: 99.0,
					quantity: 2,
					subtotal: 198.0,
				},
			],
			shippingAddress: {
				name: 'Casa Principal',
				address: 'Carrera 7 # 72-41',
				city: 'Bogotá',
				state: 'Cundinamarca',
				country: 'Colombia',
				postalCode: '110221',
			},
			subtotal: 198.0,
			shippingCost: 15.0,
			total: 213.0,
			paymentMethod: PaymentMethod.WOMPI,
			paymentStatus: PaymentStatus.PENDING,
			status: OrderStatus.PENDING,
		});

		expect(order.id).toBeDefined();
		expect(order.userId).toBe(testUserId);
		expect(order.total).toBe(213.0);
		expect(order.status).toBe(OrderStatus.PENDING);

		const fetched = await repository.findById(order.id);
		expect(fetched).not.toBeNull();
		expect(fetched?.items[0].name).toBe('Shure SM58 Dynamic Microphone');
	});

	it('should transition status and update fields', async () => {
		const order = await repository.create({
			userId: testUserId,
			items: [
				{
					productId: testProductId,
					name: 'Mapex Drum Kit',
					price: 899.0,
					quantity: 1,
					subtotal: 899.0,
				},
			],
			shippingAddress: {
				name: 'Estudio',
				address: 'Calle 10 # 40-20',
				city: 'Medellín',
				state: 'Antioquia',
				country: 'Colombia',
				postalCode: '050021',
			},
			subtotal: 899.0,
			shippingCost: 0,
			total: 899.0,
			paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
			paymentStatus: PaymentStatus.PENDING,
			status: OrderStatus.PENDING,
		});

		const confirmed = await repository.update(order.id, {
			status: OrderStatus.CONFIRMED,
			notes: 'Payment confirmed',
		});

		expect(confirmed).not.toBeNull();
		expect(confirmed?.status).toBe(OrderStatus.CONFIRMED);
		expect(confirmed?.notes).toBe('Payment confirmed');
	});

	it('should update tracking details and filter customer orders', async () => {
		const order = await repository.create({
			userId: testUserId,
			items: [
				{
					productId: testProductId,
					name: 'Korg Minilogue Synthesizer',
					price: 529.0,
					quantity: 1,
					subtotal: 529.0,
				},
			],
			shippingAddress: {
				name: 'Casa',
				address: 'Av 6N # 26N-45',
				city: 'Cali',
				state: 'Valle del Cauca',
				country: 'Colombia',
				postalCode: '760001',
			},
			subtotal: 529.0,
			shippingCost: 20.0,
			total: 549.0,
			paymentMethod: PaymentMethod.WOMPI,
			paymentStatus: PaymentStatus.COMPLETED,
			status: OrderStatus.PROCESSING,
		});

		const updated = await repository.update(order.id, {
			status: OrderStatus.SHIPPED,
			trackingNumber: 'ENVIA-99887766',
			shippingCarrier: 'Envia Colvanes',
		});

		expect(updated?.trackingNumber).toBe('ENVIA-99887766');
		expect(updated?.shippingCarrier).toBe('Envia Colvanes');
		expect(updated?.status).toBe(OrderStatus.SHIPPED);

		const result = await repository.findAll({ userId: testUserId }, 1, 10);
		expect(result.total).toBeGreaterThanOrEqual(1);
		expect(result.items.some((o) => o.id === order.id)).toBe(true);
	});
});
