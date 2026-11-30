import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { AddressesService } from '../../../src/services/addresses.service';
import { AddressRepository } from '../../../src/repositories/address.repository';
import { GoogleMapsService } from '../../../src/integrations/google-maps/google-maps.service';
import { AddressModel } from '../../../src/models/address.model';

describe('AddressesService', () => {
	let service: AddressesService;

	const mockAddress: AddressModel = {
		id: 'addr-1',
		userId: 'user-1',
		name: 'Home',
		address: 'Calle 100 #15-20',
		details: 'Apt 501',
		city: 'Bogotá',
		state: 'Cundinamarca',
		country: 'Colombia',
		postalCode: '110221',
		latitude: 4.68541,
		longitude: -74.05372,
		isDefault: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockAddressRepository = {
		create: vi.fn(),
		findAllByUserId: vi.fn(),
		findByIdAndUserId: vi.fn(),
		findById: vi.fn(),
		update: vi.fn(),
		delete: vi.fn(),
		setDefault: vi.fn(),
		unsetDefault: vi.fn(),
		findDefaultByUserId: vi.fn(),
		countByUserId: vi.fn(),
	};

	const mockGoogleMapsService = {
		geocode: vi.fn(),
		validateAddress: vi.fn(),
	};

	beforeEach(async () => {
		vi.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				AddressesService,
				{
					provide: AddressRepository,
					useValue: mockAddressRepository,
				},
				{
					provide: GoogleMapsService,
					useValue: mockGoogleMapsService,
				},
			],
		}).compile();

		service = module.get<AddressesService>(AddressesService);
	});

	it('should be defined', () => {
		expect(service).toBeDefined();
	});

	describe('create', () => {
		it('should create an address and auto-set as default when first address', async () => {
			mockAddressRepository.countByUserId.mockResolvedValue(0);
			mockAddressRepository.create.mockResolvedValue(mockAddress);

			const createDto = {
				name: 'Home',
				address: 'Calle 100 #15-20',
				city: 'Bogotá',
				state: 'Cundinamarca',
				country: 'Colombia',
			};

			const result = await service.create('user-1', createDto);

			expect(result.id).toBe(mockAddress.id);
			expect(mockAddressRepository.unsetDefault).toHaveBeenCalledWith(
				'user-1',
			);
			expect(mockAddressRepository.create).toHaveBeenCalledWith(
				expect.objectContaining({ isDefault: true }),
			);
		});

		it('should geocode coordinates when latitude/longitude not provided and maps available', async () => {
			mockAddressRepository.countByUserId.mockResolvedValue(1);
			mockGoogleMapsService.geocode.mockResolvedValue({
				latitude: 4.68,
				longitude: -74.05,
				formattedAddress: 'Calle 100, Bogotá',
			});
			mockAddressRepository.create.mockResolvedValue({
				...mockAddress,
				latitude: 4.68,
				longitude: -74.05,
				isDefault: false,
			});

			const createDto = {
				name: 'Office',
				address: 'Calle 100 #15-20',
				city: 'Bogotá',
				state: 'Cundinamarca',
				country: 'Colombia',
				isDefault: false,
			};

			const result = await service.create('user-1', createDto);

			expect(mockGoogleMapsService.geocode).toHaveBeenCalled();
			expect(result.latitude).toBe(4.68);
			expect(result.longitude).toBe(-74.05);
		});
	});

	describe('findAll', () => {
		it('should return all addresses for a user', async () => {
			mockAddressRepository.findAllByUserId.mockResolvedValue([
				mockAddress,
			]);

			const results = await service.findAll('user-1');

			expect(results).toHaveLength(1);
			expect(results[0].id).toBe('addr-1');
		});
	});

	describe('findOne', () => {
		it('should return address by id and userId', async () => {
			mockAddressRepository.findByIdAndUserId.mockResolvedValue(
				mockAddress,
			);

			const result = await service.findOne('addr-1', 'user-1');

			expect(result.id).toBe('addr-1');
			expect(result.name).toBe('Home');
		});

		it('should throw NotFoundException if address not found', async () => {
			mockAddressRepository.findByIdAndUserId.mockResolvedValue(null);

			await expect(service.findOne('addr-999', 'user-1')).rejects.toThrow(
				NotFoundException,
			);
		});
	});

	describe('findDefault', () => {
		it('should return default address or null', async () => {
			mockAddressRepository.findDefaultByUserId.mockResolvedValue(
				mockAddress,
			);

			const result = await service.findDefault('user-1');

			expect(result?.isDefault).toBe(true);
		});
	});

	describe('update', () => {
		it('should update address and unset previous default if isDefault is true', async () => {
			mockAddressRepository.findByIdAndUserId.mockResolvedValue(
				mockAddress,
			);
			mockAddressRepository.update.mockResolvedValue({
				...mockAddress,
				name: 'New Home',
				isDefault: true,
			});

			const result = await service.update('addr-1', 'user-1', {
				name: 'New Home',
				isDefault: true,
			});

			expect(mockAddressRepository.unsetDefault).toHaveBeenCalledWith(
				'user-1',
			);
			expect(result.name).toBe('New Home');
		});

		it('should throw NotFoundException if address does not exist during update', async () => {
			mockAddressRepository.findByIdAndUserId.mockResolvedValue(null);

			await expect(
				service.update('addr-999', 'user-1', { name: 'Office' }),
			).rejects.toThrow(NotFoundException);
		});
	});

	describe('remove', () => {
		it('should remove address and promote remaining address to default if deleted was default', async () => {
			mockAddressRepository.findByIdAndUserId.mockResolvedValue(
				mockAddress,
			);
			mockAddressRepository.delete.mockResolvedValue(true);
			const remainingAddr = {
				...mockAddress,
				id: 'addr-2',
				isDefault: false,
			};
			mockAddressRepository.findAllByUserId.mockResolvedValue([
				remainingAddr,
			]);

			const result = await service.remove('addr-1', 'user-1');

			expect(result.message).toBe('Address deleted successfully');
			expect(mockAddressRepository.delete).toHaveBeenCalledWith(
				'addr-1',
				'user-1',
			);
			expect(mockAddressRepository.setDefault).toHaveBeenCalledWith(
				'addr-2',
				'user-1',
			);
		});

		it('should throw NotFoundException if address does not exist during delete', async () => {
			mockAddressRepository.findByIdAndUserId.mockResolvedValue(null);

			await expect(service.remove('addr-999', 'user-1')).rejects.toThrow(
				NotFoundException,
			);
		});
	});

	describe('setDefault', () => {
		it('should set address as default', async () => {
			mockAddressRepository.findByIdAndUserId.mockResolvedValue(
				mockAddress,
			);
			mockAddressRepository.setDefault.mockResolvedValue({
				...mockAddress,
				isDefault: true,
			});

			const result = await service.setDefault('addr-1', 'user-1');

			expect(result.isDefault).toBe(true);
			expect(mockAddressRepository.setDefault).toHaveBeenCalledWith(
				'addr-1',
				'user-1',
			);
		});

		it('should throw NotFoundException if address not found', async () => {
			mockAddressRepository.findByIdAndUserId.mockResolvedValue(null);

			await expect(
				service.setDefault('addr-999', 'user-1'),
			).rejects.toThrow(NotFoundException);
		});
	});

	describe('validateAddress', () => {
		it('should delegate address validation to GoogleMapsService', async () => {
			mockGoogleMapsService.validateAddress.mockResolvedValue({
				isValid: true,
				formattedAddress: 'Calle 100, Bogotá',
			});

			const result = await service.validateAddress({
				address: 'Calle 100',
			});

			expect(result.isValid).toBe(true);
			expect(mockGoogleMapsService.validateAddress).toHaveBeenCalledWith({
				address: 'Calle 100',
			});
		});
	});
});
