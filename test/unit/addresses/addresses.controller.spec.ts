import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { AddressesController } from '../../../src/controllers/addresses.controller';
import { AddressesService } from '../../../src/services/addresses.service';
import { JwtAuthGuard } from '../../../src/guards/jwt-auth.guard';
import { RolesGuard } from '../../../src/guards/roles.guard';

describe('AddressesController', () => {
	let controller: AddressesController;

	const mockAddressResponse = {
		id: 'addr-1',
		userId: 'user-1',
		name: 'Home',
		address: 'Calle 100 #15-20',
		city: 'Bogotá',
		state: 'Cundinamarca',
		country: 'Colombia',
		isDefault: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockAddressesService = {
		create: vi.fn(),
		findAll: vi.fn(),
		findDefault: vi.fn(),
		findOne: vi.fn(),
		update: vi.fn(),
		remove: vi.fn(),
		setDefault: vi.fn(),
		validateAddress: vi.fn(),
		geocode: vi.fn(),
		reverseGeocode: vi.fn(),
		autocomplete: vi.fn(),
		getPlaceDetails: vi.fn(),
	};

	beforeEach(async () => {
		vi.clearAllMocks();

		const module: TestingModule = await Test.createTestingModule({
			controllers: [AddressesController],
			providers: [
				{
					provide: AddressesService,
					useValue: mockAddressesService,
				},
			],
		})
			.overrideGuard(JwtAuthGuard)
			.useValue({ canActivate: () => true })
			.overrideGuard(RolesGuard)
			.useValue({ canActivate: () => true })
			.compile();

		controller = module.get<AddressesController>(AddressesController);
	});

	it('should be defined', () => {
		expect(controller).toBeDefined();
	});

	describe('create', () => {
		it('should create an address', async () => {
			mockAddressesService.create.mockResolvedValue(mockAddressResponse);

			const dto = {
				name: 'Home',
				address: 'Calle 100 #15-20',
				city: 'Bogotá',
				state: 'Cundinamarca',
				country: 'Colombia',
			};

			const result = await controller.create('user-1', dto);

			expect(result).toBe(mockAddressResponse);
			expect(mockAddressesService.create).toHaveBeenCalledWith(
				'user-1',
				dto,
			);
		});
	});

	describe('findAll', () => {
		it('should return all addresses for user', async () => {
			mockAddressesService.findAll.mockResolvedValue([
				mockAddressResponse,
			]);

			const result = await controller.findAll('user-1');

			expect(result).toEqual([mockAddressResponse]);
			expect(mockAddressesService.findAll).toHaveBeenCalledWith('user-1');
		});
	});

	describe('findDefault', () => {
		it('should return default address', async () => {
			mockAddressesService.findDefault.mockResolvedValue(
				mockAddressResponse,
			);

			const result = await controller.findDefault('user-1');

			expect(result).toBe(mockAddressResponse);
			expect(mockAddressesService.findDefault).toHaveBeenCalledWith(
				'user-1',
			);
		});
	});

	describe('findOne', () => {
		it('should return address by ID', async () => {
			mockAddressesService.findOne.mockResolvedValue(mockAddressResponse);

			const result = await controller.findOne('user-1', 'addr-1');

			expect(result).toBe(mockAddressResponse);
			expect(mockAddressesService.findOne).toHaveBeenCalledWith(
				'addr-1',
				'user-1',
			);
		});
	});

	describe('update', () => {
		it('should update an address', async () => {
			const updated = { ...mockAddressResponse, name: 'Work' };
			mockAddressesService.update.mockResolvedValue(updated);

			const result = await controller.update('user-1', 'addr-1', {
				name: 'Work',
			});

			expect(result).toBe(updated);
			expect(mockAddressesService.update).toHaveBeenCalledWith(
				'addr-1',
				'user-1',
				{ name: 'Work' },
			);
		});
	});

	describe('remove', () => {
		it('should delete an address', async () => {
			mockAddressesService.remove.mockResolvedValue({
				message: 'Address deleted successfully',
			});

			const result = await controller.remove('user-1', 'addr-1');

			expect(result.message).toBe('Address deleted successfully');
			expect(mockAddressesService.remove).toHaveBeenCalledWith(
				'addr-1',
				'user-1',
			);
		});
	});

	describe('setDefault', () => {
		it('should set address as default via PATCH', async () => {
			mockAddressesService.setDefault.mockResolvedValue(
				mockAddressResponse,
			);

			const result = await controller.setDefaultPatch('user-1', 'addr-1');

			expect(result).toBe(mockAddressResponse);
			expect(mockAddressesService.setDefault).toHaveBeenCalledWith(
				'addr-1',
				'user-1',
			);
		});

		it('should set address as default via POST', async () => {
			mockAddressesService.setDefault.mockResolvedValue(
				mockAddressResponse,
			);

			const result = await controller.setDefaultPost('user-1', 'addr-1');

			expect(result).toBe(mockAddressResponse);
			expect(mockAddressesService.setDefault).toHaveBeenCalledWith(
				'addr-1',
				'user-1',
			);
		});
	});

	describe('validateAddress', () => {
		it('should validate an address', async () => {
			const validationResult = {
				isValid: true,
				formattedAddress: 'Calle 100, Bogotá',
			};
			mockAddressesService.validateAddress.mockResolvedValue(
				validationResult,
			);

			const result = await controller.validateAddress({
				address: 'Calle 100',
			});

			expect(result).toEqual(validationResult);
			expect(mockAddressesService.validateAddress).toHaveBeenCalledWith({
				address: 'Calle 100',
			});
		});
	});

	describe('geocode', () => {
		it('should return geocode results', async () => {
			const geocodeResult = {
				latitude: 4.6723,
				longitude: -74.0561,
				formattedAddress: 'Cra 15 # 85-30, Bogotá',
			};
			mockAddressesService.geocode.mockResolvedValue(geocodeResult);

			const result = await controller.geocode({
				address: 'Cra 15 # 85-30, Bogotá',
				region: 'co',
			});

			expect(result).toBe(geocodeResult);
			expect(mockAddressesService.geocode).toHaveBeenCalledWith({
				address: 'Cra 15 # 85-30, Bogotá',
				region: 'co',
			});
		});
	});

	describe('reverseGeocode', () => {
		it('should return reverse geocode results', async () => {
			const reverseResult = {
				latitude: 4.6723,
				longitude: -74.0561,
				formattedAddress: 'Cra 15 # 85-30, Bogotá',
			};
			mockAddressesService.reverseGeocode.mockResolvedValue(
				reverseResult,
			);

			const result = await controller.reverseGeocode({
				latitude: 4.6723,
				longitude: -74.0561,
			});

			expect(result).toBe(reverseResult);
			expect(mockAddressesService.reverseGeocode).toHaveBeenCalledWith({
				latitude: 4.6723,
				longitude: -74.0561,
			});
		});
	});

	describe('autocomplete', () => {
		it('should return autocomplete predictions', async () => {
			const predictions = [
				{
					placeId: 'pred-1',
					description: 'Cra 15, Bogotá',
					mainText: 'Cra 15',
				},
			];
			mockAddressesService.autocomplete.mockResolvedValue(predictions);

			const result = await controller.autocomplete({
				input: 'Cra 15',
				sessionToken: 'token-1',
			});

			expect(result).toBe(predictions);
			expect(mockAddressesService.autocomplete).toHaveBeenCalledWith({
				input: 'Cra 15',
				sessionToken: 'token-1',
			});
		});
	});

	describe('getPlaceDetails', () => {
		it('should return place details', async () => {
			const details = {
				placeId: 'p-1',
				formattedAddress: 'Cra 15 # 85-30, Bogotá',
				latitude: 4.6723,
				longitude: -74.0561,
			};
			mockAddressesService.getPlaceDetails.mockResolvedValue(details);

			const result = await controller.getPlaceDetails('p-1', 'session-1');

			expect(result).toBe(details);
			expect(mockAddressesService.getPlaceDetails).toHaveBeenCalledWith(
				'p-1',
				'session-1',
			);
		});
	});
});
