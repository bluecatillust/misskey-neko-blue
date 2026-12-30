/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Injectable } from '@nestjs/common';
import { Endpoint } from '@/server/api/endpoint-base.js';
import { PortfolioService } from '@/core/PortfolioService.js';

export const meta = {
	tags: ['account'],

	requireCredential: true,
	secure: true,

	description: 'Remove one or more items from the current user\'s portfolio without deleting Drive files or notes.',

	res: {
		type: 'object',
		optional: false, nullable: false,
		properties: {
			deletedCount: {
				type: 'integer',
				optional: false, nullable: false,
			},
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
	},
	required: ['itemIds'],
} as const;

@Injectable()
export default class extends Endpoint<typeof meta, typeof paramDef> { // eslint-disable-line import/no-default-export
	constructor(
		private portfolioService: PortfolioService,
	) {
		super(meta, paramDef, async (ps, me) => {
			return await this.portfolioService.deleteItems(me.id, ps.itemIds);
		});
	}
}
