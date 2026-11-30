import {
	MongoDBContainer,
	StartedMongoDBContainer,
} from '@testcontainers/mongodb';
import mongoose from 'mongoose';

export class TestcontainersMongoHelper {
	private static container: StartedMongoDBContainer | null = null;

	/**
	 * Start a real MongoDB instance inside a Docker container via Testcontainers.
	 */
	static async start(image = 'mongo:8.0'): Promise<string> {
		if (!this.container) {
			this.container = await new MongoDBContainer(image).start();
		}

		const uri = this.container.getConnectionString();

		if (mongoose.connection.readyState === 0) {
			await mongoose.connect(uri);
		}

		return uri;
	}

	/**
	 * Get running container MongoDB URI.
	 */
	static getUri(): string {
		if (!this.container) {
			throw new Error('Testcontainers MongoDB container is not running.');
		}
		return this.container.getConnectionString();
	}

	/**
	 * Clear all documents across all collections.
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
	 * Disconnect Mongoose and terminate container.
	 */
	static async stop(): Promise<void> {
		if (mongoose.connection.readyState !== 0) {
			await mongoose.disconnect();
		}

		if (this.container) {
			await this.container.stop();
			this.container = null;
		}
	}
}
