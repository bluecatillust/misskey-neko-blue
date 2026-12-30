/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Injectable } from '@nestjs/common';
import { Endpoint } from '@/server/api/endpoint-base.js';
import { PortfolioService } from '@/core/PortfolioService.js';
import { portfolioItemResSchema } from '@/misc/portfolio-schema.js';
import { ApiError } from '../../../error.js';

export const meta = {
	tags: ['account'],

	requireCredential: true,
	secure: true,

	description: 'Update visibility, pinning, or tags for one or more portfolio items.',

	res: {
		type: 'object',
		optional: false, nullable: false,
		properties: {
			items: {
				type: 'array',
				optional: false, nullable: false,
				items: portfolioItemResSchema,
			},
		},
	},

	errors: {
		pinnedLimitExceeded: {
			message: 'You can pin up to 8 portfolio items.',
			code: 'PORTFOLIO_PINNED_LIMIT_EXCEEDED',
			id: '2409f4e7-22cf-4906-bf54-8364a8be7a3d',
		},
	},
} as const;

export const paramDef = {
	type: 'object',
	properties: {
		itemIds: {
			type: 'array',
			minItems: 1,
			maxItems: 100,
			uniqueItems: true,
			items: { type: 'string', format: 'misskey:id' },
		},
		isHidden: { type: 'boolean' },
		isPinned: { type: 'boolean' },
		tags: {
			type: 'array',
			maxItems: 20,
			items: { type: 'string', minLength: 1, maxLength: 64 },
		},
		addTags: {
			type: 'array',
			maxItems: 20,
			items: { type: 'string', minLength: 1, maxLength: 64 },
		},
		removeTags: {
			type: 'array',
			maxItems: 20,
			items: { type: 'string', minLength: 1, maxLength: 64 },
		},
	},
	required: ['itemIds'],
} as const;

@Injectable()
export default class extends Endpoint<typeof meta, typeof paramDef> { // eslint-disable-line import/no-default-export
	constructor(
		private portfolioService: PortfolioService,
	) {
		super(meta, paramDef, async (ps, me) => {
			const res = await this.portfolioService.updateItems(me.id, ps.itemIds, {
				isHidden: ps.isHidden,
				isPinned: ps.isPinned,
				tags: ps.tags,
				addTags: ps.addTags,
				removeTags: ps.removeTags,
			});

			if (res.pinnedLimitExceeded) {
				throw new ApiError(meta.errors.pinnedLimitExceeded);
			}

			return { items: res.updatedItems };
		});
	}
}
