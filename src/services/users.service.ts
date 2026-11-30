import {
	BadRequestException,
	Injectable,
	NotFoundException,
	Optional,
} from '@nestjs/common';
import { UserRepository } from '../repositories/user.repository';
import { RefreshTokenRepository } from '../repositories/refresh-token.repository';
import { AddressRepository } from '../repositories/address.repository';
import { FavoriteRepository } from '../repositories/favorite.repository';
import { OrderRepository } from '../repositories/order.repository';
import {
	AccountDashboardDto,
	ChangePasswordDto,
	UpdateProfileDto,
	UpdateUserDto,
	UsersQueryDto,
	UserResponseDto,
} from '../dto/users';
import { PaginatedResponseDto } from '../dto/paginated-response.dto';
import { UserModel } from '../models/user.model';
import { getPaginationOptions } from '../utils/pagination';
import { hashPassword, verifyPassword } from '../utils/password';

@Injectable()
export class UsersService {
	constructor(
		private readonly userRepository: UserRepository,
		@Optional()
		private readonly refreshTokenRepository?: RefreshTokenRepository,
		@Optional()
		private readonly addressRepository?: AddressRepository,
		@Optional()
		private readonly favoriteRepository?: FavoriteRepository,
		@Optional()
		private readonly orderRepository?: OrderRepository,
	) {}

	async getProfile(userId: string): Promise<UserResponseDto> {
		const user = await this.userRepository.findById(userId);
		if (!user) {
			throw new NotFoundException('User not found');
		}
		return this.mapToResponseDto(user);
	}

	async updateProfile(
		userId: string,
		updateProfileDto: UpdateProfileDto,
	): Promise<UserResponseDto> {
		const user = await this.userRepository.update(userId, updateProfileDto);
		if (!user) {
			throw new NotFoundException('User not found');
		}
		return this.mapToResponseDto(user);
	}

	async changePassword(
		userId: string,
		changePasswordDto: ChangePasswordDto,
	): Promise<{ message: string }> {
		const user = await this.userRepository.findById(userId);
		if (!user) {
			throw new NotFoundException('User not found');
		}

		const isCurrentValid = await verifyPassword(
			changePasswordDto.currentPassword,
			user.passwordHash,
		);
		if (!isCurrentValid) {
			throw new BadRequestException('Current password is incorrect');
		}

		const passwordHash = await hashPassword(changePasswordDto.newPassword);
		await this.userRepository.update(userId, { passwordHash });

		if (this.refreshTokenRepository) {
			await this.refreshTokenRepository.revokeAllByUserId(userId);
		}

		return { message: 'Password changed successfully' };
	}

	async deactivateOwnAccount(userId: string): Promise<UserResponseDto> {
		const user = await this.userRepository.update(userId, {
			isActive: false,
		});
		if (!user) {
			throw new NotFoundException('User not found');
		}

		if (this.refreshTokenRepository) {
			await this.refreshTokenRepository.revokeAllByUserId(userId);
		}

		return this.mapToResponseDto(user);
	}

	async getDashboard(userId: string): Promise<AccountDashboardDto> {
		const user = await this.getProfile(userId);
		let defaultAddress = null;
		let addressesCount = 0;

		if (this.addressRepository) {
			addressesCount = await this.addressRepository.countByUserId(userId);
			const defaultAddr =
				await this.addressRepository.findDefaultByUserId(userId);
			if (defaultAddr) {
				defaultAddress = {
					id: defaultAddr.id,
					userId: defaultAddr.userId,
					name: defaultAddr.name,
					address: defaultAddr.address,
					details: defaultAddr.details,
					city: defaultAddr.city,
					state: defaultAddr.state,
					country: defaultAddr.country,
					postalCode: defaultAddr.postalCode,
					latitude: defaultAddr.latitude,
					longitude: defaultAddr.longitude,
					isDefault: defaultAddr.isDefault,
					createdAt: defaultAddr.createdAt,
					updatedAt: defaultAddr.updatedAt,
				};
			}
		}

		let favoritesCount = 0;
		if (this.favoriteRepository) {
			favoritesCount =
				await this.favoriteRepository.countByUserId(userId);
		}

		let ordersCount = 0;
		if (this.orderRepository) {
			ordersCount = await this.orderRepository.countByUserId(userId);
		}

		return {
			user,
			defaultAddress,
			addressesCount,
			ordersCount,
			favoritesCount,
		};
	}

	async findAll(
		query: UsersQueryDto,
	): Promise<PaginatedResponseDto<UserResponseDto>> {
		const { skip, limit, page } = getPaginationOptions(
			query.page,
			query.limit,
		);

		const { users, total } = await this.userRepository.findAll(skip, limit);

		return {
			data: users.map((u) => this.mapToResponseDto(u)),
			meta: {
				total,
				page,
				limit,
				pages: Math.ceil(total / limit),
				hasNextPage: page < Math.ceil(total / limit),
				hasPreviousPage: page > 1,
			},
		};
	}

	async updateUser(
		userId: string,
		updateUserDto: UpdateUserDto,
	): Promise<UserResponseDto> {
		const user = await this.userRepository.update(userId, updateUserDto);
		if (!user) {
			throw new NotFoundException('User not found');
		}
		return this.mapToResponseDto(user);
	}

	async deactivateUser(userId: string): Promise<UserResponseDto> {
		const user = await this.userRepository.update(userId, {
			isActive: false,
		});
		if (!user) {
			throw new NotFoundException('User not found');
		}
		return this.mapToResponseDto(user);
	}

	private mapToResponseDto(user: UserModel): UserResponseDto {
		return {
			id: user.id,
			role: user.role,
			firstName: user.firstName,
			lastName: user.lastName,
			email: user.email,
			phone: user.phone,
			avatar: user.avatar,
			isActive: user.isActive,
			isEmailVerified: user.isEmailVerified,
			createdAt: user.createdAt,
			updatedAt: user.updatedAt,
		};
	}
}
