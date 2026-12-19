/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
	INACTIVE_LOGIN_OTP_MAX_ATTEMPTS,
	INACTIVE_LOGIN_OTP_MAX_SENDS_PER_HOUR,
	InactiveLoginProtectionService,
	generateSixDigitOtp,
	hashInactiveOtp,
	isInactiveAt,
	isValidChallengeId,
	maskEmailAddress,
	normalizeOtpInput,
	resolveEffectiveLastActiveDate,
	verifyInactiveOtpHash,
} from '@/core/InactiveLoginProtectionService.js';
import { resolveInactiveLoginProtectionConfig } from '@/config.js';
import type { Config } from '@/config.js';
import type {
	AccessTokensRepository,
	MiMeta,
	MiUser,
	SigninsRepository,
	UserProfilesRepository,
	UserSecurityKeysRepository,
	UsersRepository,
} from '@/models/_.js';
import type { MiLocalUser } from '@/models/User.js';

function createMockRedis() {
	const store = new Map<string, { value: string; expiresAt: number | null }>();

	const readEntry = (key: string) => {
		const entry = store.get(key);
		if (!entry) return null;
		if (entry.expiresAt != null && entry.expiresAt <= Date.now()) {
			store.delete(key);
			return null;
		}
		return entry;
	};

	return {
		store,
		get: vi.fn(async (key: string) => readEntry(key)?.value ?? null),
		set: vi.fn(async (key: string, value: string, mode?: string, ttlSec?: number) => {
			const expiresAt = mode === 'EX' && typeof ttlSec === 'number' ? Date.now() + ttlSec * 1000 : null;
			store.set(key, { value, expiresAt });
			return 'OK';
		}),
		del: vi.fn(async (key: string) => (store.delete(key) ? 1 : 0)),
		incr: vi.fn(async (key: string) => {
			const current = readEntry(key);
			const next = (current ? Number.parseInt(current.value, 10) : 0) + 1;
			store.set(key, { value: String(next), expiresAt: current?.expiresAt ?? null });
			return next;
		}),
		expire: vi.fn(async (key: string, ttlSec: number) => {
			const current = readEntry(key);
			if (!current) return 0;
			current.expiresAt = Date.now() + ttlSec * 1000;
			return 1;
		}),
		ttl: vi.fn(async (key: string) => {
			const current = readEntry(key);
			if (!current) return -2;
			if (current.expiresAt == null) return -1;
			return Math.max(1, Math.ceil((current.expiresAt - Date.now()) / 1000));
		}),
	};
}

describe('InactiveLoginProtectionService helpers', () => {
	test('resolves effective last active date from latest available timestamp', () => {
		const created = new Date('2026-01-01T00:00:00.000Z');
		const lastActive = new Date('2026-02-01T00:00:00.000Z');
		const signin = new Date('2026-05-01T00:00:00.000Z');
		const token = new Date('2026-04-01T00:00:00.000Z');

		expect(resolveEffectiveLastActiveDate({
			lastActiveDate: lastActive,
			latestSigninDate: signin,
			latestAccessTokenDate: token,
			createdAt: created,
		})?.toISOString()).toBe(signin.toISOString());

		expect(resolveEffectiveLastActiveDate({
			lastActiveDate: null,
			latestSigninDate: null,
			latestAccessTokenDate: null,
			createdAt: created,
		})?.toISOString()).toBe(created.toISOString());
	});

	test('defaults inactivityDays to 30 and validates bounds', () => {
		expect(resolveInactiveLoginProtectionConfig(undefined)).toEqual({
			enabled: false,
			inactivityDays: 30,
			revokeNativeTokens: true,
			revokeUnusedAccessTokens: true,
			otpTtlMinutes: 10,
			adminBypassHours: 24,
		});
		expect(resolveInactiveLoginProtectionConfig({ enabled: true, inactivityDays: 60 }).inactivityDays).toBe(60);
		expect(() => resolveInactiveLoginProtectionConfig({ inactivityDays: 0 })).toThrow();
	});

	test('checks 30-day inactivity boundary accurately', () => {
		const now = new Date('2026-12-19T00:00:00.000Z').getTime();
		const dayMs = 24 * 60 * 60 * 1000;
		expect(isInactiveAt(new Date(now - 30 * dayMs + 1000), 30, now)).toBe(false);
		expect(isInactiveAt(new Date(now - 30 * dayMs - 1000), 30, now)).toBe(true);
		expect(isInactiveAt(null, 30, now)).toBe(false);
	});

	test('normalizes OTP input and verifies hashes safely', () => {
		const otp = generateSixDigitOtp();
		expect(otp).toMatch(/^[0-9]{6}$/);
		expect(normalizeOtpInput('１２３-４５６ ')).toBe('123456');
		const cid = 'a'.repeat(48);
		expect(isValidChallengeId(cid)).toBe(true);
		expect(isValidChallengeId('invalid')).toBe(false);
		const hash = hashInactiveOtp(cid, '123456');
		expect(verifyInactiveOtpHash(cid, '123456', hash)).toBe(true);
		expect(verifyInactiveOtpHash(cid, '000000', hash)).toBe(false);
	});

	test('masks email addresses without exposing full local part', () => {
		expect(maskEmailAddress('alice@example.com')).toBe('a***e@example.com');
		expect(maskEmailAddress('ab@example.com')).toBe('a*@example.com');
		expect(maskEmailAddress('a@example.com')).toBe('*@example.com');
	});
});

describe('InactiveLoginProtectionService', () => {
	const nowMs = new Date('2026-11-29T00:00:00.000Z').getTime();
	const dayMs = 24 * 60 * 60 * 1000;

	let redis: ReturnType<typeof createMockRedis>;
	let config: Config;
	let meta: MiMeta;
	let usersRepository: {
		find: ReturnType<typeof vi.fn>;
		findOneBy: ReturnType<typeof vi.fn>;
		update: ReturnType<typeof vi.fn>;
	};
	let userProfilesRepository: {
		findOne: ReturnType<typeof vi.fn>;
	};
	let userSecurityKeysRepository: {
		countBy: ReturnType<typeof vi.fn>;
	};
	let signinsRepository: {
		findOne: ReturnType<typeof vi.fn>;
	};
	let accessTokensRepository: {
		find: ReturnType<typeof vi.fn>;
		delete: ReturnType<typeof vi.fn>;
	};
	let idService: {
		parse: ReturnType<typeof vi.fn>;
	};
	let roleService: {
		isModerator: ReturnType<typeof vi.fn>;
	};
	let emailService: {
		sendEmail: ReturnType<typeof vi.fn>;
	};
	let globalEventService: {
		publishInternalEvent: ReturnType<typeof vi.fn>;
		publishMainStream: ReturnType<typeof vi.fn>;
	};
	let moderationLogService: {
		log: ReturnType<typeof vi.fn>;
	};
	let userService: {
		updateLastActiveDate: ReturnType<typeof vi.fn>;
	};
	let service: InactiveLoginProtectionService;

	beforeEach(() => {
		redis = createMockRedis();
		config = {
			host: 'neko.blue',
			inactiveLoginProtection: {
				enabled: true,
				inactivityDays: 30,
				revokeNativeTokens: true,
				revokeUnusedAccessTokens: true,
				otpTtlMinutes: 10,
				adminBypassHours: 24,
			},
		} as unknown as Config;
		meta = {
			name: 'neko.blue',
			enableEmail: true,
		} as unknown as MiMeta;
		usersRepository = {
			find: vi.fn().mockResolvedValue([]),
			findOneBy: vi.fn().mockResolvedValue(null),
			update: vi.fn().mockResolvedValue({}),
		};
		userProfilesRepository = {
			findOne: vi.fn().mockResolvedValue({
				userId: 'user-1',
				twoFactorEnabled: false,
				email: 'alice@example.com',
				emailVerified: true,
			}),
		};
		userSecurityKeysRepository = {
			countBy: vi.fn().mockResolvedValue(0),
		};
		signinsRepository = {
			findOne: vi.fn().mockResolvedValue(null),
		};
		accessTokensRepository = {
			find: vi.fn().mockResolvedValue([]),
			delete: vi.fn().mockResolvedValue({}),
		};
		idService = {
			parse: vi.fn((id: string) => ({
				date: new Date(id.startsWith('recent') ? nowMs - 10 * dayMs : nowMs - 150 * dayMs),
			})),
		};
		roleService = {
			isModerator: vi.fn().mockResolvedValue(false),
		};
		emailService = {
			sendEmail: vi.fn().mockResolvedValue(undefined),
		};
		globalEventService = {
			publishInternalEvent: vi.fn(),
			publishMainStream: vi.fn(),
		};
		moderationLogService = {
			log: vi.fn().mockResolvedValue(undefined),
		};
		userService = {
			updateLastActiveDate: vi.fn().mockResolvedValue(undefined),
		};

		service = new InactiveLoginProtectionService(
			config,
			meta,
			redis as any,
			usersRepository as unknown as UsersRepository,
			userProfilesRepository as unknown as UserProfilesRepository,
			userSecurityKeysRepository as unknown as UserSecurityKeysRepository,
			signinsRepository as unknown as SigninsRepository,
			accessTokensRepository as unknown as AccessTokensRepository,
			idService as any,
			roleService as any,
			emailService as any,
			globalEventService as any,
			moderationLogService as any,
			userService as any,
			{ getLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }) } as any,
		);
	});

	test('exempts moderators, bots, and MFA users', async () => {
		const baseUser = {
			id: 'old-user',
			host: null,
			isSuspended: false,
			isDeleted: false,
			isBot: false,
			lastActiveDate: new Date(nowMs - 120 * dayMs),
		};

		const botStatus = await service.evaluateUserStatus({ ...baseUser, isBot: true }, undefined, nowMs);
		expect(botStatus.state).toBe('exempt');
		expect(botStatus.exemptReason).toBe('bot');

		roleService.isModerator.mockResolvedValueOnce(true);
		const modStatus = await service.evaluateUserStatus(baseUser, undefined, nowMs);
		expect(modStatus.state).toBe('exempt');
		expect(modStatus.exemptReason).toBe('moderator');

		const mfaStatus = await service.evaluateUserStatus(
			baseUser,
			{ twoFactorEnabled: true, email: 'a@example.com', emailVerified: true },
			nowMs,
		);
		expect(mfaStatus.state).toBe('exempt');
		expect(mfaStatus.exemptReason).toBe('mfa');
	});

	test('treats user as active if composite timestamps include recent signin or token use', async () => {
		const user = {
			id: 'old-user',
			host: null,
			isSuspended: false,
			isDeleted: false,
			isBot: false,
			lastActiveDate: new Date(nowMs - 120 * dayMs),
		};

		signinsRepository.findOne.mockResolvedValueOnce({ id: 'recent-signin' });
		const status = await service.evaluateUserStatus(user, undefined, nowMs);
		expect(status.state).toBe('active');
	});

	test('issues and verifies OTP challenge, enforces attempt limits and cooldown', async () => {
		let sentCode = '';
		emailService.sendEmail.mockImplementationOnce(async (_to: string, _subj: string, _html: string, text: string) => {
			const match = text.match(/確認コード:\s*([0-9]{6})/);
			sentCode = match ? match[1] : '';
		});

		const issued = await service.issueEmailOtpChallenge(
			{ id: 'user-1', username: 'alice' },
			{ email: 'alice@example.com', emailVerified: true },
		);
		expect(issued.ok).toBe(true);
		if (!issued.ok) return;
		expect(sentCode).toMatch(/^[0-9]{6}$/);
		expect(issued.maskedEmail).toBe('a***e@example.com');

		// Immediate second send is blocked by cooldown
		const second = await service.issueEmailOtpChallenge(
			{ id: 'user-1', username: 'alice' },
			{ email: 'alice@example.com', emailVerified: true },
		);
		expect(second).toEqual({ ok: false, reason: 'cooldown' });

		// Wrong user cannot verify
		const wrongUser = await service.verifyEmailOtpChallenge('other-user', issued.challengeId, sentCode);
		expect(wrongUser).toEqual({ ok: false, reason: 'expired_or_invalid' });

		// Wrong code increments attempt count
		const wrongCode = await service.verifyEmailOtpChallenge('user-1', issued.challengeId, '000000');
		expect(wrongCode).toEqual({ ok: false, reason: 'invalid_code' });

		// Correct code succeeds once and updates lastActiveDate
		usersRepository.findOneBy.mockResolvedValueOnce({ id: 'user-1', isHibernated: false });
		const verified = await service.verifyEmailOtpChallenge('user-1', issued.challengeId, sentCode);
		expect(verified).toEqual({ ok: true });
		expect(usersRepository.update).toHaveBeenCalledWith('user-1', expect.objectContaining({ lastActiveDate: expect.any(Date) }));

		// Replay fails
		const replay = await service.verifyEmailOtpChallenge('user-1', issued.challengeId, sentCode);
		expect(replay).toEqual({ ok: false, reason: 'expired_or_invalid' });
	});

	test('invalidates OTP challenge after maximum failed attempts and enforces hourly send cap', async () => {
		const issued = await service.issueEmailOtpChallenge(
			{ id: 'user-2', username: 'bob' },
			{ email: 'bob@example.com', emailVerified: true },
		);
		expect(issued.ok).toBe(true);
		if (!issued.ok) return;

		for (let i = 0; i < INACTIVE_LOGIN_OTP_MAX_ATTEMPTS - 1; i++) {
			const res = await service.verifyEmailOtpChallenge('user-2', issued.challengeId, '999999');
			expect(res).toEqual({ ok: false, reason: 'invalid_code' });
		}
		const finalRes = await service.verifyEmailOtpChallenge('user-2', issued.challengeId, '999999');
		expect(finalRes).toEqual({ ok: false, reason: 'too_many_attempts' });

		// Hourly cap check
		await redis.del('inactiveLoginProtection:cooldown:user-2');
		await redis.set('inactiveLoginProtection:sendCount:user-2', String(INACTIVE_LOGIN_OTP_MAX_SENDS_PER_HOUR), 'EX', 3600);
		const capped = await service.issueEmailOtpChallenge(
			{ id: 'user-2', username: 'bob' },
			{ email: 'bob@example.com', emailVerified: true },
		);
		expect(capped).toEqual({ ok: false, reason: 'rate_limited' });
	});

	test('grants and revokes admin bypass with moderation logs', async () => {
		const target = { id: 'old-user', username: 'charlie', host: null };
		const mod = { id: 'mod-1' };

		const expiresAt = await service.grantAdminBypass(target, mod);
		expect(expiresAt.getTime()).toBeGreaterThan(Date.now());
		expect(moderationLogService.log).toHaveBeenCalledWith(mod, 'bypassInactiveLoginLock', expect.objectContaining({
			userId: 'old-user',
			userUsername: 'charlie',
		}));

		const bypassedStatus = await service.evaluateUserStatus({
			id: 'old-user',
			host: null,
			isSuspended: false,
			isDeleted: false,
			isBot: false,
			lastActiveDate: new Date(nowMs - 120 * dayMs),
		}, undefined, nowMs);
		expect(bypassedStatus.state).toBe('bypassed');

		await service.revokeAdminBypass(target, mod);
		expect(moderationLogService.log).toHaveBeenCalledWith(mod, 'revokeInactiveLoginLockBypass', expect.objectContaining({
			userId: 'old-user',
		}));

		const lockedAgain = await service.evaluateUserStatus({
			id: 'old-user',
			host: null,
			isSuspended: false,
			isDeleted: false,
			isBot: false,
			lastActiveDate: new Date(nowMs - 120 * dayMs),
		}, undefined, nowMs);
		expect(lockedAgain.state).toBe('inactive');
	});

	test('revokes stale native tokens on demand and cleans up unused access tokens in batch', async () => {
		const staleUser = {
			id: 'old-user',
			host: null,
			uri: null,
			isSuspended: false,
			isDeleted: false,
			isBot: false,
			lastActiveDate: new Date(nowMs - 120 * dayMs),
			token: '0123456789abcdef',
		} as unknown as MiLocalUser;

		usersRepository.findOneBy.mockResolvedValueOnce(staleUser);
		const authResult = await service.handleNativeTokenAuth(staleUser);
		expect(authResult.revoked).toBe(true);
		expect(globalEventService.publishInternalEvent).toHaveBeenCalledWith('userTokenRegenerated', expect.objectContaining({
			id: 'old-user',
			oldToken: '0123456789abcdef',
		}));

		// Batch cleanup removes only 30d+ unused access tokens and avoids re-revoking already-revoked native token
		const activeUser = {
			id: 'recent-user',
			host: null,
			isSuspended: false,
			isDeleted: false,
			isBot: false,
			lastActiveDate: new Date(nowMs - 5 * dayMs),
			token: 'fedcba9876543210',
		} as unknown as MiUser;

		const freshInactiveUser = {
			id: 'old-user-2',
			host: null,
			isSuspended: false,
			isDeleted: false,
			isBot: false,
			lastActiveDate: new Date(nowMs - 45 * dayMs),
			token: 'aaaaaaaaaaaaaaaa',
		} as unknown as MiUser;

		usersRepository.find.mockResolvedValueOnce([activeUser, freshInactiveUser]);
		userProfilesRepository.findOne
			.mockResolvedValueOnce({ userId: 'recent-user', twoFactorEnabled: false })
			.mockResolvedValueOnce({ userId: 'old-user-2', twoFactorEnabled: false });
		accessTokensRepository.find
			.mockResolvedValueOnce([
				{ id: 'recent-tok', lastUsedAt: new Date(nowMs - 2 * dayMs) },
				{ id: 'old-tok', lastUsedAt: new Date(nowMs - 40 * dayMs) },
			])
			.mockResolvedValueOnce([]);
		usersRepository.findOneBy.mockResolvedValueOnce(freshInactiveUser);

		const summary = await service.cleanupInactiveTokens(nowMs);
		expect(summary).toEqual({
			enabled: true,
			checkedUsers: 2,
			revokedNativeTokens: 1,
			revokedAccessTokens: 1,
		});
		expect(accessTokensRepository.delete).toHaveBeenCalledTimes(1);
	});
});
