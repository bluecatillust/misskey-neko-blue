/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Inject, Injectable } from '@nestjs/common';
import type { UsersRepository } from '@/models/_.js';
import { Endpoint } from '@/server/api/endpoint-base.js';
import { DI } from '@/di-symbols.js';
import { PortfolioService } from '@/core/PortfolioService.js';
import { portfolioItemResSchema } from '@/misc/portfolio-schema.js';
import { ApiError } from '../../../error.js';

export const meta = {
	tags: ['users'],

	requireCredential: false,

	description: 'Get portfolio items for a local user.',

	res: {
		type: 'object',
		optional: false, nullable: false,
		properties: {
			items: {
				type: 'array',
				optional: false, nullable: false,
				items: portfolioItemResSchema,
			},
			totalCount: {
				type: 'integer',
				optional: false, nullable: false,
			},
			untaggedCount: {
				type: 'integer',
				optional: false, nullable: false,
			},
		},
	},

	errors: {
		noSuchUser: {
			message: 'No such user.',
			code: 'NO_SUCH_USER',
			id: '2409f4e7-22cf-4906-bf54-8364a8be7a3b',
		},
	},
} as const;

export const paramDef = {
	type: 'object',
	properties: {
		userId: { type: 'string', format: 'misskey:id' },
		tags: {
			type: 'array',
			maxItems: 20,
			items: { type: 'string', minLength: 1, maxLength: 64 },
		},
		untaggedOnly: { type: 'boolean', default: false },
		sort: { type: 'string', enum: ['newest', 'oldest', 'reactions'], default: 'newest' },
		pinnedOnly: { type: 'boolean', default: false },
		includeHidden: { type: 'boolean', default: false },
		limit: { type: 'integer', minimum: 1, maximum: 100, default: 30 },
		offset: { type: 'integer', minimum: 0, default: 0 },
	},
	required: ['userId'],
} as const;

@Injectable()
export default class extends Endpoint<typeof meta, typeof paramDef> { // eslint-disable-line import/no-default-export
	constructor(
		@Inject(DI.usersRepository)
		private usersRepository: UsersRepository,

		private portfolioService: PortfolioService,
	) {
		super(meta, paramDef, async (ps, me) => {
			const user = await this.usersRepository.findOneBy({ id: ps.userId });
			if (user == null) {
				throw new ApiError(meta.errors.noSuchUser);
			}

			return await this.portfolioService.getItems(user, me ?? null, {
				tags: ps.tags,
				untaggedOnly: ps.untaggedOnly,
				sort: ps.sort,
				pinnedOnly: ps.pinnedOnly,
				includeHidden: ps.includeHidden,
				limit: ps.limit,
				offset: ps.offset,
			});
		});
	}
}
