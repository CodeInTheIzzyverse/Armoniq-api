import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StoreSettingsService } from '../../../src/services/store-settings.service';
import { StoreSettingsRepository } from '../../../src/repositories/store-settings.repository';
import { StoreSettingsModel } from '../../../src/models/store-settings.model';

describe('StoreSettingsService', () => {
	let service: StoreSettingsService;
	let mockStoreSettingsRepository: {
		getSettings: ReturnType<typeof vi.fn>;
		updateSettings: ReturnType<typeof vi.fn>;
	};

	const mockSettings: StoreSettingsModel = {
		id: 'settings-123',
		storeName: 'Armoniq',
		slogan: 'Premium Musical Instruments',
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
		},
		currency: 'COP',
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(() => {
		mockStoreSettingsRepository = {
			getSettings: vi.fn().mockResolvedValue(mockSettings),
			updateSettings: vi.fn().mockResolvedValue(mockSettings),
		};

		service = new StoreSettingsService(
			mockStoreSettingsRepository as unknown as StoreSettingsRepository,
		);
	});

	describe('getSettings', () => {
		it('should return store settings response', async () => {
			const result = await service.getSettings();
			expect(result.id).toBe('settings-123');
			expect(result.storeName).toBe('Armoniq');
			expect(result.contact.email).toBe('info@armoniq.com');
		});
	});

	describe('updateSettings', () => {
		it('should update and return store settings response', async () => {
			mockStoreSettingsRepository.updateSettings.mockResolvedValue({
				...mockSettings,
				storeName: 'Armoniq Music Store',
			});

			const result = await service.updateSettings({
				storeName: 'Armoniq Music Store',
			});

			expect(result.storeName).toBe('Armoniq Music Store');
			expect(
				mockStoreSettingsRepository.updateSettings,
			).toHaveBeenCalledWith({
				storeName: 'Armoniq Music Store',
				slogan: undefined,
				description: undefined,
				favicon: undefined,
				headerLogo: undefined,
				footerLogo: undefined,
				isotipo: undefined,
				contact: undefined,
				socialLinks: undefined,
				currency: undefined,
			});
		});
	});
});
