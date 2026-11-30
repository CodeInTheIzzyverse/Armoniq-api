import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

/**
 * Extracts the authenticated user from the request.
 * Usage:
 *   @CurrentUser() user: JwtPayload          → full payload
 *   @CurrentUser('userId') userId: string    → single field
 */
export const CurrentUser = createParamDecorator(
	(field: string | undefined, ctx: ExecutionContext) => {
		const request = ctx
			.switchToHttp()
			.getRequest<Request & { user?: Record<string, unknown> }>();
		const user = request.user;
		if (!user) return null;
		if (field === 'userId') {
			return user.userId ?? user.id;
		}
		return field ? user[field] : user;
	},
);
