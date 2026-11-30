import {
	ExecutionContext,
	Injectable,
	UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';
import { AUTH_MESSAGES } from '../constants/auth-messages';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
	handleRequest<TUser = unknown>(
		err: unknown,
		user: TUser,
		info: Error | null,
		context: ExecutionContext,
	): TUser {
		if (err || !user) {
			const request = context.switchToHttp().getRequest<Request>();
			const authHeader = request.headers?.authorization;

			if (!authHeader) {
				throw new UnauthorizedException(AUTH_MESSAGES.TOKEN.MISSING);
			}

			if (info?.name === 'TokenExpiredError') {
				throw new UnauthorizedException(AUTH_MESSAGES.TOKEN.EXPIRED);
			}

			throw new UnauthorizedException(AUTH_MESSAGES.TOKEN.INVALID);
		}

		return user;
	}
}
