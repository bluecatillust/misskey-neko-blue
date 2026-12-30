/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import ms from 'ms';
import { Injectable } from '@nestjs/common';
import { Endpoint } from '@/server/api/endpoint-base.js';
import { PortfolioService } from '@/core/PortfolioService.js';

export const meta = {
	tags: ['account', 'notes'],

	requireCredential: true,
	secure: true,

	limit: {
		duration: ms('5min'),
		max: 10,
	},

	description: 'Import eligible past image/video notes into the current user\'s portfolio.',

	res: {
		type: 'object',
		optional: false, nullable: false,
		properties: {
			imported: {
				type: 'integer',
				optional: false, nullable: false,
			},
			skippedExisting: {
				type: 'integer',
				optional: false, nullable: false,
			},
			scannedNotes: {
				type: 'integer',
				optional: false, nullable: false,
			},
		},
	},
} as const;

export const paramDef = {
	type: 'object',
	properties: {
		sinceDate: { type: 'integer', minimum: 0 },
		untilDate: { type: 'integer', minimum: 0 },
		limit: { type: 'integer', minimum: 1, maximum: 500, default: 200 },
	},
	required: [],
} as const;

@Injectable()
export default class extends Endpoint<typeof meta, typeof paramDef> { // eslint-disable-line import/no-default-export
	constructor(
		private portfolioService: PortfolioService,
	) {
		super(meta, paramDef, async (ps, me) => {
			return await this.portfolioService.importFromPastNotes(me.id, {
				sinceDate: ps.sinceDate,
				untilDate: ps.untilDate,
				limit: ps.limit,
			});
		});
	}
}
