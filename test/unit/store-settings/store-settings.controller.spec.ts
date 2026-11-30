import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StoreSettingsController } from '../../../src/controllers/store-settings.controller';
import { StoreSettingsService } from '../../../src/services/store-settings.service';
import { StoreSettingsResponseDto } from '../../../src/dto/store-settings';

describe('StoreSettingsController', () => {
	let controller: StoreSettingsController;
	let mockStoreSettingsService: {
		getSettings: ReturnType<typeof vi.fn>;
		updateSettings: ReturnType<typeof vi.fn>;
	};

	const mockSettingsResponse: StoreSettingsResponseDto = {
		id: 'settings-123',
		storeName: 'Armoniq',
		contact: {
			email: 'info@armoniq.com',
		},
		socialLinks: {},
		currency: 'COP',
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	beforeEach(() => {
		mockStoreSettingsService = {
			getSettings: vi.fn().mockResolvedValue(mockSettingsResponse),
			updateSettings: vi.fn().mockResolvedValue(mockSettingsResponse),
		};

		controller = new StoreSettingsController(
			mockStoreSettingsService as unknown as StoreSettingsService,
		);
	});

	describe('getSettings', () => {
		it('should return store settings', async () => {
			const result = await controller.getSettings();
			expect(result).toBe(mockSettingsResponse);
			expect(mockStoreSettingsService.getSettings).toHaveBeenCalled();
		});
	});

	describe('updateSettings', () => {
		it('should update and return store settings', async () => {
			const dto = { storeName: 'Armoniq Pro' };
			const result = await controller.updateSettings(dto);
			expect(result).toBe(mockSettingsResponse);
			expect(
				mockStoreSettingsService.updateSettings,
			).toHaveBeenCalledWith(dto);
		});
	});
});
