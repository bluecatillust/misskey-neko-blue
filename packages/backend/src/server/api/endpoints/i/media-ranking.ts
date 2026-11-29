/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Inject, Injectable } from '@nestjs/common';
import { In } from 'typeorm';
import type { DriveFilesRepository, MiDriveFile, NotesRepository } from '@/models/_.js';
import type { Packed } from '@/misc/json-schema.js';
import { DriveFileEntityService } from '@/core/entities/DriveFileEntityService.js';
import { IdService } from '@/core/IdService.js';
import { Endpoint } from '@/server/api/endpoint-base.js';
import { DI } from '@/di-symbols.js';

export const meta = {
	tags: ['account', 'notes'],

	requireCredential: true,
	secure: true,

	description: 'Get the current user\'s image and video note ranking by engagement.',

	res: {
		type: 'object',
		optional: false, nullable: false,
		properties: {
			items: {
				type: 'array',
				optional: false, nullable: false,
				items: {
					type: 'object',
					optional: false, nullable: false,
					properties: {
						noteId: {
							type: 'string',
							format: 'id',
							optional: false, nullable: false,
						},
						createdAt: {
							type: 'string',
							format: 'date-time',
							optional: false, nullable: false,
						},
						text: {
							type: 'string',
							optional: false, nullable: true,
						},
						cw: {
							type: 'string',
							optional: false, nullable: true,
						},
						visibility: {
							type: 'string',
							enum: ['public', 'home'],
							optional: false, nullable: false,
						},
						score: {
							type: 'integer',
							optional: false, nullable: false,
						},
						reactionCount: {
							type: 'integer',
							optional: false, nullable: false,
						},
						renoteCount: {
							type: 'integer',
							optional: false, nullable: false,
						},
						repliesCount: {
							type: 'integer',
							optional: false, nullable: false,
						},
						clippedCount: {
							type: 'integer',
							optional: false, nullable: false,
						},
						file: {
							type: 'object',
							ref: 'DriveFile',
							optional: false, nullable: false,
						},
					},
				},
			},
		},
	},
} as const;

export const paramDef = {
	type: 'object',
	properties: {
		sinceDate: { type: 'integer', minimum: 0 },
		untilDate: { type: 'integer', minimum: 0 },
		excludeSensitive: { type: 'boolean', default: false },
		limit: { type: 'integer', minimum: 1, maximum: 10, default: 10 },
	},
	required: [],
} as const;

type MediaRankingRow = {
	id: string;
	text: string | null;
	cw: string | null;
	visibility: 'public' | 'home';
	file_ids: string[] | null;
	renote_count: string | number;
	replies_count: string | number;
	clipped_count: string | number;
	reaction_count: string | number;
	score: string | number;
};

const REACTION_SUM_SQL = 'COALESCE((SELECT SUM((value)::int) FROM jsonb_each_text(note.reactions)), 0)';
const SCORE_SQL = `(${REACTION_SUM_SQL} + note.renoteCount + note.repliesCount + note.clippedCount)`;

export function isRankingMediaMimeType(type: string): boolean {
	return type.startsWith('image/') || type.startsWith('video/');
}

@Injectable()
export default class extends Endpoint<typeof meta, typeof paramDef> { // eslint-disable-line import/no-default-export
	constructor(
		@Inject(DI.notesRepository)
		private notesRepository: NotesRepository,

		@Inject(DI.driveFilesRepository)
		private driveFilesRepository: DriveFilesRepository,

		private driveFileEntityService: DriveFileEntityService,
		private idService: IdService,
	) {
		super(meta, paramDef, async (ps, me) => {
			if (ps.sinceDate != null && ps.untilDate != null && ps.sinceDate > ps.untilDate) {
				return { items: [] };
			}

			const now = Date.now();

			if (ps.sinceDate != null && ps.sinceDate > now) {
				return { items: [] };
			}

			if (ps.untilDate != null && !this.idService.isSafeT(ps.untilDate)) {
				return { items: [] };
			}

			const query = this.notesRepository.createQueryBuilder('note')
				.select('note.id', 'id')
				.addSelect('note.text', 'text')
				.addSelect('note.cw', 'cw')
				.addSelect('note.visibility', 'visibility')
				.addSelect('note.fileIds', 'file_ids')
				.addSelect('note.renoteCount', 'renote_count')
				.addSelect('note.repliesCount', 'replies_count')
				.addSelect('note.clippedCount', 'clipped_count')
				.addSelect(REACTION_SUM_SQL, 'reaction_count')
				.addSelect(SCORE_SQL, 'score')
				.where('note.userId = :userId', { userId: me.id })
				.andWhere('note.visibility IN (:...visibilities)', { visibilities: ['public', 'home'] })
				.andWhere('note.replyId IS NULL')
				.andWhere('note.renoteId IS NULL')
				.andWhere('note.channelId IS NULL')
				.andWhere('note.fileIds != \'{}\'')
				.andWhere(
					'EXISTS (SELECT 1 FROM drive_file df WHERE df."userId" = :mediaUserId AND df.id = ANY(note.fileIds) AND (df.type LIKE \'image/%\' OR df.type LIKE \'video/%\'))',
					{ mediaUserId: me.id },
				)
				.andWhere(`${SCORE_SQL} > 0`);

			if (ps.sinceDate != null && this.idService.isSafeT(ps.sinceDate)) {
				const sinceTarget = this.idService.isSafeT(ps.sinceDate - 1) ? ps.sinceDate - 1 : ps.sinceDate;
				query.andWhere('note.id > :sinceId', { sinceId: this.idService.gen(sinceTarget) });
			}

			if (ps.untilDate != null && ps.untilDate < now) {
				const untilTarget = ps.untilDate + 1;
				if (untilTarget <= now) {
					query.andWhere('note.id < :untilId', { untilId: this.idService.gen(untilTarget) });
				}
			}

			if (ps.excludeSensitive) {
				query
					.andWhere('note.cw IS NULL')
					.andWhere(
						'NOT EXISTS (SELECT 1 FROM drive_file df_s WHERE df_s."userId" = :sensitiveUserId AND df_s.id = ANY(note.fileIds) AND df_s."isSensitive" = true)',
						{ sensitiveUserId: me.id },
					);
			}

			const rows = await query
				.orderBy('score', 'DESC')
				.addOrderBy('note.id', 'DESC')
				.limit(ps.limit)
				.getRawMany<MediaRankingRow>();

			if (rows.length === 0) {
				return { items: [] };
			}

			const allFileIds = Array.from(new Set(
				rows.flatMap(row => Array.isArray(row.file_ids) ? row.file_ids : []),
			));

			if (allFileIds.length === 0) {
				return { items: [] };
			}

			const driveFiles = await this.driveFilesRepository.findBy({
				userId: me.id,
				id: In(allFileIds),
			});
			const driveFileMap = new Map<string, MiDriveFile>(driveFiles.map(file => [file.id, file]));

			const selectedByNoteId = new Map<string, MiDriveFile>();
			const uniqueSelectedFiles = new Map<string, MiDriveFile>();

			for (const row of rows) {
				const fileIds = Array.isArray(row.file_ids) ? row.file_ids : [];
				const primaryMedia = fileIds
					.map(fileId => driveFileMap.get(fileId))
					.find((file): file is MiDriveFile => (
						file != null
						&& isRankingMediaMimeType(file.type)
						&& (!ps.excludeSensitive || !file.isSensitive)
					));

				if (primaryMedia == null) continue;

				selectedByNoteId.set(row.id, primaryMedia);
				if (!uniqueSelectedFiles.has(primaryMedia.id)) {
					uniqueSelectedFiles.set(primaryMedia.id, primaryMedia);
				}
			}

			if (uniqueSelectedFiles.size === 0) {
				return { items: [] };
			}

			const packedFiles = await this.driveFileEntityService.packMany(
				Array.from(uniqueSelectedFiles.values()),
				{ self: true },
			);
			const packedFileMap = new Map(packedFiles.map(file => [file.id, file]));

			const items: Array<{
				noteId: string;
				createdAt: string;
				text: string | null;
				cw: string | null;
				visibility: 'public' | 'home';
				score: number;
				reactionCount: number;
				renoteCount: number;
				repliesCount: number;
				clippedCount: number;
				file: Packed<'DriveFile'>;
			}> = [];

			for (const row of rows) {
				const primaryMedia = selectedByNoteId.get(row.id);
				if (primaryMedia == null) continue;

				const packedFile = packedFileMap.get(primaryMedia.id);
				if (packedFile == null) continue;

				const reactionCount = Number(row.reaction_count);
				const renoteCount = Number(row.renote_count);
				const repliesCount = Number(row.replies_count);
				const clippedCount = Number(row.clipped_count);

				items.push({
					noteId: row.id,
					createdAt: this.idService.parse(row.id).date.toISOString(),
					text: row.text,
					cw: row.cw,
					visibility: row.visibility,
					score: Number(row.score),
					reactionCount,
					renoteCount,
					repliesCount,
					clippedCount,
					file: packedFile,
				});
			}

			return { items };
		});
	}
}
