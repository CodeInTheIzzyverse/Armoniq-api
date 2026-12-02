import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '../../database/schemas/user.schema';
import {
	RefreshToken,
	RefreshTokenSchema,
} from '../../database/schemas/refresh-token.schema';
import {
	LoginAttempt,
	LoginAttemptSchema,
} from '../../database/schemas/login-attempt.schema';
import { UserRepository } from '../../repositories/user.repository';
import { RefreshTokenRepository } from '../../repositories/refresh-token.repository';
import { LoginAttemptRepository } from '../../repositories/login-attempt.repository';
import { UsersService } from '../../services/users.service';
import { UsersController } from '../../controllers/users.controller';
import { AddressesModule } from '../addresses/addresses.module';
import { FavoritesModule } from '../favorites/favorites.module';
import { OrdersModule } from '../orders/orders.module';

@Module({
	imports: [
		MongooseModule.forFeature([
			{ name: User.name, schema: UserSchema },
			{ name: RefreshToken.name, schema: RefreshTokenSchema },
			{ name: LoginAttempt.name, schema: LoginAttemptSchema },
		]),
		forwardRef(() => AddressesModule),
		forwardRef(() => FavoritesModule),
		forwardRef(() => OrdersModule),
	],
	controllers: [UsersController],
	providers: [
		UserRepository,
		RefreshTokenRepository,
		LoginAttemptRepository,
		UsersService,
	],
	exports: [UserRepository, RefreshTokenRepository, UsersService],
})
export class UsersModule {}
