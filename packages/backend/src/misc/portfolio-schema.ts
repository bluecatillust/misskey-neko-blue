/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

export const portfolioItemResSchema = {
	type: 'object',
	optional: false, nullable: false,
	properties: {
		id: {
			type: 'string',
			format: 'id',
			optional: false, nullable: false,
		},
		createdAt: {
			type: 'string',
			format: 'date-time',
			optional: false, nullable: false,
		},
		updatedAt: {
			type: 'string',
			format: 'date-time',
			optional: false, nullable: false,
		},
		sortDate: {
			type: 'string',
			format: 'date-time',
			optional: false, nullable: false,
		},
		userId: {
			type: 'string',
			format: 'id',
			optional: false, nullable: false,
		},
		fileId: {
			type: 'string',
			format: 'id',
			optional: false, nullable: false,
		},
		noteId: {
			type: 'string',
			format: 'id',
			optional: false, nullable: true,
		},
		isHidden: {
			type: 'boolean',
			optional: false, nullable: false,
		},
		isPinned: {
			type: 'boolean',
			optional: false, nullable: false,
		},
		pinnedAt: {
			type: 'string',
			format: 'date-time',
			optional: false, nullable: true,
		},
		tags: {
			type: 'array',
			optional: false, nullable: false,
			items: {
				type: 'string',
				optional: false, nullable: false,
			},
		},
		reactionCount: {
			type: 'integer',
			optional: false, nullable: false,
		},
		file: {
			type: 'object',
			ref: 'DriveFile',
			optional: false, nullable: false,
		},
		note: {
			type: 'object',
			ref: 'Note',
			optional: false, nullable: true,
		},
	},
} as const;
