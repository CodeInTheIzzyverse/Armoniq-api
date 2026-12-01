import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

export class MongoMemoryTestHelper {
	private static mongod: MongoMemoryServer | null = null;

	/**
	 * Start in-memory MongoDB instance and connect Mongoose.
	 */
	static async start(): Promise<string> {
		if (!this.mongod) {
			try {
				this.mongod = await MongoMemoryServer.create();
			} catch {
				// Retry if a lockfile collision occurred across concurrent runs
				await new Promise((resolve) => setTimeout(resolve, 2000));
				this.mongod = await MongoMemoryServer.create();
			}
		}

		const uri = this.mongod.getUri();

		if (mongoose.connection.readyState === 0) {
			await mongoose.connect(uri);
		}

		return uri;
	}

	/**
	 * Get current active in-memory MongoDB URI.
	 */
	static getUri(): string {
		if (!this.mongod) {
			throw new Error('MongoMemoryServer has not been started yet.');
		}
		return this.mongod.getUri();
	}

	/**
	 * Clear all documents from all collections in the database.
	 */
	static async clearDatabase(): Promise<void> {
		if (mongoose.connection.readyState !== 1) {
			return;
		}

		const collections = mongoose.connection.collections;
		const promises = Object.values(collections).map((collection) =>
			collection.deleteMany({}),
		);
		await Promise.all(promises);
	}

	/**
	 * Disconnect Mongoose and stop in-memory MongoDB instance.
	 */
	static async stop(): Promise<void> {
		if (mongoose.connection.readyState !== 0) {
			await mongoose.disconnect();
		}

		if (this.mongod) {
			await this.mongod.stop();
			this.mongod = null;
		}
	}
}
