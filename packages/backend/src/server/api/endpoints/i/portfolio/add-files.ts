/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Injectable } from '@nestjs/common';
import { Endpoint } from '@/server/api/endpoint-base.js';
import { PortfolioService } from '@/core/PortfolioService.js';
import { portfolioItemResSchema } from '@/misc/portfolio-schema.js';

export const meta = {
	tags: ['account', 'drive'],

	requireCredential: true,
	secure: true,

	description: 'Add Drive image/video files directly to the current user\'s portfolio.',

	res: {
		type: 'object',
		optional: false, nullable: false,
		properties: {
			added: {
				type: 'integer',
				optional: false, nullable: false,
			},
			updated: {
				type: 'integer',
				optional: false, nullable: false,
			},
			skipped: {
				type: 'integer',
				optional: false, nullable: false,
			},
			items: {
				type: 'array',
				optional: false, nullable: false,
				items: portfolioItemResSchema,
			},
		},
	},
} as const;

export const paramDef = {
	type: 'object',
	properties: {
		fileIds: {
			type: 'array',
			minItems: 1,
			maxItems: 50,
			uniqueItems: true,
			items: { type: 'string', format: 'misskey:id' },
		},
		tags: {
			type: 'array',
			maxItems: 20,
			items: { type: 'string', minLength: 1, maxLength: 64 },
		},
	},
	required: ['fileIds'],
} as const;

@Injectable()
export default class extends Endpoint<typeof meta, typeof paramDef> { // eslint-disable-line import/no-default-export
	constructor(
		private portfolioService: PortfolioService,
	) {
		super(meta, paramDef, async (ps, me) => {
			return await this.portfolioService.addDriveFiles(me.id, ps.fileIds, ps.tags);
		});
	}
}
