import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryTestHelper } from '../../helpers/mongo-memory.helper';
import { UserRepository } from '../../../src/repositories/user.repository';
import {
	User,
	UserDocument,
	UserSchema,
} from '../../../src/database/schemas/user.schema';
import { UserRole } from '../../../src/enums/user-role.enum';

describe('UserRepository (Integration with Real MongoDB)', () => {
	let repository: UserRepository;
	let userModel: mongoose.Model<UserDocument>;

	beforeAll(async () => {
		await MongoMemoryTestHelper.start();
		userModel = (mongoose.models.User ||
			mongoose.model<User>(
				'User',
				UserSchema,
			)) as unknown as mongoose.Model<UserDocument>;
		repository = new UserRepository(userModel);
	});

	afterAll(async () => {
		await MongoMemoryTestHelper.stop();
	});

	afterEach(async () => {
		await MongoMemoryTestHelper.clearDatabase();
	});

	it('should persist a user in MongoDB with correct defaults', async () => {
		const created = await repository.create({
			firstName: 'Carlos',
			lastName: 'Pérez',
			email: 'carlos.integration@armoniq.com',
			passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$somehashedpassword',
			role: UserRole.CLIENT,
			isEmailVerified: true,
			isActive: true,
		});

		expect(created.id).toBeDefined();
		expect(created.email).toBe('carlos.integration@armoniq.com');
		expect(created.role).toBe(UserRole.CLIENT);
		expect(created.isActive).toBe(true);
		expect(created.isEmailVerified).toBe(true);

		const rawDoc = await userModel.findById(created.id);
		expect(rawDoc).not.toBeNull();
		expect(rawDoc?.passwordHash).toBe(
			'$argon2id$v=19$m=65536,t=3,p=4$somehashedpassword',
		);
	});

	it('should enforce unique index on email', async () => {
		await userModel.syncIndexes();
		await repository.create({
			firstName: 'First',
			lastName: 'User',
			email: 'duplicate@armoniq.com',
			passwordHash: 'hashedpassword',
			role: UserRole.CLIENT,
			isEmailVerified: true,
			isActive: true,
		});

		await expect(
			repository.create({
				firstName: 'Second',
				lastName: 'User',
				email: 'duplicate@armoniq.com',
				passwordHash: 'hashedpassword2',
				role: UserRole.CLIENT,
				isEmailVerified: true,
				isActive: true,
			}),
		).rejects.toThrow();
	});

	it('should retrieve a user by email', async () => {
		await repository.create({
			firstName: 'Searchable',
			lastName: 'User',
			email: 'find.me@armoniq.com',
			passwordHash: 'hashedpassword',
			role: UserRole.CLIENT,
			isEmailVerified: true,
			isActive: true,
		});

		const found = await repository.findByEmail('find.me@armoniq.com');
		expect(found).not.toBeNull();
		expect(found?.firstName).toBe('Searchable');
	});

	it('should update user fields and return the updated model', async () => {
		const user = await repository.create({
			firstName: 'Original',
			lastName: 'Name',
			email: 'update.me@armoniq.com',
			passwordHash: 'hashedpassword',
			role: UserRole.CLIENT,
			isEmailVerified: false,
			isActive: true,
		});

		const updated = await repository.update(user.id, {
			firstName: 'Updated',
			isEmailVerified: true,
			phone: '+573001234567',
		});

		expect(updated).not.toBeNull();
		expect(updated?.firstName).toBe('Updated');
		expect(updated?.isEmailVerified).toBe(true);
		expect(updated?.phone).toBe('+573001234567');
	});

	it('should soft delete user by setting isActive to false', async () => {
		const user = await repository.create({
			firstName: 'To Delete',
			lastName: 'User',
			email: 'delete.me@armoniq.com',
			passwordHash: 'hashedpassword',
			role: UserRole.CLIENT,
			isEmailVerified: true,
			isActive: true,
		});

		const updated = await repository.update(user.id, { isActive: false });
		expect(updated?.isActive).toBe(false);

		const rawDoc = await userModel.findById(user.id);
		expect(rawDoc?.isActive).toBe(false);
	});
});
