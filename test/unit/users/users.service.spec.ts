import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UsersService } from '../../../src/services/users.service';
import { UserRepository } from '../../../src/repositories/user.repository';
import { RefreshTokenRepository } from '../../../src/repositories/refresh-token.repository';
import { AddressRepository } from '../../../src/repositories/address.repository';
import { FavoriteRepository } from '../../../src/repositories/favorite.repository';
import { OrderRepository } from '../../../src/repositories/order.repository';
import { UserRole } from '../../../src/enums/user-role.enum';
import { UserModel } from '../../../src/models/user.model';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import * as passwordUtils from '../../../src/utils/password';

describe('UsersService', () => {
	let service: UsersService;

	const mockUser: UserModel = {
		id: 'user-1',
		role: UserRole.CLIENT,
		firstName: 'John',
		lastName: 'Doe',
		email: 'john@example.com',
		passwordHash: 'hashed-password',
		isActive: true,
		isEmailVerified: true,
		createdAt: new Date(),
		updatedAt: new Date(),
	};

	const mockUserRepository = {
		findById: vi.fn(),
		update: vi.fn(),
		findAll: vi.fn(),
	};

	const mockRefreshTokenRepository = {
		revokeAllByUserId: vi.fn(),
	};

	const mockAddressRepository = {
		countByUserId: vi.fn(),
		findDefaultByUserId: vi.fn(),
	};

	const mockFavoriteRepository = {
		countByUserId: vi.fn(),
	};

	const mockOrderRepository = {
		countByUserId: vi.fn(),
	};

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				UsersService,
				{
					provide: UserRepository,
					useValue: mockUserRepository,
				},
				{
					provide: RefreshTokenRepository,
					useValue: mockRefreshTokenRepository,
				},
				{
					provide: AddressRepository,
					useValue: mockAddressRepository,
				},
				{
					provide: FavoriteRepository,
					useValue: mockFavoriteRepository,
				},
				{
					provide: OrderRepository,
					useValue: mockOrderRepository,
				},
			],
		}).compile();

		service = module.get<UsersService>(UsersService);

		vi.clearAllMocks();
	});

	describe('getProfile', () => {
		it('should return user profile', async () => {
			mockUserRepository.findById.mockResolvedValue(mockUser);
			const result = await service.getProfile('user-1');
			expect(result.id).toBe(mockUser.id);
			expect(result).not.toHaveProperty('passwordHash');
		});

		it('should throw NotFoundException if user not found', async () => {
			mockUserRepository.findById.mockResolvedValue(null);
			await expect(service.getProfile('user-1')).rejects.toThrow(
				NotFoundException,
			);
		});
	});

	describe('updateProfile', () => {
		it('should update and return user profile', async () => {
			const updateDto = { firstName: 'Jane' };
			const updatedUser = { ...mockUser, firstName: 'Jane' };
			mockUserRepository.update.mockResolvedValue(updatedUser);

			const result = await service.updateProfile('user-1', updateDto);
			expect(result.firstName).toBe('Jane');
		});

		it('should throw NotFoundException if user not found', async () => {
			mockUserRepository.update.mockResolvedValue(null);
			await expect(
				service.updateProfile('nonexistent', {}),
			).rejects.toThrow(NotFoundException);
		});
	});

	describe('changePassword', () => {
		it('should verify current password, update hash, and revoke refresh tokens', async () => {
			mockUserRepository.findById.mockResolvedValue(mockUser);
			vi.spyOn(passwordUtils, 'verifyPassword').mockResolvedValue(true);
			vi.spyOn(passwordUtils, 'hashPassword').mockResolvedValue(
				'new-hash',
			);
			mockUserRepository.update.mockResolvedValue({
				...mockUser,
				passwordHash: 'new-hash',
			});

			const result = await service.changePassword('user-1', {
				currentPassword: 'OldPassword123!',
				newPassword: 'NewPassword123!',
			});

			expect(result.message).toBe('Password changed successfully');
			expect(mockUserRepository.update).toHaveBeenCalledWith('user-1', {
				passwordHash: 'new-hash',
			});
			expect(
				mockRefreshTokenRepository.revokeAllByUserId,
			).toHaveBeenCalledWith('user-1');
		});

		it('should throw BadRequestException if current password is wrong', async () => {
			mockUserRepository.findById.mockResolvedValue(mockUser);
			vi.spyOn(passwordUtils, 'verifyPassword').mockResolvedValue(false);

			await expect(
				service.changePassword('user-1', {
					currentPassword: 'WrongPassword123!',
					newPassword: 'NewPassword123!',
				}),
			).rejects.toThrow(BadRequestException);
		});

		it('should throw NotFoundException if user not found', async () => {
			mockUserRepository.findById.mockResolvedValue(null);

			await expect(
				service.changePassword('user-999', {
					currentPassword: 'Password123!',
					newPassword: 'NewPassword123!',
				}),
			).rejects.toThrow(NotFoundException);
		});
	});

	describe('deactivateOwnAccount', () => {
		it('should deactivate account and revoke all refresh tokens', async () => {
			const deactivatedUser = { ...mockUser, isActive: false };
			mockUserRepository.update.mockResolvedValue(deactivatedUser);

			const result = await service.deactivateOwnAccount('user-1');

			expect(result.isActive).toBe(false);
			expect(mockUserRepository.update).toHaveBeenCalledWith('user-1', {
				isActive: false,
			});
			expect(
				mockRefreshTokenRepository.revokeAllByUserId,
			).toHaveBeenCalledWith('user-1');
		});

		it('should throw NotFoundException if user not found', async () => {
			mockUserRepository.update.mockResolvedValue(null);

			await expect(
				service.deactivateOwnAccount('user-999'),
			).rejects.toThrow(NotFoundException);
		});
	});

	describe('getDashboard', () => {
		it('should return profile, address count, default address and favorites count', async () => {
			mockUserRepository.findById.mockResolvedValue(mockUser);
			mockAddressRepository.countByUserId.mockResolvedValue(2);
			mockFavoriteRepository.countByUserId.mockResolvedValue(5);
			mockOrderRepository.countByUserId.mockResolvedValue(3);
			mockAddressRepository.findDefaultByUserId.mockResolvedValue({
				id: 'addr-1',
				userId: 'user-1',
				name: 'Home',
				address: 'Calle 100',
				city: 'Bogotá',
				state: 'Cundinamarca',
				country: 'Colombia',
				isDefault: true,
				createdAt: new Date(),
				updatedAt: new Date(),
			});

			const dashboard = await service.getDashboard('user-1');

			expect(dashboard.user.id).toBe('user-1');
			expect(dashboard.addressesCount).toBe(2);
			expect(dashboard.defaultAddress?.id).toBe('addr-1');
			expect(dashboard.ordersCount).toBe(3);
			expect(dashboard.favoritesCount).toBe(5);
		});
	});

	describe('findAll', () => {
		it('should return paginated users', async () => {
			mockUserRepository.findAll.mockResolvedValue({
				users: [mockUser],
				total: 1,
			});

			const result = await service.findAll({ page: 1, limit: 10 });
			expect(result.data.length).toBe(1);
			expect(result.meta.total).toBe(1);
			expect(result.meta.page).toBe(1);
		});
	});

	describe('updateUser', () => {
		it('should update user role', async () => {
			const updateDto = { role: UserRole.ADMIN };
			const updatedUser = { ...mockUser, role: UserRole.ADMIN };
			mockUserRepository.update.mockResolvedValue(updatedUser);

			const result = await service.updateUser('user-1', updateDto);
			expect(result.role).toBe(UserRole.ADMIN);
		});

		it('should throw NotFoundException if user not found', async () => {
			mockUserRepository.update.mockResolvedValue(null);
			await expect(service.updateUser('nonexistent', {})).rejects.toThrow(
				NotFoundException,
			);
		});
	});

	describe('deactivateUser', () => {
		it('should deactivate user', async () => {
			const updatedUser = { ...mockUser, isActive: false };
			mockUserRepository.update.mockResolvedValue(updatedUser);

			const result = await service.deactivateUser('user-1');
			expect(result.isActive).toBe(false);
		});

		it('should throw NotFoundException if user not found', async () => {
			mockUserRepository.update.mockResolvedValue(null);
			await expect(service.deactivateUser('nonexistent')).rejects.toThrow(
				NotFoundException,
			);
		});
	});
});
