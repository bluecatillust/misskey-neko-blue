/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Inject, Injectable } from '@nestjs/common';
import { Endpoint } from '@/server/api/endpoint-base.js';
import { ApiError } from '@/server/api/error.js';
import type { UsersRepository } from '@/models/_.js';
import { DI } from '@/di-symbols.js';
import { RoleService } from '@/core/RoleService.js';
import { InactiveLoginProtectionService } from '@/core/InactiveLoginProtectionService.js';

export const meta = {
	tags: ['admin'],

	requireCredential: true,
	requireModerator: true,
	kind: 'write:admin:account',

	errors: {
		noSuchUser: {
			message: 'No such user.',
			code: 'NO_SUCH_USER',
			id: '2505ec97-31f5-4c0f-9a4a-6c5f5a07d101',
		},
		notLocalUser: {
			message: 'Target user must be a local user.',
			code: 'NOT_LOCAL_USER',
			id: '2505ec97-31f5-4c0f-9a4a-6c5f5a07d102',
		},
		accessDenied: {
			message: 'Access denied.',
			code: 'ACCESS_DENIED',
			id: '2505ec97-31f5-4c0f-9a4a-6c5f5a07d103',
		},
	},

	res: {
		type: 'object',
		optional: false, nullable: false,
		properties: {
			bypassExpiresAt: {
				type: 'string',
				format: 'date-time',
				optional: false, nullable: true,
			},
		},
	},
} as const;

export const paramDef = {
	type: 'object',
	properties: {
		userId: { type: 'string', format: 'misskey:id' },
		bypass: { type: 'boolean' },
	},
	required: ['userId', 'bypass'],
} as const;

@Injectable()
export default class extends Endpoint<typeof meta, typeof paramDef> { // eslint-disable-line import/no-default-export
	constructor(
		@Inject(DI.usersRepository)
		private usersRepository: UsersRepository,

		private roleService: RoleService,
		private inactiveLoginProtectionService: InactiveLoginProtectionService,
	) {
		super(meta, paramDef, async (ps, me) => {
			const user = await this.usersRepository.findOneBy({ id: ps.userId });

			if (user == null) {
				throw new ApiError(meta.errors.noSuchUser);
			}

			if (user.host != null) {
				throw new ApiError(meta.errors.notLocalUser);
			}

			if (!await this.roleService.isAdministrator(me) && await this.roleService.isAdministrator(user)) {
				throw new ApiError(meta.errors.accessDenied);
			}

			if (ps.bypass) {
				const expiresAt = await this.inactiveLoginProtectionService.grantAdminBypass(user, me);
				return {
					bypassExpiresAt: expiresAt.toISOString(),
				};
			} else {
				await this.inactiveLoginProtectionService.revokeAdminBypass(user, me);
				return {
					bypassExpiresAt: null,
				};
			}
		});
	}
}
