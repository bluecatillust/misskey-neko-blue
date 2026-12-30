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

	description: 'Get up to 5 recently used deduplicated portfolio tags for the current user.',

	res: {
		type: 'array',
		optional: false, nullable: false,
		items: {
			type: 'string',
			optional: false, nullable: false,
		},
	},
} as const;

export const paramDef = {
	type: 'object',
	properties: {
		limit: { type: 'integer', minimum: 1, maximum: 20, default: 5 },
	},
	required: [],
} as const;

@Injectable()
export default class extends Endpoint<typeof meta, typeof paramDef> { // eslint-disable-line import/no-default-export
	constructor(
		private portfolioService: PortfolioService,
	) {
		super(meta, paramDef, async (ps, me) => {
			return await this.portfolioService.getRecentTags(me.id, ps.limit);
		});
	}
}
