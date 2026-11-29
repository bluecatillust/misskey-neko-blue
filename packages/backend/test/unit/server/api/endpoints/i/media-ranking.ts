/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { beforeEach, describe, expect, test, vi } from 'vitest';
import MediaRankingEndpoint, { isRankingMediaMimeType } from '@/server/api/endpoints/i/media-ranking.js';
import type { DriveFilesRepository, MiDriveFile, NotesRepository } from '@/models/_.js';
import type { MiLocalUser } from '@/models/User.js';
import type { DriveFileEntityService } from '@/core/entities/DriveFileEntityService.js';
import type { IdService } from '@/core/IdService.js';

type QueryCall = {
	method: string;
	args: unknown[];
};

function createMockQueryBuilder(rows: unknown[] = []) {
	const calls: QueryCall[] = [];
	const qb = {
		select: vi.fn((...args: unknown[]) => {
			calls.push({ method: 'select', args });
			return qb;
		}),
		addSelect: vi.fn((...args: unknown[]) => {
			calls.push({ method: 'addSelect', args });
			return qb;
		}),
		where: vi.fn((...args: unknown[]) => {
			calls.push({ method: 'where', args });
			return qb;
		}),
		andWhere: vi.fn((...args: unknown[]) => {
			calls.push({ method: 'andWhere', args });
			return qb;
		}),
		orderBy: vi.fn((...args: unknown[]) => {
			calls.push({ method: 'orderBy', args });
			return qb;
		}),
		addOrderBy: vi.fn((...args: unknown[]) => {
			calls.push({ method: 'addOrderBy', args });
			return qb;
		}),
		limit: vi.fn((...args: unknown[]) => {
			calls.push({ method: 'limit', args });
			return qb;
		}),
		getRawMany: vi.fn().mockResolvedValue(rows),
	};
	return { qb, calls };
}

function makeDriveFile(overrides: Partial<MiDriveFile> & { id: string; type: string }): MiDriveFile {
	return {
		id: overrides.id,
		type: overrides.type,
		isSensitive: overrides.isSensitive ?? false,
		userId: overrides.userId ?? 'me-id',
		name: overrides.name ?? `${overrides.id}.png`,
	} as unknown as MiDriveFile;
}

describe('i/media-ranking endpoint', () => {
	const createQueryBuilder = vi.fn();
	const findBy = vi.fn();
	const packMany = vi.fn();
	const gen = vi.fn((time?: number) => `id_${time ?? 0}`);
	const isSafeT = vi.fn((t: number) => t > 946684800000);
	const parse = vi.fn((id: string) => ({
		date: new Date(id === 'note-1' ? '2026-11-20T12:00:00.000Z' : '2026-11-18T08:30:00.000Z'),
	}));
	const me = { id: 'me-id' } as MiLocalUser;
	let endpoint: MediaRankingEndpoint;

	beforeEach(() => {
		createQueryBuilder.mockReset();
		findBy.mockReset().mockResolvedValue([]);
		packMany.mockReset().mockResolvedValue([]);
		gen.mockClear();
		isSafeT.mockClear();
		parse.mockClear();

		endpoint = new MediaRankingEndpoint(
			{ createQueryBuilder } as unknown as NotesRepository,
			{ findBy } as unknown as DriveFilesRepository,
			{ packMany } as unknown as DriveFileEntityService,
			{ gen, isSafeT, parse } as unknown as IdService,
		);
	});

	test('recognizes image and video MIME types only', () => {
		expect(isRankingMediaMimeType('image/png')).toBe(true);
		expect(isRankingMediaMimeType('image/webp')).toBe(true);
		expect(isRankingMediaMimeType('video/mp4')).toBe(true);
		expect(isRankingMediaMimeType('audio/mpeg')).toBe(false);
		expect(isRankingMediaMimeType('application/pdf')).toBe(false);
	});

	test('queries own public/home media notes ranked by total engagement and packs primary media files', async () => {
		const mockRows = [
			{
				id: 'note-1',
				text: 'first post',
				cw: null,
				visibility: 'public',
				file_ids: ['pdf-file', 'deleted-file', 'img-1', 'img-2'],
				renote_count: 5,
				replies_count: 3,
				clipped_count: 2,
				reaction_count: '20',
				score: '30',
			},
			{
				id: 'note-2',
				text: 'second post',
				cw: 'spoiler',
				visibility: 'home',
				file_ids: ['vid-1'],
				renote_count: 1,
				replies_count: 0,
				clipped_count: 1,
				reaction_count: '8',
				score: '10',
			},
		];
		const { qb } = createMockQueryBuilder(mockRows);
		createQueryBuilder.mockReturnValue(qb);

		const pdfFile = makeDriveFile({ id: 'pdf-file', type: 'application/pdf' });
		const img1 = makeDriveFile({ id: 'img-1', type: 'image/webp' });
		const img2 = makeDriveFile({ id: 'img-2', type: 'image/png' });
		const vid1 = makeDriveFile({ id: 'vid-1', type: 'video/mp4', isSensitive: true });
		findBy.mockResolvedValue([pdfFile, img1, img2, vid1]);
		packMany.mockResolvedValue([
			{ id: 'img-1', type: 'image/webp', isSensitive: false },
			{ id: 'vid-1', type: 'video/mp4', isSensitive: true },
		]);

		const result = await endpoint.exec({}, me, null);

		expect(qb.where).toHaveBeenCalledWith('note.userId = :userId', { userId: 'me-id' });
		expect(qb.andWhere).toHaveBeenCalledWith('note.visibility IN (:...visibilities)', { visibilities: ['public', 'home'] });
		expect(qb.andWhere).toHaveBeenCalledWith('note.replyId IS NULL');
		expect(qb.andWhere).toHaveBeenCalledWith('note.renoteId IS NULL');
		expect(qb.andWhere).toHaveBeenCalledWith('note.channelId IS NULL');
		expect(qb.andWhere).not.toHaveBeenCalledWith('note.cw IS NULL');
		expect(qb.orderBy).toHaveBeenCalledWith('score', 'DESC');
		expect(qb.addOrderBy).toHaveBeenCalledWith('note.id', 'DESC');
		expect(qb.limit).toHaveBeenCalledWith(10);

		expect(packMany).toHaveBeenCalledWith([img1, vid1], { self: true });
		expect(result).toEqual({
			items: [
				{
					noteId: 'note-1',
					createdAt: '2026-11-20T12:00:00.000Z',
					text: 'first post',
					cw: null,
					visibility: 'public',
					score: 30,
					reactionCount: 20,
					renoteCount: 5,
					repliesCount: 3,
					clippedCount: 2,
					file: { id: 'img-1', type: 'image/webp', isSensitive: false },
				},
				{
					noteId: 'note-2',
					createdAt: '2026-11-18T08:30:00.000Z',
					text: 'second post',
					cw: 'spoiler',
					visibility: 'home',
					score: 10,
					reactionCount: 8,
					renoteCount: 1,
					repliesCount: 0,
					clippedCount: 1,
					file: { id: 'vid-1', type: 'video/mp4', isSensitive: true },
				},
			],
		});
	});

	test('applies CW and sensitive exclusions when excludeSensitive is true', async () => {
		const { qb } = createMockQueryBuilder([]);
		createQueryBuilder.mockReturnValue(qb);

		await endpoint.exec({ excludeSensitive: true, limit: 4 }, me, null);

		expect(qb.andWhere).toHaveBeenCalledWith('note.cw IS NULL');
		expect(qb.andWhere).toHaveBeenCalledWith(
			expect.stringContaining('df_s."isSensitive" = true'),
			{ sensitiveUserId: 'me-id' },
		);
		expect(qb.limit).toHaveBeenCalledWith(4);
	});

	test('applies inclusive date bounds via IdService', async () => {
		const { qb } = createMockQueryBuilder([]);
		createQueryBuilder.mockReturnValue(qb);

		const sinceDate = new Date('2026-10-01T00:00:00.000Z').getTime();
		const untilDate = new Date('2026-10-31T23:59:59.999Z').getTime();

		await endpoint.exec({ sinceDate, untilDate }, me, null);

		expect(gen).toHaveBeenCalledWith(sinceDate - 1);
		expect(gen).toHaveBeenCalledWith(untilDate + 1);
		expect(qb.andWhere).toHaveBeenCalledWith('note.id > :sinceId', { sinceId: `id_${sinceDate - 1}` });
		expect(qb.andWhere).toHaveBeenCalledWith('note.id < :untilId', { untilId: `id_${untilDate + 1}` });
	});

	test('returns empty items without querying when sinceDate exceeds untilDate', async () => {
		const sinceDate = new Date('2026-11-20T00:00:00.000Z').getTime();
		const untilDate = new Date('2026-11-10T00:00:00.000Z').getTime();

		await expect(endpoint.exec({ sinceDate, untilDate }, me, null)).resolves.toEqual({ items: [] });
		expect(createQueryBuilder).not.toHaveBeenCalled();
	});

	test('deduplicates packMany calls when multiple notes reuse the same DriveFile', async () => {
		const mockRows = [
			{
				id: 'note-1',
				text: 'a',
				cw: null,
				visibility: 'public',
				file_ids: ['shared-img'],
				renote_count: 1,
				replies_count: 0,
				clipped_count: 0,
				reaction_count: '5',
				score: '6',
			},
			{
				id: 'note-2',
				text: 'b',
				cw: null,
				visibility: 'public',
				file_ids: ['shared-img'],
				renote_count: 0,
				replies_count: 0,
				clipped_count: 0,
				reaction_count: '3',
				score: '3',
			},
		];
		const { qb } = createMockQueryBuilder(mockRows);
		createQueryBuilder.mockReturnValue(qb);

		const sharedImg = makeDriveFile({ id: 'shared-img', type: 'image/png' });
		findBy.mockResolvedValue([sharedImg]);
		packMany.mockResolvedValue([{ id: 'shared-img', type: 'image/png', isSensitive: false }]);

		const result = await endpoint.exec({}, me, null);

		expect(packMany).toHaveBeenCalledWith([sharedImg], { self: true });
		expect(result.items).toHaveLength(2);
		expect(result.items[0].file.id).toBe('shared-img');
		expect(result.items[1].file.id).toBe('shared-img');
	});

	test.each([0, 11, -1, 1.5])('rejects invalid limit: %s', async (limit) => {
		await expect(endpoint.exec({ limit }, me, null)).rejects.toMatchObject({ code: 'INVALID_PARAM' });
		expect(createQueryBuilder).not.toHaveBeenCalled();
	});
});
