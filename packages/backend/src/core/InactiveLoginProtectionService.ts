/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { Inject, Injectable, OnApplicationShutdown } from '@nestjs/common';
import { In, IsNull } from 'typeorm';
import * as Redis from 'ioredis';
import type { Config } from '@/config.js';
import { DI } from '@/di-symbols.js';
import { bindThis } from '@/decorators.js';
import type Logger from '@/logger.js';
import type {
	AccessTokensRepository,
	MiMeta,
	MiUser,
	MiUserProfile,
	SigninsRepository,
	UserProfilesRepository,
	UserSecurityKeysRepository,
	UsersRepository,
} from '@/models/_.js';
import type { MiLocalUser } from '@/models/User.js';
import { MemoryKVCache } from '@/misc/cache.js';
import { escapeHtml } from '@/misc/escape-html.js';
import { generateNativeUserToken } from '@/misc/token.js';
import { EmailService } from '@/core/email/EmailService.js';
import { GlobalEventService } from '@/core/GlobalEventService.js';
import { IdService } from '@/core/IdService.js';
import { LoggerService } from '@/core/LoggerService.js';
import { ModerationLogService } from '@/core/ModerationLogService.js';
import { RoleService } from '@/core/RoleService.js';
import { UserService } from '@/core/UserService.js';

const DAY_MS = 1000 * 60 * 60 * 24;

export const INACTIVE_LOGIN_OTP_LENGTH = 6;
export const INACTIVE_LOGIN_OTP_MAX_ATTEMPTS = 5;
export const INACTIVE_LOGIN_OTP_RESEND_COOLDOWN_SEC = 60;
export const INACTIVE_LOGIN_OTP_MAX_SENDS_PER_HOUR = 5;
export const INACTIVE_LAST_ACTIVE_TOUCH_INTERVAL_MS = 1000 * 60 * 60; // 1 hour

export const INACTIVE_LOGIN_ERROR_IDS = {
	emailUnverified: 'd4b9f6e2-6a1d-4d87-8a3b-1c2e4f8a9001',
	invalidCode: 'd4b9f6e2-6a1d-4d87-8a3b-1c2e4f8a9002',
	tooManyAttempts: 'd4b9f6e2-6a1d-4d87-8a3b-1c2e4f8a9003',
	expiredOrInvalid: 'd4b9f6e2-6a1d-4d87-8a3b-1c2e4f8a9004',
	otpRateLimited: 'd4b9f6e2-6a1d-4d87-8a3b-1c2e4f8a9005',
	emailSendFailed: 'd4b9f6e2-6a1d-4d87-8a3b-1c2e4f8a9006',
} as const;

export type InactiveProtectionExemptReason =
	| 'disabled'
	| 'remote'
	| 'suspended'
	| 'deleted'
	| 'bot'
	| 'moderator'
	| 'mfa';

export type InactiveLoginProtectionState =
	| 'disabled'
	| 'exempt'
	| 'active'
	| 'inactive'
	| 'bypassed';

export type InactiveLoginProtectionStatus = {
	enabled: boolean;
	inactivityDays: number;
	state: InactiveLoginProtectionState;
	exemptReason: InactiveProtectionExemptReason | null;
	effectiveLastActiveDate: Date | null;
	bypassExpiresAt: Date | null;
	emailVerified: boolean;
};

export type IssueEmailOtpResult =
	| {
		ok: true;
		challengeId: string;
		maskedEmail: string;
		expiresInMinutes: number;
	}
	| {
		ok: false;
		reason: 'email_unverified' | 'email_disabled' | 'cooldown' | 'rate_limited' | 'email_send_failed';
	};

export type VerifyEmailOtpResult =
	| { ok: true }
	| { ok: false; reason: 'expired_or_invalid' | 'invalid_code' | 'too_many_attempts' };

export type CleanupInactiveTokensSummary = {
	enabled: boolean;
	checkedUsers: number;
	revokedNativeTokens: number;
	revokedAccessTokens: number;
};

type StoredOtpChallenge = {
	userId: string;
	otpHash: string;
	attempts: number;
	createdAt: number;
};

type StoredBypassRecord = {
	expiresAt: number;
};

const REDIS_PREFIX = 'inactiveLoginProtection';

function getChallengeKey(challengeId: string): string {
	return `${REDIS_PREFIX}:challenge:${challengeId}`;
}

function getCooldownKey(userId: string): string {
	return `${REDIS_PREFIX}:cooldown:${userId}`;
}

function getSendCountKey(userId: string): string {
	return `${REDIS_PREFIX}:sendCount:${userId}`;
}

function getBypassKey(userId: string): string {
	return `${REDIS_PREFIX}:bypass:${userId}`;
}

function getRevokedMarkerKey(userId: string): string {
	return `${REDIS_PREFIX}:revoked:${userId}`;
}

export function resolveEffectiveLastActiveDate(dates: {
	lastActiveDate?: Date | null;
	latestSigninDate?: Date | null;
	latestAccessTokenDate?: Date | null;
	createdAt?: Date | null;
}): Date | null {
	let latestMs: number | null = null;
	for (const candidate of [
		dates.lastActiveDate,
		dates.latestSigninDate,
		dates.latestAccessTokenDate,
		dates.createdAt,
	]) {
		if (candidate instanceof Date && Number.isFinite(candidate.getTime())) {
			const ms = candidate.getTime();
			if (latestMs == null || ms > latestMs) {
				latestMs = ms;
			}
		}
	}
	return latestMs != null ? new Date(latestMs) : null;
}

export function isInactiveAt(effectiveLastActiveDate: Date | null, inactivityDays: number, nowMs: number = Date.now()): boolean {
	if (effectiveLastActiveDate == null) return false;
	const thresholdMs = nowMs - (inactivityDays * DAY_MS);
	return effectiveLastActiveDate.getTime() < thresholdMs;
}

export function generateSixDigitOtp(): string {
	return randomInt(0, 10 ** INACTIVE_LOGIN_OTP_LENGTH).toString().padStart(INACTIVE_LOGIN_OTP_LENGTH, '0');
}

export function normalizeOtpInput(raw: string): string {
	return raw
		.replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
		.replace(/[\s-]/g, '');
}

export function isValidChallengeId(value: string): boolean {
	return /^[0-9a-f]{32,128}$/i.test(value);
}

export function hashInactiveOtp(challengeId: string, otp: string): string {
	return createHash('sha256').update(`${challengeId}:${otp}`).digest('hex');
}

export function verifyInactiveOtpHash(challengeId: string, otp: string, expectedHash: string): boolean {
	if (!/^[0-9a-f]{64}$/i.test(expectedHash)) return false;
	const actualBuf = Buffer.from(hashInactiveOtp(challengeId, otp), 'hex');
	const expectedBuf = Buffer.from(expectedHash, 'hex');
	if (actualBuf.length !== expectedBuf.length) return false;
	return timingSafeEqual(actualBuf, expectedBuf);
}

export function hashTokenMarker(token: string): string {
	return createHash('sha256').update(token).digest('hex').slice(0, 16);
}

export function maskEmailAddress(email: string): string {
	const atIndex = email.indexOf('@');
	if (atIndex <= 0) return '***';
	const local = email.slice(0, atIndex);
	const domain = email.slice(atIndex + 1);
	if (local.length <= 1) {
		return `*@${domain}`;
	}
	if (local.length === 2) {
		return `${local[0]}*@${domain}`;
	}
	return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

@Injectable()
export class InactiveLoginProtectionService implements OnApplicationShutdown {
	private logger: Logger;
	private recentActiveTouchCache: MemoryKVCache<number>;

	constructor(
		@Inject(DI.config)
		private config: Config,

		@Inject(DI.meta)
		private meta: MiMeta,

		@Inject(DI.redis)
		private redisClient: Redis.Redis,

		@Inject(DI.usersRepository)
		private usersRepository: UsersRepository,

		@Inject(DI.userProfilesRepository)
		private userProfilesRepository: UserProfilesRepository,

		@Inject(DI.userSecurityKeysRepository)
		private userSecurityKeysRepository: UserSecurityKeysRepository,

		@Inject(DI.signinsRepository)
		private signinsRepository: SigninsRepository,

		@Inject(DI.accessTokensRepository)
		private accessTokensRepository: AccessTokensRepository,

		private idService: IdService,
		private roleService: RoleService,
		private emailService: EmailService,
		private globalEventService: GlobalEventService,
		private moderationLogService: ModerationLogService,
		private userService: UserService,
		private loggerService: LoggerService,
	) {
		this.logger = this.loggerService.getLogger('inactive-login-protection');
		this.recentActiveTouchCache = new MemoryKVCache<number>(INACTIVE_LAST_ACTIVE_TOUCH_INTERVAL_MS);
	}

	@bindThis
	public isEnabled(): boolean {
		return this.config.inactiveLoginProtection.enabled;
	}

	@bindThis
	public getInactivityDays(): number {
		return this.config.inactiveLoginProtection.inactivityDays;
	}

	@bindThis
	public async getAdminBypassExpiresAt(userId: MiUser['id'], nowMs: number = Date.now()): Promise<Date | null> {
		const raw = await this.redisClient.get(getBypassKey(userId));
		if (raw == null) return null;
		try {
			const parsed = JSON.parse(raw) as Partial<StoredBypassRecord>;
			if (typeof parsed.expiresAt === 'number' && Number.isFinite(parsed.expiresAt) && parsed.expiresAt > nowMs) {
				return new Date(parsed.expiresAt);
			}
		} catch {
			// Fall through to cleanup
		}
		await this.redisClient.del(getBypassKey(userId));
		return null;
	}

	@bindThis
	public async getEffectiveLastActiveDate(
		user: Pick<MiUser, 'id' | 'lastActiveDate'>,
		preloadedAccessTokens?: { id: string; lastUsedAt: Date | null }[],
	): Promise<Date | null> {
		const [latestSignin, accessTokens] = await Promise.all([
			this.signinsRepository.findOne({
				where: {
					userId: user.id,
					success: true,
				},
				order: {
					id: 'DESC',
				},
				select: {
					id: true,
				},
			}),
			preloadedAccessTokens !== undefined
				? Promise.resolve(preloadedAccessTokens)
				: this.accessTokensRepository.find({
					where: {
						userId: user.id,
					},
					select: {
						id: true,
						lastUsedAt: true,
					},
				}),
		]);

		let createdAt: Date | null = null;
		try {
			createdAt = this.idService.parse(user.id).date;
		} catch {
			createdAt = null;
		}

		let latestSigninDate: Date | null = null;
		if (latestSignin != null) {
			try {
				latestSigninDate = this.idService.parse(latestSignin.id).date;
			} catch {
				latestSigninDate = null;
			}
		}

		let latestAccessTokenDate: Date | null = null;
		for (const token of accessTokens) {
			let tokenDate: Date | null = token.lastUsedAt;
			if (tokenDate == null) {
				try {
					tokenDate = this.idService.parse(token.id).date;
				} catch {
					tokenDate = null;
				}
			}
			if (tokenDate != null && (latestAccessTokenDate == null || tokenDate.getTime() > latestAccessTokenDate.getTime())) {
				latestAccessTokenDate = tokenDate;
			}
		}

		return resolveEffectiveLastActiveDate({
			lastActiveDate: user.lastActiveDate,
			latestSigninDate,
			latestAccessTokenDate,
			createdAt,
		});
	}

	@bindThis
	public async evaluateUserStatus(
		user: Pick<MiUser, 'id' | 'host' | 'isSuspended' | 'isDeleted' | 'isBot' | 'lastActiveDate'>,
		existingProfile?: Pick<MiUserProfile, 'twoFactorEnabled' | 'email' | 'emailVerified'> | null,
		nowMs: number = Date.now(),
	): Promise<InactiveLoginProtectionStatus> {
		const enabled = this.isEnabled();
		const inactivityDays = this.getInactivityDays();

		if (user.host != null) {
			return {
				enabled,
				inactivityDays,
				state: 'exempt',
				exemptReason: 'remote',
				effectiveLastActiveDate: null,
				bypassExpiresAt: null,
				emailVerified: false,
			};
		}

		const profile = existingProfile !== undefined
			? existingProfile
			: await this.userProfilesRepository.findOne({
				where: { userId: user.id },
				select: {
					userId: true,
					twoFactorEnabled: true,
					email: true,
					emailVerified: true,
				},
			});

		const emailVerified = Boolean(profile?.email && profile.emailVerified);

		if (user.isSuspended) {
			return {
				enabled,
				inactivityDays,
				state: 'exempt',
				exemptReason: 'suspended',
				effectiveLastActiveDate: user.lastActiveDate,
				bypassExpiresAt: null,
				emailVerified,
			};
		}

		if (user.isDeleted) {
			return {
				enabled,
				inactivityDays,
				state: 'exempt',
				exemptReason: 'deleted',
				effectiveLastActiveDate: user.lastActiveDate,
				bypassExpiresAt: null,
				emailVerified,
			};
		}

		if (user.isBot) {
			return {
				enabled,
				inactivityDays,
				state: 'exempt',
				exemptReason: 'bot',
				effectiveLastActiveDate: user.lastActiveDate,
				bypassExpiresAt: null,
				emailVerified,
			};
		}

		const [isModerator, securityKeyCount] = await Promise.all([
			this.roleService.isModerator(user),
			this.userSecurityKeysRepository.countBy({ userId: user.id }),
		]);

		if (isModerator) {
			return {
				enabled,
				inactivityDays,
				state: 'exempt',
				exemptReason: 'moderator',
				effectiveLastActiveDate: user.lastActiveDate,
				bypassExpiresAt: null,
				emailVerified,
			};
		}

		if (profile?.twoFactorEnabled || securityKeyCount >= 1) {
			return {
				enabled,
				inactivityDays,
				state: 'exempt',
				exemptReason: 'mfa',
				effectiveLastActiveDate: user.lastActiveDate,
				bypassExpiresAt: null,
				emailVerified,
			};
		}

		const [effectiveLastActiveDate, bypassExpiresAt] = await Promise.all([
			this.getEffectiveLastActiveDate(user),
			this.getAdminBypassExpiresAt(user.id, nowMs),
		]);

		if (!enabled) {
			return {
				enabled: false,
				inactivityDays,
				state: 'disabled',
				exemptReason: 'disabled',
				effectiveLastActiveDate,
				bypassExpiresAt,
				emailVerified,
			};
		}

		const inactive = isInactiveAt(effectiveLastActiveDate, inactivityDays, nowMs);
		if (!inactive) {
			return {
				enabled: true,
				inactivityDays,
				state: 'active',
				exemptReason: null,
				effectiveLastActiveDate,
				bypassExpiresAt,
				emailVerified,
			};
		}

		if (bypassExpiresAt != null) {
			return {
				enabled: true,
				inactivityDays,
				state: 'bypassed',
				exemptReason: null,
				effectiveLastActiveDate,
				bypassExpiresAt,
				emailVerified,
			};
		}

		return {
			enabled: true,
			inactivityDays,
			state: 'inactive',
			exemptReason: null,
			effectiveLastActiveDate,
			bypassExpiresAt: null,
			emailVerified,
		};
	}

	@bindThis
	public async issueEmailOtpChallenge(
		user: Pick<MiUser, 'id' | 'username'>,
		profile: Pick<MiUserProfile, 'email' | 'emailVerified'>,
	): Promise<IssueEmailOtpResult> {
		if (!this.meta.enableEmail) {
			return { ok: false, reason: 'email_disabled' };
		}

		if (!profile.email || !profile.emailVerified) {
			return { ok: false, reason: 'email_unverified' };
		}

		const cooldown = await this.redisClient.get(getCooldownKey(user.id));
		if (cooldown != null) {
			return { ok: false, reason: 'cooldown' };
		}

		const currentSendCountRaw = await this.redisClient.get(getSendCountKey(user.id));
		const currentSendCount = currentSendCountRaw != null ? Number.parseInt(currentSendCountRaw, 10) : 0;
		if (Number.isFinite(currentSendCount) && currentSendCount >= INACTIVE_LOGIN_OTP_MAX_SENDS_PER_HOUR) {
			return { ok: false, reason: 'rate_limited' };
		}

		const challengeId = randomBytes(24).toString('hex');
		const otp = generateSixDigitOtp();
		const otpHash = hashInactiveOtp(challengeId, otp);
		const expiresInMinutes = this.config.inactiveLoginProtection.otpTtlMinutes;
		const inactivityDays = this.getInactivityDays();
		const instanceName = this.meta.name ?? this.config.host;

		const subject = `Login Verification Code / ログイン確認コード (${instanceName})`;
		const textLines = [
			`@${user.username} 様`,
			'',
			`${inactivityDays}日以上ご利用が確認されなかったアカウントへのログインが試行されたため、確認コードを発行しました。`,
			'',
			`確認コード: ${otp}`,
			`有効期限: ${expiresInMinutes}分`,
			'',
			'このログインに心当たりがない場合は、第三者がパスワードを入手してログインを試みた可能性があります。',
			'速やかにパスワードを変更し、二段階認証（2FA）またはパスキーの設定をご検討ください。',
			'',
			'---------------',
			'',
			`Hello @${user.username},`,
			'',
			`A sign-in was attempted on your account after more than ${inactivityDays} days of inactivity.`,
			`Verification code: ${otp}`,
			`Expires in: ${expiresInMinutes} minutes`,
			'',
			'If you do not recognize this sign-in attempt, someone may have your password. Please change your password immediately and consider enabling two-factor authentication (2FA) or a passkey.',
		];
		const htmlLines = [
			`<p>@${escapeHtml(user.username)} 様</p>`,
			`<p>${inactivityDays}日以上ご利用が確認されなかったアカウントへのログインが試行されたため、確認コードを発行しました。</p>`,
			`<p style="font-size: 24px; font-weight: bold; letter-spacing: 0.2em;">${escapeHtml(otp)}</p>`,
			`<p>有効期限: ${expiresInMinutes}分</p>`,
			'<p>このログインに心当たりがない場合は、第三者がパスワードを入手してログインを試みた可能性があります。速やかにパスワードを変更し、二段階認証（2FA）またはパスキーの設定をご検討ください。</p>',
			'<hr>',
			`<p>Hello @${escapeHtml(user.username)},</p>`,
			`<p>A sign-in was attempted on your account after more than ${inactivityDays} days of inactivity.</p>`,
			`<p><strong>Verification code: ${escapeHtml(otp)}</strong> (expires in ${expiresInMinutes} minutes)</p>`,
			'<p>If you do not recognize this sign-in attempt, someone may have your password. Please change your password immediately and consider enabling two-factor authentication (2FA) or a passkey.</p>',
		];

		try {
			await this.emailService.sendEmail(profile.email, subject, htmlLines.join(''), textLines.join('\n'));
		} catch (err) {
			this.logger.error(`Failed to send inactive login OTP email to user ${user.id}: ${err}`);
			return { ok: false, reason: 'email_send_failed' };
		}

		const stored: StoredOtpChallenge = {
			userId: user.id,
			otpHash,
			attempts: 0,
			createdAt: Date.now(),
		};

		await this.redisClient.set(getChallengeKey(challengeId), JSON.stringify(stored), 'EX', expiresInMinutes * 60);
		await this.redisClient.set(getCooldownKey(user.id), '1', 'EX', INACTIVE_LOGIN_OTP_RESEND_COOLDOWN_SEC);
		const sendCount = await this.redisClient.incr(getSendCountKey(user.id));
		if (sendCount === 1) {
			await this.redisClient.expire(getSendCountKey(user.id), 3600);
		}

		return {
			ok: true,
			challengeId,
			maskedEmail: maskEmailAddress(profile.email),
			expiresInMinutes,
		};
	}

	@bindThis
	public async verifyEmailOtpChallenge(
		userId: MiUser['id'],
		challengeId: string,
		otpRaw: string,
	): Promise<VerifyEmailOtpResult> {
		if (!isValidChallengeId(challengeId)) {
			return { ok: false, reason: 'expired_or_invalid' };
		}

		const key = getChallengeKey(challengeId);
		const raw = await this.redisClient.get(key);
		if (raw == null) {
			return { ok: false, reason: 'expired_or_invalid' };
		}

		let parsed: StoredOtpChallenge;
		try {
			parsed = JSON.parse(raw) as StoredOtpChallenge;
		} catch {
			await this.redisClient.del(key);
			return { ok: false, reason: 'expired_or_invalid' };
		}

		if (parsed.userId !== userId || typeof parsed.otpHash !== 'string') {
			return { ok: false, reason: 'expired_or_invalid' };
		}

		const normalized = normalizeOtpInput(otpRaw);
		const matched = normalized.length === INACTIVE_LOGIN_OTP_LENGTH
			&& verifyInactiveOtpHash(challengeId, normalized, parsed.otpHash);

		if (!matched) {
			const nextAttempts = (parsed.attempts ?? 0) + 1;
			if (nextAttempts >= INACTIVE_LOGIN_OTP_MAX_ATTEMPTS) {
				await this.redisClient.del(key);
				return { ok: false, reason: 'too_many_attempts' };
			}

			const ttl = await this.redisClient.ttl(key);
			if (ttl > 0) {
				await this.redisClient.set(key, JSON.stringify({
					...parsed,
					attempts: nextAttempts,
				}), 'EX', ttl);
			}
			return { ok: false, reason: 'invalid_code' };
		}

		// Atomic consume to prevent concurrent replay of the same OTP
		const deleted = await this.redisClient.del(key);
		if (deleted === 0) {
			return { ok: false, reason: 'expired_or_invalid' };
		}

		await this.markUserActive(userId, true);
		return { ok: true };
	}

	@bindThis
	public async consumeAdminBypassAndMarkActive(userId: MiUser['id']): Promise<void> {
		await this.markUserActive(userId, true);
	}

	@bindThis
	public async markUserActive(userId: MiUser['id'], consumeBypass = false): Promise<void> {
		const now = new Date();
		const user = await this.usersRepository.findOneBy({ id: userId });

		if (user != null && user.isHibernated) {
			await this.userService.updateLastActiveDate(user);
		}

		await this.usersRepository.update(userId, {
			lastActiveDate: now,
		});

		this.recentActiveTouchCache.set(userId, now.getTime());
		await this.redisClient.del(getRevokedMarkerKey(userId));
		if (consumeBypass) {
			await this.redisClient.del(getBypassKey(userId));
		}

		this.globalEventService.publishInternalEvent('localUserUpdated', { id: userId });
	}

	@bindThis
	public async onPasswordResetCompleted(userId: MiUser['id']): Promise<void> {
		if (!this.isEnabled()) return;

		const freshUser = await this.usersRepository.findOneBy({ id: userId });
		if (freshUser == null || freshUser.host != null) return;

		const oldToken = freshUser.token;
		const newToken = generateNativeUserToken();
		const now = new Date();

		if (freshUser.isHibernated) {
			await this.userService.updateLastActiveDate(freshUser);
		}

		await this.usersRepository.update(userId, {
			token: newToken,
			lastActiveDate: now,
		});

		this.recentActiveTouchCache.set(userId, now.getTime());
		await Promise.all([
			this.redisClient.del(getRevokedMarkerKey(userId)),
			this.redisClient.del(getBypassKey(userId)),
		]);

		if (oldToken != null) {
			this.globalEventService.publishInternalEvent('userTokenRegenerated', {
				id: userId,
				oldToken,
				newToken,
			});
		}
		this.globalEventService.publishInternalEvent('localUserUpdated', { id: userId });
		this.globalEventService.publishMainStream(userId, 'myTokenRegenerated');
	}

	@bindThis
	public async handleNativeTokenAuth(user: MiLocalUser): Promise<{ revoked: boolean }> {
		if (!this.isEnabled()) {
			return { revoked: false };
		}

		if (user.isSuspended || user.isDeleted || user.isBot) {
			return { revoked: false };
		}

		if (this.recentActiveTouchCache.get(user.id) != null) {
			return { revoked: false };
		}

		const nowMs = Date.now();
		const inactivityDays = this.getInactivityDays();

		// Fast path: lastActiveDate is already within the active window
		if (user.lastActiveDate != null && !isInactiveAt(user.lastActiveDate, inactivityDays, nowMs)) {
			this.recentActiveTouchCache.set(user.id, nowMs);
			this.touchLastActiveDateInBackground(user);
			return { revoked: false };
		}

		// Slow path: run composite evaluation when lastActiveDate is null or stale
		const status = await this.evaluateUserStatus(user, undefined, nowMs);
		if (status.state === 'inactive' && this.config.inactiveLoginProtection.revokeNativeTokens) {
			await this.revokeNativeUserToken(user.id);
			return { revoked: true };
		}

		this.recentActiveTouchCache.set(user.id, nowMs);
		if (status.state === 'active' || status.state === 'exempt') {
			this.touchLastActiveDateInBackground(user);
		}
		return { revoked: false };
	}

	@bindThis
	private touchLastActiveDateInBackground(user: MiLocalUser): void {
		this.userService.updateLastActiveDate(user).catch(err => {
			this.logger.warn(`Failed to touch lastActiveDate for user ${user.id}: ${err}`);
		});
	}

	@bindThis
	public async revokeNativeUserToken(userId: MiUser['id']): Promise<boolean> {
		const freshUser = await this.usersRepository.findOneBy({ id: userId });
		if (freshUser == null || freshUser.host != null) return false;

		const oldToken = freshUser.token;
		const newToken = generateNativeUserToken();

		await this.usersRepository.update(userId, {
			token: newToken,
		});

		this.recentActiveTouchCache.delete(userId);
		await this.redisClient.set(getRevokedMarkerKey(userId), hashTokenMarker(newToken));

		if (oldToken != null) {
			this.globalEventService.publishInternalEvent('userTokenRegenerated', {
				id: userId,
				oldToken,
				newToken,
			});
		}
		this.globalEventService.publishMainStream(userId, 'myTokenRegenerated');
		return true;
	}

	@bindThis
	public async grantAdminBypass(
		user: Pick<MiUser, 'id' | 'username' | 'host'>,
		moderator: { id: MiUser['id'] },
	): Promise<Date> {
		const ttlSec = this.config.inactiveLoginProtection.adminBypassHours * 3600;
		const expiresAt = new Date(Date.now() + ttlSec * 1000);
		const record: StoredBypassRecord = {
			expiresAt: expiresAt.getTime(),
		};

		await this.redisClient.set(getBypassKey(user.id), JSON.stringify(record), 'EX', ttlSec);
		this.recentActiveTouchCache.delete(user.id);

		await this.moderationLogService.log(moderator, 'bypassInactiveLoginLock', {
			userId: user.id,
			userUsername: user.username,
			userHost: user.host,
			expiresAt: expiresAt.toISOString(),
		});

		return expiresAt;
	}

	@bindThis
	public async revokeAdminBypass(
		user: Pick<MiUser, 'id' | 'username' | 'host'>,
		moderator: { id: MiUser['id'] },
	): Promise<void> {
		await this.redisClient.del(getBypassKey(user.id));
		this.recentActiveTouchCache.delete(user.id);

		await this.moderationLogService.log(moderator, 'revokeInactiveLoginLockBypass', {
			userId: user.id,
			userUsername: user.username,
			userHost: user.host,
		});
	}

	@bindThis
	public async cleanupInactiveTokens(nowMs: number = Date.now()): Promise<CleanupInactiveTokensSummary> {
		if (!this.isEnabled()) {
			return {
				enabled: false,
				checkedUsers: 0,
				revokedNativeTokens: 0,
				revokedAccessTokens: 0,
			};
		}

		const inactivityDays = this.getInactivityDays();
		const { revokeNativeTokens, revokeUnusedAccessTokens } = this.config.inactiveLoginProtection;

		if (!revokeNativeTokens && !revokeUnusedAccessTokens) {
			return {
				enabled: true,
				checkedUsers: 0,
				revokedNativeTokens: 0,
				revokedAccessTokens: 0,
			};
		}

		const localUsers = await this.usersRepository.find({
			where: {
				host: IsNull(),
				isSuspended: false,
				isDeleted: false,
				isBot: false,
			},
			select: {
				id: true,
				host: true,
				isSuspended: true,
				isDeleted: true,
				isBot: true,
				lastActiveDate: true,
				token: true,
			},
		});

		let checkedUsers = 0;
		let revokedNativeTokens = 0;
		let revokedAccessTokens = 0;

		for (const user of localUsers) {
			const [isModerator, profile, securityKeyCount] = await Promise.all([
				this.roleService.isModerator(user),
				this.userProfilesRepository.findOne({
					where: { userId: user.id },
					select: { userId: true, twoFactorEnabled: true },
				}),
				this.userSecurityKeysRepository.countBy({ userId: user.id }),
			]);

			if (isModerator || profile?.twoFactorEnabled || securityKeyCount >= 1) {
				continue;
			}

			checkedUsers++;

			const accessTokens = await this.accessTokensRepository.find({
				where: { userId: user.id },
				select: { id: true, lastUsedAt: true },
			});

			const effectiveLastActiveDate = await this.getEffectiveLastActiveDate(user, accessTokens);

			if (revokeUnusedAccessTokens && accessTokens.length > 0) {
				const staleTokenIds: string[] = [];
				for (const token of accessTokens) {
					let tokenDate: Date | null = token.lastUsedAt;
					if (tokenDate == null) {
						try {
							tokenDate = this.idService.parse(token.id).date;
						} catch {
							tokenDate = null;
						}
					}
					if (isInactiveAt(tokenDate, inactivityDays, nowMs)) {
						staleTokenIds.push(token.id);
					}
				}

				if (staleTokenIds.length > 0) {
					await this.accessTokensRepository.delete({ id: In(staleTokenIds) });
					revokedAccessTokens += staleTokenIds.length;
				}
			}

			if (revokeNativeTokens && isInactiveAt(effectiveLastActiveDate, inactivityDays, nowMs)) {
				const bypassExpiresAt = await this.getAdminBypassExpiresAt(user.id, nowMs);
				if (bypassExpiresAt != null) {
					continue;
				}

				const currentMarker = user.token != null ? hashTokenMarker(user.token) : null;
				const storedMarker = await this.redisClient.get(getRevokedMarkerKey(user.id));
				if (currentMarker != null && storedMarker === currentMarker) {
					continue;
				}

				const revoked = await this.revokeNativeUserToken(user.id);
				if (revoked) {
					revokedNativeTokens++;
				}
			}
		}

		this.logger.info(
			`Inactive token cleanup completed: checkedUsers=${checkedUsers}, revokedNativeTokens=${revokedNativeTokens}, revokedAccessTokens=${revokedAccessTokens}`,
		);

		return {
			enabled: true,
			checkedUsers,
			revokedNativeTokens,
			revokedAccessTokens,
		};
	}

	@bindThis
	public dispose(): void {
		this.recentActiveTouchCache.dispose();
	}

	@bindThis
	public onApplicationShutdown(): void {
		this.dispose();
	}
}
