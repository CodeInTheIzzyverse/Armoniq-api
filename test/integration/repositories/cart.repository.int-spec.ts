import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryTestHelper } from '../../helpers/mongo-memory.helper';
import { CartRepository } from '../../../src/repositories/cart.repository';
import {
	Cart,
	CartDocument,
	CartSchema,
} from '../../../src/database/schemas/cart.schema';

describe('CartRepository (Integration with Real MongoDB)', () => {
	let repository: CartRepository;
	let cartModel: mongoose.Model<CartDocument>;
	const testUserId = new mongoose.Types.ObjectId().toString();
	const testProductId = new mongoose.Types.ObjectId().toString();
	const testProduct2Id = new mongoose.Types.ObjectId().toString();

	beforeAll(async () => {
		await MongoMemoryTestHelper.start();
		cartModel = (mongoose.models.Cart ||
			mongoose.model<Cart>(
				'Cart',
				CartSchema,
			)) as unknown as mongoose.Model<CartDocument>;
		repository = new CartRepository(cartModel);
	});

	afterAll(async () => {
		await MongoMemoryTestHelper.stop();
	});

	afterEach(async () => {
		await MongoMemoryTestHelper.clearDatabase();
	});

	it('should create an empty cart for user if none exists', async () => {
		const cart = await repository.create(testUserId, []);
		expect(cart.id).toBeDefined();
		expect(cart.items).toEqual([]);
		expect(cart.totalItems).toBe(0);
		expect(cart.subtotal).toBe(0);
	});

	it('should add item and calculate totals correctly', async () => {
		const updated = await repository.updateItems(testUserId, [
			{
				productId: testProductId,
				quantity: 2,
				price: 150.0,
			},
		]);

		expect(updated).not.toBeNull();
		expect(updated?.items.length).toBe(1);
		expect(updated?.items[0].quantity).toBe(2);
		expect(updated?.items[0].price).toBe(150.0);
		expect(updated?.totalItems).toBe(2);
		expect(updated?.subtotal).toBe(300.0);
	});

	it('should update item quantity atomically', async () => {
		await repository.updateItems(testUserId, [
			{
				productId: testProductId,
				quantity: 1,
				price: 100.0,
			},
		]);

		const updated = await repository.updateItems(testUserId, [
			{
				productId: testProductId,
				quantity: 5,
				price: 100.0,
			},
		]);

		expect(updated?.items[0].quantity).toBe(5);
		expect(updated?.subtotal).toBe(500.0);
	});

	it('should remove item and clear cart', async () => {
		await repository.updateItems(testUserId, [
			{
				productId: testProductId,
				quantity: 1,
				price: 50.0,
			},
			{
				productId: testProduct2Id,
				quantity: 1,
				price: 30.0,
			},
		]);

		// Remove first item by updating with only the second item
		const afterRemove = await repository.updateItems(testUserId, [
			{
				productId: testProduct2Id,
				quantity: 1,
				price: 30.0,
			},
		]);
		expect(afterRemove?.items.length).toBe(1);
		expect(afterRemove?.items[0].productId).toBe(testProduct2Id);

		// Clear cart
		const afterClear = await repository.clear(testUserId);
		expect(afterClear?.items).toEqual([]);
		expect(afterClear?.totalItems).toBe(0);
		expect(afterClear?.subtotal).toBe(0);
	});
});
