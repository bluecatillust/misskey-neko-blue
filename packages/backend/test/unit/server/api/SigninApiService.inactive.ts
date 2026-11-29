/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import bcrypt from 'bcryptjs';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { SigninApiService } from '@/server/api/SigninApiService.js';
import { INACTIVE_LOGIN_ERROR_IDS } from '@/core/InactiveLoginProtectionService.js';

describe('SigninApiService inactive login protection flow', () => {
	let passwordHash: string;
	let usersRepository: { findOneBy: ReturnType<typeof vi.fn> };
	let userProfilesRepository: { findOneByOrFail: ReturnType<typeof vi.fn> };
	let userSecurityKeysRepository: { countBy: ReturnType<typeof vi.fn> };
	let signinsRepository: { insert: ReturnType<typeof vi.fn> };
	let signinService: { signin: ReturnType<typeof vi.fn> };
	let inactiveLoginProtectionService: {
		evaluateUserStatus: ReturnType<typeof vi.fn>;
		issueEmailOtpChallenge: ReturnType<typeof vi.fn>;
		verifyEmailOtpChallenge: ReturnType<typeof vi.fn>;
		consumeAdminBypassAndMarkActive: ReturnType<typeof vi.fn>;
	};
	let service: SigninApiService;

	const makeReply = () => {
		const reply = {
			statusCode: 200,
			header: vi.fn(),
			code: vi.fn((status: number) => {
				reply.statusCode = status;
				return reply;
			}),
		};
		return reply;
	};

	const makeRequest = (body: Record<string, unknown>) => ({
		body,
		ip: '203.0.113.10',
		headers: {},
	});

	beforeEach(async () => {
		passwordHash = await bcrypt.hash('correct-password', 4);
		usersRepository = {
			findOneBy: vi.fn().mockResolvedValue({
				id: 'user-1',
				username: 'alice',
				host: null,
				isSuspended: false,
				isDeleted: false,
				token: '0123456789abcdef',
			}),
		};
		userProfilesRepository = {
			findOneByOrFail: vi.fn().mockResolvedValue({
				userId: 'user-1',
				password: passwordHash,
				twoFactorEnabled: false,
				email: 'alice@example.com',
				emailVerified: true,
			}),
		};
		userSecurityKeysRepository = {
			countBy: vi.fn().mockResolvedValue(0),
		};
		signinsRepository = {
			insert: vi.fn().mockResolvedValue({}),
		};
		signinService = {
			signin: vi.fn((_req, reply, user) => {
				reply.code(200);
				return { finished: true, id: user.id, i: user.token };
			}),
		};
		inactiveLoginProtectionService = {
			evaluateUserStatus: vi.fn(),
			issueEmailOtpChallenge: vi.fn(),
			verifyEmailOtpChallenge: vi.fn(),
			consumeAdminBypassAndMarkActive: vi.fn().mockResolvedValue(undefined),
		};

		service = new SigninApiService(
			{ url: 'https://neko.blue', enableIpRateLimit: false } as any,
			{} as any,
			usersRepository as any,
			userProfilesRepository as any,
			userSecurityKeysRepository as any,
			signinsRepository as any,
			{ getLogger: () => ({ warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() }) } as any,
			{ gen: () => 'signin-id-1' } as any,
			{ limit: vi.fn().mockResolvedValue(null) } as any,
			signinService as any,
			{} as any,
			{} as any,
			{} as any,
			inactiveLoginProtectionService as any,
		);
	});

	test('does not issue OTP when password is wrong', async () => {
		const reply = makeReply();
		const res = await service.signin(makeRequest({ username: 'alice', password: 'wrong-password' }) as any, reply as any);
		expect(reply.statusCode).toBe(403);
		expect(res).toEqual({ error: { id: '932c904e-9460-45b7-9ce6-7ed33be7eb2c' } });
		expect(inactiveLoginProtectionService.evaluateUserStatus).not.toHaveBeenCalled();
		expect(inactiveLoginProtectionService.issueEmailOtpChallenge).not.toHaveBeenCalled();
	});

	test('requires email OTP after password match for inactive verified user', async () => {
		inactiveLoginProtectionService.evaluateUserStatus.mockResolvedValueOnce({
			enabled: true,
			inactivityDays: 90,
			state: 'inactive',
			exemptReason: null,
			effectiveLastActiveDate: new Date('2026-01-01T00:00:00.000Z'),
			bypassExpiresAt: null,
			emailVerified: true,
		});
		inactiveLoginProtectionService.issueEmailOtpChallenge.mockResolvedValueOnce({
			ok: true,
			challengeId: 'a'.repeat(48),
			maskedEmail: 'a***e@example.com',
			expiresInMinutes: 10,
		});

		const reply = makeReply();
		const res = await service.signin(makeRequest({ username: 'alice', password: 'correct-password' }) as any, reply as any);
		expect(reply.statusCode).toBe(200);
		expect(res).toEqual({
			finished: false,
			next: 'emailOtp',
			challengeId: 'a'.repeat(48),
			maskedEmail: 'a***e@example.com',
			expiresInMinutes: 10,
		});
		expect(signinService.signin).not.toHaveBeenCalled();
	});

	test('blocks inactive user without verified email', async () => {
		inactiveLoginProtectionService.evaluateUserStatus.mockResolvedValueOnce({
			enabled: true,
			inactivityDays: 90,
			state: 'inactive',
			exemptReason: null,
			effectiveLastActiveDate: new Date('2026-01-01T00:00:00.000Z'),
			bypassExpiresAt: null,
			emailVerified: false,
		});

		const reply = makeReply();
		const res = await service.signin(makeRequest({ username: 'alice', password: 'correct-password' }) as any, reply as any);
		expect(reply.statusCode).toBe(403);
		expect(res).toEqual({ error: { id: INACTIVE_LOGIN_ERROR_IDS.emailUnverified } });
		expect(inactiveLoginProtectionService.issueEmailOtpChallenge).not.toHaveBeenCalled();
	});

	test('completes signin when valid email OTP is submitted', async () => {
		inactiveLoginProtectionService.verifyEmailOtpChallenge.mockResolvedValueOnce({ ok: true });

		const reply = makeReply();
		const res = await service.signin(makeRequest({
			username: 'alice',
			inactiveChallengeId: 'a'.repeat(48),
			emailOtp: '123456',
		}) as any, reply as any);

		expect(reply.statusCode).toBe(200);
		expect(res).toEqual({ finished: true, id: 'user-1', i: '0123456789abcdef' });
		expect(signinService.signin).toHaveBeenCalledTimes(1);
	});

	test('allows bypassed inactive user to sign in and consumes bypass', async () => {
		inactiveLoginProtectionService.evaluateUserStatus.mockResolvedValueOnce({
			enabled: true,
			inactivityDays: 90,
			state: 'bypassed',
			exemptReason: null,
			effectiveLastActiveDate: new Date('2026-01-01T00:00:00.000Z'),
			bypassExpiresAt: new Date('2026-12-01T00:00:00.000Z'),
			emailVerified: false,
		});

		const reply = makeReply();
		const res = await service.signin(makeRequest({ username: 'alice', password: 'correct-password' }) as any, reply as any);
		expect(reply.statusCode).toBe(200);
		expect(res).toEqual({ finished: true, id: 'user-1', i: '0123456789abcdef' });
		expect(inactiveLoginProtectionService.consumeAdminBypassAndMarkActive).toHaveBeenCalledWith('user-1');
	});
});
