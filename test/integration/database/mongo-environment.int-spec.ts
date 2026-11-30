import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import mongoose, { Schema } from 'mongoose';
import { MongoMemoryTestHelper } from '../../helpers/mongo-memory.helper';

describe('MongoDB Test Environment (Integration)', () => {
	beforeAll(async () => {
		await MongoMemoryTestHelper.start();
	});

	afterAll(async () => {
		await MongoMemoryTestHelper.stop();
	});

	afterEach(async () => {
		await MongoMemoryTestHelper.clearDatabase();
	});

	it('should connect Mongoose to an isolated in-memory database', () => {
		expect(mongoose.connection.readyState).toBe(1);
		const uri = MongoMemoryTestHelper.getUri();
		expect(uri).toContain('mongodb://');
	});

	it('should persist and retrieve documents in memory', async () => {
		const TestSchema = new Schema({
			name: { type: String, required: true },
			score: { type: Number, default: 0 },
		});
		const TestModel =
			mongoose.models.TestItem || mongoose.model('TestItem', TestSchema);

		const created = await TestModel.create({
			name: 'Instrument',
			score: 99,
		});
		expect(created._id).toBeDefined();

		const found = await TestModel.findById(created._id);
		expect(found).not.toBeNull();
		expect(found?.name).toBe('Instrument');
		expect(found?.score).toBe(99);
	});

	it('should wipe documents during clearDatabase() between tests', async () => {
		const TestModel = mongoose.models.TestItem;
		const count = await TestModel.countDocuments();
		expect(count).toBe(0);
	});
});
