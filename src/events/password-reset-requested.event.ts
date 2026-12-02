import { UserRole } from '../enums';

export class PasswordResetRequestedEvent {
	constructor(
		public readonly userId: string,
		public readonly email: string,
		public readonly firstName: string,
		public readonly resetToken: string,
		public readonly role: UserRole = UserRole.CLIENT,
	) {}
}
