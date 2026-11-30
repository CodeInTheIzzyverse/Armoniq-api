import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { AddressRepository } from '../../../src/repositories/address.repository';
import { Address } from '../../../src/database/schemas/address.schema';

describe('AddressRepository', () => {
	let repository: AddressRepository;

	const mockAddressDoc = {
		_id: '507f1f77bcf86cd799439011',
		userId: '507f1f77bcf86cd799439099',
		name: 'Home',
		address: 'Calle 100 #15-20',
		details: 'Apt 501',
		city: 'Bogotá',
		state: 'Cundinamarca',
		country: 'Colombia',
		postalCode: '110221',
		latitude: 4.68541,
		longitude: -74.05372,
		isDefault: false,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	class MockAddressModel {
		static find = vi.fn();
		static findOne = vi.fn();
		static findById = vi.fn();
		static findOneAndUpdate = vi.fn();
		static deleteOne = vi.fn();
		static updateMany = vi.fn();
		static countDocuments = vi.fn();

		constructor(public data: any) {}

		save = vi.fn().mockImplementation(() => {
			return Promise.resolve({
				...mockAddressDoc,
				...this.data,
			});
		});
	}

	beforeEach(async () => {
		vi.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				AddressRepository,
				{
					provide: getModelToken(Address.name),
					useValue: MockAddressModel,
				},
			],
		}).compile();

		repository = module.get<AddressRepository>(AddressRepository);
	});

	it('should be defined', () => {
		expect(repository).toBeDefined();
	});

	describe('create', () => {
		it('should create and return mapped address model', async () => {
			const data = {
				userId: '507f1f77bcf86cd799439099',
				name: 'Home',
				address: 'Calle 100 #15-20',
				city: 'Bogotá',
				state: 'Cundinamarca',
				country: 'Colombia',
				isDefault: true,
			};

			const result = await repository.create(data);

			expect(result).toBeDefined();
			expect(result.id).toBe(mockAddressDoc._id);
			expect(result.name).toBe('Home');
			expect(result.city).toBe('Bogotá');
		});
	});

	describe('findAllByUserId', () => {
		it('should find all addresses for a user ordered by isDefault and createdAt', async () => {
			MockAddressModel.find.mockReturnValue({
				sort: vi.fn().mockReturnValue({
					lean: () => ({
						exec: () => Promise.resolve([mockAddressDoc]),
					}),
				}),
			});

			const result = await repository.findAllByUserId(
				'507f1f77bcf86cd799439099',
			);

			expect(result.length).toBe(1);
			expect(result[0].id).toBe(mockAddressDoc._id);
		});

		it('should return empty array if userId is invalid', async () => {
			const result = await repository.findAllByUserId('invalid-id');
			expect(result).toEqual([]);
		});
	});

	describe('findById', () => {
		it('should find address by id', async () => {
			MockAddressModel.findById.mockReturnValue({
				lean: () => ({
					exec: () => Promise.resolve(mockAddressDoc),
				}),
			});

			const result = await repository.findById(
				'507f1f77bcf86cd799439011',
			);
			expect(result?.id).toBe(mockAddressDoc._id);
		});

		it('should return null if not found or invalid id', async () => {
			const result = await repository.findById('invalid-id');
			expect(result).toBeNull();
		});
	});

	describe('findByIdAndUserId', () => {
		it('should find address by id and userId', async () => {
			MockAddressModel.findOne.mockReturnValue({
				lean: () => ({
					exec: () => Promise.resolve(mockAddressDoc),
				}),
			});

			const result = await repository.findByIdAndUserId(
				'507f1f77bcf86cd799439011',
				'507f1f77bcf86cd799439099',
			);
			expect(result?.name).toBe('Home');
		});
	});

	describe('update', () => {
		it('should update and return updated address', async () => {
			const updatedDoc = { ...mockAddressDoc, name: 'Office' };
			MockAddressModel.findOneAndUpdate.mockReturnValue({
				lean: () => ({
					exec: () => Promise.resolve(updatedDoc),
				}),
			});

			const result = await repository.update(
				'507f1f77bcf86cd799439011',
				'507f1f77bcf86cd799439099',
				{ name: 'Office' },
			);

			expect(result?.name).toBe('Office');
		});
	});

	describe('delete', () => {
		it('should delete address and return true when deletedCount > 0', async () => {
			MockAddressModel.deleteOne.mockReturnValue({
				exec: () => Promise.resolve({ deletedCount: 1 }),
			});

			const result = await repository.delete(
				'507f1f77bcf86cd799439011',
				'507f1f77bcf86cd799439099',
			);
			expect(result).toBe(true);
		});

		it('should return false when deletedCount is 0', async () => {
			MockAddressModel.deleteOne.mockReturnValue({
				exec: () => Promise.resolve({ deletedCount: 0 }),
			});

			const result = await repository.delete(
				'507f1f77bcf86cd799439011',
				'507f1f77bcf86cd799439099',
			);
			expect(result).toBe(false);
		});
	});

	describe('setDefault & unsetDefault', () => {
		it('should unset previous defaults and set new default', async () => {
			MockAddressModel.updateMany.mockReturnValue({
				exec: () => Promise.resolve({ modifiedCount: 1 }),
			});
			MockAddressModel.findOneAndUpdate.mockReturnValue({
				lean: () => ({
					exec: () =>
						Promise.resolve({ ...mockAddressDoc, isDefault: true }),
				}),
			});

			const result = await repository.setDefault(
				'507f1f77bcf86cd799439011',
				'507f1f77bcf86cd799439099',
			);
			expect(result?.isDefault).toBe(true);
			expect(MockAddressModel.updateMany).toHaveBeenCalled();
		});
	});

	describe('findDefaultByUserId', () => {
		it('should return the default address for the user', async () => {
			MockAddressModel.findOne.mockReturnValue({
				lean: () => ({
					exec: () =>
						Promise.resolve({ ...mockAddressDoc, isDefault: true }),
				}),
			});

			const result = await repository.findDefaultByUserId(
				'507f1f77bcf86cd799439099',
			);
			expect(result?.isDefault).toBe(true);
		});
	});

	describe('countByUserId', () => {
		it('should return count of addresses for a user', async () => {
			MockAddressModel.countDocuments.mockReturnValue({
				exec: () => Promise.resolve(3),
			});

			const count = await repository.countByUserId(
				'507f1f77bcf86cd799439099',
			);
			expect(count).toBe(3);
		});
	});
});
