import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { StoreSettingsRepository } from '../../../src/repositories/store-settings.repository';
import { StoreSettings } from '../../../src/database/schemas/store-settings.schema';

describe('StoreSettingsRepository', () => {
	let repository: StoreSettingsRepository;

	const mockSettingsId = new Types.ObjectId().toString();

	const mockSettingsDoc = {
		_id: mockSettingsId,
		storeName: 'Armoniq',
		slogan: 'Premium Musical Gear',
		description: 'Boutique music store',
		favicon: 'https://fav.ico',
		headerLogo: 'https://logo.png',
		footerLogo: 'https://footer.png',
		isotipo: 'https://iso.png',
		contact: {
			email: 'info@armoniq.com',
			phone: '+573001234567',
			address: 'Bogota, Colombia',
		},
		socialLinks: {
			facebook: 'https://facebook.com/armoniq',
			instagram: 'https://instagram.com/armoniq',
		},
		currency: 'COP',
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	let mockExec: ReturnType<typeof vi.fn>;
	let mockLean: ReturnType<typeof vi.fn>;

	class MockStoreSettingsModel {
		static findOne = vi.fn();

		constructor(public data: any) {
			Object.assign(this, data);
		}

		save = vi.fn().mockImplementation(() => {
			return Promise.resolve({
				...mockSettingsDoc,
				...this,
			});
		});
	}

	beforeEach(async () => {
		vi.clearAllMocks();

		mockExec = vi.fn();
		mockLean = vi.fn().mockReturnValue({ exec: mockExec });

		MockStoreSettingsModel.findOne.mockReturnValue({
			lean: mockLean,
			exec: mockExec,
		});

		const module: TestingModule = await Test.createTestingModule({
			providers: [
				StoreSettingsRepository,
				{
					provide: getModelToken(StoreSettings.name),
					useValue: MockStoreSettingsModel,
				},
			],
		}).compile();

		repository = module.get<StoreSettingsRepository>(
			StoreSettingsRepository,
		);
	});

	describe('getSettings', () => {
		it('should return existing settings if found', async () => {
			mockExec.mockResolvedValue(mockSettingsDoc);
			const result = await repository.getSettings();
			expect(result.storeName).toBe('Armoniq');
		});

		it('should create and return default settings if none exist', async () => {
			mockExec.mockResolvedValue(null);
			const result = await repository.getSettings();
			expect(result.storeName).toBe('Armoniq');
		});
	});

	describe('updateSettings', () => {
		it('should update existing settings doc and return updated model', async () => {
			const existingDoc = new MockStoreSettingsModel({
				...mockSettingsDoc,
			});
			mockExec.mockResolvedValue(existingDoc);

			const result = await repository.updateSettings({
				storeName: 'Armoniq Pro',
				contact: { email: 'new@armoniq.com' },
			});

			expect(result.storeName).toBe('Armoniq Pro');
		});

		it('should create new settings if none existed during update', async () => {
			mockExec.mockResolvedValue(null);

			const result = await repository.updateSettings({
				storeName: 'Armoniq New',
			});

			expect(result.storeName).toBe('Armoniq New');
		});
	});
});
