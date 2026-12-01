import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
	LoginAttempt,
	LoginAttemptDocument,
} from '../database/schemas/login-attempt.schema';
import { LoginAttemptReason } from '../enums';

export interface CreateLoginAttempt {
	email: string;
	userId?: string;
	ip: string;
	userAgent: string;
	success: boolean;
	reason: LoginAttemptReason;
}

@Injectable()
export class LoginAttemptRepository {
	constructor(
		@InjectModel(LoginAttempt.name)
		private readonly loginAttemptModel: Model<LoginAttemptDocument>,
	) {}

	async create(attempt: CreateLoginAttempt): Promise<void> {
		await this.loginAttemptModel.create({
			...attempt,
			email: attempt.email.toLowerCase(),
			userId: attempt.userId
				? new Types.ObjectId(attempt.userId)
				: undefined,
		});
	}

	/**
	 * Count failed login attempts for a specific email address since a given timestamp.
	 */
	async countRecentFailedAttempts(
		email: string,
		since: Date,
	): Promise<number> {
		return this.loginAttemptModel.countDocuments({
			email: email.toLowerCase(),
			success: false,
			timestamp: { $gte: since },
		});
	}

	/**
	 * Determine if an account is temporarily locked due to consecutive failed attempts.
	 */
	async isLocked(
		email: string,
		maxAttempts = 5,
		windowMinutes = 15,
	): Promise<boolean> {
		const since = new Date(Date.now() - windowMinutes * 60 * 1000);
		const failedCount = await this.countRecentFailedAttempts(email, since);
		return failedCount >= maxAttempts;
	}
}
