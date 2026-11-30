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
		it('should return address by id', async () => {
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
		it('should update address', async () => {
			const updated = { ...mockAddressResponse, name: 'Office' };
			mockAddressesService.update.mockResolvedValue(updated);

			const result = await controller.update('user-1', 'addr-1', {
				name: 'Office',
			});

			expect(result.name).toBe('Office');
			expect(mockAddressesService.update).toHaveBeenCalledWith(
				'addr-1',
				'user-1',
				{ name: 'Office' },
			);
		});
	});

	describe('remove', () => {
		it('should delete address', async () => {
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
});
