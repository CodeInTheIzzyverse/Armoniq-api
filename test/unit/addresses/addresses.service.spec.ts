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
		reverseGeocode: vi.fn(),
		autocomplete: vi.fn(),
		getPlaceDetails: vi.fn(),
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
		it('should create an address with automatic geocoding if coordinates missing', async () => {
			mockAddressRepository.countByUserId.mockResolvedValue(0);
			mockGoogleMapsService.geocode.mockResolvedValue({
				latitude: 4.68541,
				longitude: -74.05372,
				formattedAddress: 'Calle 100 #15-20, Bogotá',
			});
			mockAddressRepository.create.mockResolvedValue(mockAddress);

			const result = await service.create('user-1', {
				name: 'Home',
				address: 'Calle 100 #15-20',
				city: 'Bogotá',
				state: 'Cundinamarca',
				country: 'Colombia',
			});

			expect(result.id).toBe('addr-1');
			expect(mockAddressRepository.unsetDefault).toHaveBeenCalledWith(
				'user-1',
			);
			expect(mockGoogleMapsService.geocode).toHaveBeenCalled();
			expect(mockAddressRepository.create).toHaveBeenCalledWith(
				expect.objectContaining({
					latitude: 4.68541,
					longitude: -74.05372,
					isDefault: true,
				}),
			);
		});

		it('should normalize address fields when normalize is true', async () => {
			mockAddressRepository.countByUserId.mockResolvedValue(1);
			mockGoogleMapsService.geocode.mockResolvedValue({
				latitude: 4.68541,
				longitude: -74.05372,
				formattedAddress: 'Calle 100 #15-20, Bogotá, Colombia',
				components: {
					street: 'Calle 100 # 15-20',
					city: 'Bogotá',
					state: 'Bogotá D.C.',
					country: 'Colombia',
					postalCode: '110221',
				},
			});
			mockAddressRepository.create.mockResolvedValue(mockAddress);

			await service.create('user-1', {
				name: 'Studio',
				address: 'cl 100 15 20',
				city: 'bogota',
				state: 'cund',
				country: 'col',
				normalize: true,
			});

			expect(mockAddressRepository.create).toHaveBeenCalledWith(
				expect.objectContaining({
					address: 'Calle 100 # 15-20',
					city: 'Bogotá',
					state: 'Bogotá D.C.',
					postalCode: '110221',
					latitude: 4.68541,
					longitude: -74.05372,
				}),
			);
		});

		it('should use provided coordinates when geocoding is not needed and normalize is false', async () => {
			mockAddressRepository.countByUserId.mockResolvedValue(2);
			mockAddressRepository.create.mockResolvedValue(mockAddress);

			await service.create('user-1', {
				name: 'Office',
				address: 'Cra 7 # 71-21',
				city: 'Bogotá',
				state: 'Cundinamarca',
				country: 'Colombia',
				latitude: 4.65,
				longitude: -74.05,
				isDefault: false,
			});

			expect(mockGoogleMapsService.geocode).not.toHaveBeenCalled();
			expect(mockAddressRepository.create).toHaveBeenCalledWith(
				expect.objectContaining({
					latitude: 4.65,
					longitude: -74.05,
					isDefault: false,
				}),
			);
		});
	});

	describe('findAll', () => {
		it('should return all addresses for user', async () => {
			mockAddressRepository.findAllByUserId.mockResolvedValue([
				mockAddress,
			]);

			const result = await service.findAll('user-1');

			expect(result).toHaveLength(1);
			expect(result[0].id).toBe('addr-1');
		});
	});

	describe('findOne', () => {
		it('should return address if found', async () => {
			mockAddressRepository.findByIdAndUserId.mockResolvedValue(
				mockAddress,
			);

			const result = await service.findOne('addr-1', 'user-1');

			expect(result.id).toBe('addr-1');
		});

		it('should throw NotFoundException if address not found', async () => {
			mockAddressRepository.findByIdAndUserId.mockResolvedValue(null);

			await expect(service.findOne('addr-999', 'user-1')).rejects.toThrow(
				NotFoundException,
			);
		});
	});

	describe('findDefault', () => {
		it('should return default address if exists', async () => {
			mockAddressRepository.findDefaultByUserId.mockResolvedValue(
				mockAddress,
			);

			const result = await service.findDefault('user-1');

			expect(result?.isDefault).toBe(true);
		});

		it('should return null if no default address', async () => {
			mockAddressRepository.findDefaultByUserId.mockResolvedValue(null);

			const result = await service.findDefault('user-1');

			expect(result).toBeNull();
		});
	});

	describe('update', () => {
		it('should update address and re-geocode when address changes', async () => {
			mockAddressRepository.findByIdAndUserId.mockResolvedValue(
				mockAddress,
			);
			mockGoogleMapsService.geocode.mockResolvedValue({
				latitude: 6.2088,
				longitude: -75.5678,
			});
			mockAddressRepository.update.mockResolvedValue({
				...mockAddress,
				city: 'Medellín',
				latitude: 6.2088,
				longitude: -75.5678,
			});

			const result = await service.update('addr-1', 'user-1', {
				city: 'Medellín',
			});

			expect(result.city).toBe('Medellín');
			expect(mockGoogleMapsService.geocode).toHaveBeenCalled();
		});

		it('should update and normalize address fields when normalize is true', async () => {
			mockAddressRepository.findByIdAndUserId.mockResolvedValue(
				mockAddress,
			);
			mockGoogleMapsService.geocode.mockResolvedValue({
				latitude: 4.6723,
				longitude: -74.0561,
				components: {
					street: 'Carrera 15 # 85-30',
					city: 'Bogotá',
					state: 'Cundinamarca',
					country: 'Colombia',
					postalCode: '110221',
				},
			});
			mockAddressRepository.update.mockResolvedValue({
				...mockAddress,
				address: 'Carrera 15 # 85-30',
			});

			await service.update('addr-1', 'user-1', {
				normalize: true,
			});

			expect(mockAddressRepository.update).toHaveBeenCalledWith(
				'addr-1',
				'user-1',
				expect.objectContaining({
					address: 'Carrera 15 # 85-30',
					latitude: 4.6723,
					longitude: -74.0561,
				}),
			);
		});

		it('should throw NotFoundException if address does not exist during update', async () => {
			mockAddressRepository.findByIdAndUserId.mockResolvedValue(null);

			await expect(
				service.update('addr-999', 'user-1', { name: 'New' }),
			).rejects.toThrow(NotFoundException);
		});
	});

	describe('remove', () => {
		it('should delete address and reassign default if deleted address was default', async () => {
			mockAddressRepository.findByIdAndUserId.mockResolvedValue({
				...mockAddress,
				isDefault: true,
			});
			mockAddressRepository.delete.mockResolvedValue(true);
			mockAddressRepository.findAllByUserId.mockResolvedValue([
				{ ...mockAddress, id: 'addr-2', isDefault: false },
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

	describe('geocode', () => {
		it('should delegate geocoding to GoogleMapsService', async () => {
			mockGoogleMapsService.geocode.mockResolvedValue({
				latitude: 4.6723,
				longitude: -74.0561,
				formattedAddress: 'Cra 15 # 85-30, Bogotá',
			});

			const result = await service.geocode({
				address: 'Cra 15 # 85-30, Bogotá',
				region: 'co',
			});

			expect(result?.latitude).toBe(4.6723);
			expect(mockGoogleMapsService.geocode).toHaveBeenCalledWith(
				'Cra 15 # 85-30, Bogotá',
				'co',
			);
		});
	});

	describe('reverseGeocode', () => {
		it('should delegate reverse geocoding to GoogleMapsService', async () => {
			mockGoogleMapsService.reverseGeocode.mockResolvedValue({
				latitude: 4.6723,
				longitude: -74.0561,
				formattedAddress: 'Cra 15 # 85-30, Bogotá',
			});

			const result = await service.reverseGeocode({
				latitude: 4.6723,
				longitude: -74.0561,
			});

			expect(result?.formattedAddress).toBe('Cra 15 # 85-30, Bogotá');
			expect(mockGoogleMapsService.reverseGeocode).toHaveBeenCalledWith(
				4.6723,
				-74.0561,
			);
		});
	});

	describe('autocomplete', () => {
		it('should delegate autocomplete to GoogleMapsService', async () => {
			mockGoogleMapsService.autocomplete.mockResolvedValue([
				{
					placeId: 'p-1',
					description: 'Cra 15, Bogotá',
					mainText: 'Cra 15',
				},
			]);

			const result = await service.autocomplete({
				input: 'Cra 15',
				sessionToken: 'sess-1',
				country: 'co',
			});

			expect(result).toHaveLength(1);
			expect(mockGoogleMapsService.autocomplete).toHaveBeenCalledWith(
				'Cra 15',
				{ sessionToken: 'sess-1', country: 'co' },
			);
		});
	});

	describe('getPlaceDetails', () => {
		it('should return place details when place exists', async () => {
			mockGoogleMapsService.getPlaceDetails.mockResolvedValue({
				placeId: 'p-1',
				formattedAddress: 'Cra 15 # 85-30, Bogotá',
				latitude: 4.6723,
				longitude: -74.0561,
			});

			const result = await service.getPlaceDetails('p-1', 'sess-1');

			expect(result?.placeId).toBe('p-1');
			expect(mockGoogleMapsService.getPlaceDetails).toHaveBeenCalledWith(
				'p-1',
				'sess-1',
			);
		});

		it('should throw NotFoundException when place details returns null', async () => {
			mockGoogleMapsService.getPlaceDetails.mockResolvedValue(null);

			await expect(
				service.getPlaceDetails('invalid-place-id'),
			).rejects.toThrow(NotFoundException);
		});
	});
});
