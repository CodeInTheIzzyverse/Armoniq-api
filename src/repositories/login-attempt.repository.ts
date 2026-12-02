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

export interface LoginAttemptRecord {
	id: string;
	email: string;
	userId?: string;
	ip: string;
	userAgent: string;
	timestamp: Date;
	success: boolean;
	reason: LoginAttemptReason;
}

export interface LoginAttemptsFilter {
	userId?: string;
	email?: string;
	success?: boolean;
	reason?: LoginAttemptReason;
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

	async findAll(
		filter: LoginAttemptsFilter = {},
		page = 1,
		limit = 50,
	): Promise<{ items: LoginAttemptRecord[]; total: number }> {
		const query: Record<string, unknown> = {};

		if (filter.userId) {
			if (!Types.ObjectId.isValid(filter.userId)) {
				return { items: [], total: 0 };
			}
			query.userId = new Types.ObjectId(filter.userId);
		}
		if (filter.email?.trim()) {
			query.email = filter.email.trim().toLowerCase();
		}
		if (filter.success !== undefined) {
			query.success = filter.success;
		}
		if (filter.reason) {
			query.reason = filter.reason;
		}

		const safePage = Math.max(1, page);
		const safeLimit = Math.min(100, Math.max(1, limit));
		const skip = (safePage - 1) * safeLimit;

		const [docs, total] = await Promise.all([
			this.loginAttemptModel
				.find(query)
				.sort({ timestamp: -1 })
				.skip(skip)
				.limit(safeLimit)
				.lean()
				.exec(),
			this.loginAttemptModel.countDocuments(query).exec(),
		]);

		return {
			items: docs.map((doc) => ({
				id: doc._id.toString(),
				email: doc.email,
				userId: doc.userId?.toString(),
				ip: doc.ip,
				userAgent: doc.userAgent,
				timestamp: doc.timestamp,
				success: doc.success,
				reason: doc.reason,
			})),
			total,
		};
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
