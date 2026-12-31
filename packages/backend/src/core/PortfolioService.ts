/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Inject, Injectable } from '@nestjs/common';
import { In } from 'typeorm';
import type {
	DriveFilesRepository,
	MiDriveFile,
	MiNote,
	MiUser,
	MiUserProfile,
	NotesRepository,
	PortfolioItemsRepository,
	UserProfilesRepository,
} from '@/models/_.js';
import { MiPortfolioItem } from '@/models/PortfolioItem.js';
import type { Packed } from '@/misc/json-schema.js';
import { isDuplicateKeyValueError } from '@/misc/is-duplicate-key-value-error.js';
import {
	PORTFOLIO_DEFAULT_IMPORT_LIMIT,
	PORTFOLIO_MAX_IMPORT_LIMIT,
	PORTFOLIO_MAX_PINNED,
	PORTFOLIO_RECENT_TAGS_LIMIT,
	isNoteEligibleForPortfolio,
	isPortfolioMediaMimeType,
	mergePortfolioTags,
	normalizePortfolioTags,
	removePortfolioTags,
	type PortfolioNoteInput,
	type PortfolioSort,
} from '@/misc/portfolio.js';
import { DI } from '@/di-symbols.js';
import { IdService } from '@/core/IdService.js';
import { DriveFileEntityService } from '@/core/entities/DriveFileEntityService.js';
import { NoteEntityService } from '@/core/entities/NoteEntityService.js';
import { bindThis } from '@/decorators.js';

export type PackedPortfolioItem = {
	id: string;
	createdAt: string;
	updatedAt: string;
	sortDate: string;
	userId: string;
	fileId: string;
	noteId: string | null;
	isHidden: boolean;
	isPinned: boolean;
	pinnedAt: string | null;
	tags: string[];
	reactionCount: number;
	file: Packed<'DriveFile'>;
	note: Packed<'Note'> | null;
};

export type PortfolioTagSummary = {
	tag: string;
	count: number;
};

const REACTION_SUM_SQL = 'COALESCE((SELECT SUM((value)::int) FROM jsonb_each_text("note"."reactions")), 0)';

@Injectable()
export class PortfolioService {
	constructor(
		@Inject(DI.portfolioItemsRepository)
		private portfolioItemsRepository: PortfolioItemsRepository,

		@Inject(DI.userProfilesRepository)
		private userProfilesRepository: UserProfilesRepository,

		@Inject(DI.driveFilesRepository)
		private driveFilesRepository: DriveFilesRepository,

		@Inject(DI.notesRepository)
		private notesRepository: NotesRepository,

		private idService: IdService,
		private driveFileEntityService: DriveFileEntityService,
		private noteEntityService: NoteEntityService,
	) {}

	@bindThis
	public async registerFromNote(
		user: { id: MiUser['id']; host: MiUser['host']; },
		note: MiNote,
		files: MiDriveFile[],
		extractedHashtags: string[],
		options?: PortfolioNoteInput | null,
	): Promise<void> {
		if (user.host != null) return;
		if (options?.enabled === false) return;

		const mediaFiles = files.filter(file => file.userId === user.id && isPortfolioMediaMimeType(file.type));
		if (mediaFiles.length === 0) return;

		const profile = await this.userProfilesRepository.findOne({
			where: { userId: user.id },
			select: {
				userId: true,
				portfolioEnabled: true,
				portfolioIncludeHome: true,
				portfolioAutoHashtag: true,
			},
		});

		if (profile == null || !profile.portfolioEnabled) return;
		if (!isNoteEligibleForPortfolio(note, profile.portfolioIncludeHome)) return;

		const autoTags = profile.portfolioAutoHashtag ? normalizePortfolioTags(extractedHashtags) : [];
		const explicitNoteTags = normalizePortfolioTags(options?.tags);
		const fileOverrides = options?.fileOverrides ?? {};
		const now = new Date();
		const noteDate = this.idService.parse(note.id).date;

		const existingItems = await this.portfolioItemsRepository.findBy({
			userId: user.id,
			fileId: In(mediaFiles.map(f => f.id)),
		});
		const existingByFileId = new Map(existingItems.map(item => [item.fileId, item]));

		for (const file of mediaFiles) {
			const override = fileOverrides[file.id];
			if (override?.exclude) continue;

			const explicitFileTags = normalizePortfolioTags(override?.tags);
			const explicitCombined = mergePortfolioTags(explicitNoteTags, explicitFileTags);
			const existing = existingByFileId.get(file.id);

			if (existing != null) {
				const updates: Partial<MiPortfolioItem> = {};
				let changed = false;

				if (existing.noteId == null) {
					updates.noteId = note.id;
					updates.sortDate = noteDate;
					changed = true;
				}

				if (explicitCombined.length > 0) {
					const merged = mergePortfolioTags(existing.tags, explicitCombined);
					if (merged.length !== existing.tags.length || merged.some((t, i) => t !== existing.tags[i])) {
						updates.tags = merged;
						changed = true;
					}
				}

				if (changed) {
					updates.updatedAt = now;
					await this.portfolioItemsRepository.update({ id: existing.id, userId: user.id }, updates);
				}
				continue;
			}

			const initialTags = mergePortfolioTags(autoTags, explicitCombined);
			const item = new MiPortfolioItem({
				id: this.idService.gen(),
				userId: user.id,
				fileId: file.id,
				noteId: note.id,
				isHidden: false,
				isPinned: false,
				pinnedAt: null,
				tags: initialTags,
				sortDate: noteDate,
				updatedAt: now,
			});

			try {
				await this.portfolioItemsRepository.insert(item);
			} catch (err) {
				if (!isDuplicateKeyValueError(err)) throw err;
			}
		}
	}

	@bindThis
	public async findLatestEligibleNoteForFile(
		userId: MiUser['id'],
		fileId: MiDriveFile['id'],
		includeHome: boolean,
	): Promise<MiNote | null> {
		const visibilities = includeHome ? ['public', 'home'] : ['public'];
		const note = await this.notesRepository.createQueryBuilder('note')
			.where('note.userId = :userId', { userId })
			.andWhere('note.userHost IS NULL')
			.andWhere('note.visibility IN (:...visibilities)', { visibilities })
			.andWhere('note.localOnly = false')
			.andWhere('note.replyId IS NULL')
			.andWhere('note.channelId IS NULL')
			.andWhere(':fileId = ANY("note"."fileIds")', { fileId })
			.orderBy('note.id', 'DESC')
			.limit(1)
			.getOne();

		if (note == null) return null;
		return isNoteEligibleForPortfolio(note, includeHome) ? note : null;
	}

	@bindThis
	public async addDriveFiles(
		userId: MiUser['id'],
		fileIds: MiDriveFile['id'][],
		extraTags?: string[],
	): Promise<{ added: number; updated: number; skipped: number; items: PackedPortfolioItem[]; }> {
		const uniqueFileIds = Array.from(new Set(fileIds));
		if (uniqueFileIds.length === 0) {
			return { added: 0, updated: 0, skipped: 0, items: [] };
		}

		const profile = await this.userProfilesRepository.findOne({
			where: { userId },
			select: {
				userId: true,
				portfolioIncludeHome: true,
			},
		});
		const includeHome = profile?.portfolioIncludeHome ?? false;

		const files = await this.driveFilesRepository.findBy({
			id: In(uniqueFileIds),
			userId,
		});
		const validFiles = files.filter(f => isPortfolioMediaMimeType(f.type));
		const skipped = uniqueFileIds.length - validFiles.length;

		if (validFiles.length === 0) {
			return { added: 0, updated: 0, skipped, items: [] };
		}

		const normalizedExtraTags = normalizePortfolioTags(extraTags);
		const existingItems = await this.portfolioItemsRepository.findBy({
			userId,
			fileId: In(validFiles.map(f => f.id)),
		});
		const existingByFileId = new Map(existingItems.map(item => [item.fileId, item]));

		const now = new Date();
		let added = 0;
		let updated = 0;
		const touchedIds: string[] = [];

		for (const file of validFiles) {
			const existing = existingByFileId.get(file.id);
			if (existing != null) {
				const updates: Partial<MiPortfolioItem> = {};
				let changed = false;

				if (existing.isHidden) {
					updates.isHidden = false;
					changed = true;
				}
				if (existing.noteId == null) {
					const matchedNote = await this.findLatestEligibleNoteForFile(userId, file.id, includeHome);
					if (matchedNote != null) {
						updates.noteId = matchedNote.id;
						updates.sortDate = this.idService.parse(matchedNote.id).date;
						changed = true;
					}
				}
				if (normalizedExtraTags.length > 0) {
					const merged = mergePortfolioTags(existing.tags, normalizedExtraTags);
					if (merged.length !== existing.tags.length || merged.some((t, i) => t !== existing.tags[i])) {
						updates.tags = merged;
						changed = true;
					}
				}

				if (changed) {
					updates.updatedAt = now;
					await this.portfolioItemsRepository.update({ id: existing.id, userId }, updates);
					updated++;
				}
				touchedIds.push(existing.id);
				continue;
			}

			const matchedNote = await this.findLatestEligibleNoteForFile(userId, file.id, includeHome);
			const sortDate = matchedNote != null
				? this.idService.parse(matchedNote.id).date
				: this.idService.parse(file.id).date;

			const item = new MiPortfolioItem({
				id: this.idService.gen(),
				userId,
				fileId: file.id,
				noteId: matchedNote?.id ?? null,
				isHidden: false,
				isPinned: false,
				pinnedAt: null,
				tags: normalizedExtraTags,
				sortDate,
				updatedAt: now,
			});

			try {
				await this.portfolioItemsRepository.insert(item);
				added++;
				touchedIds.push(item.id);
			} catch (err) {
				if (!isDuplicateKeyValueError(err)) throw err;
			}
		}

		const resultEntities = touchedIds.length > 0
			? await this.portfolioItemsRepository.findBy({ id: In(touchedIds), userId })
			: [];
		const packed = await this.packItems(resultEntities, { id: userId });

		return { added, updated, skipped, items: packed };
	}

	@bindThis
	public async importFromPastNotes(
		userId: MiUser['id'],
		params: { sinceDate?: number; untilDate?: number; limit?: number; },
	): Promise<{ imported: number; skippedExisting: number; scannedNotes: number; }> {
		const profile = await this.userProfilesRepository.findOne({
			where: { userId },
			select: {
				userId: true,
				portfolioIncludeHome: true,
				portfolioAutoHashtag: true,
			},
		});

		const includeHome = profile?.portfolioIncludeHome ?? false;
		const autoHashtag = profile?.portfolioAutoHashtag ?? true;
		const visibilities = includeHome ? ['public', 'home'] : ['public'];
		const maxNotes = Math.min(Math.max(params.limit ?? PORTFOLIO_DEFAULT_IMPORT_LIMIT, 1), PORTFOLIO_MAX_IMPORT_LIMIT);

		if (params.sinceDate != null && params.untilDate != null && params.sinceDate > params.untilDate) {
			return { imported: 0, skippedExisting: 0, scannedNotes: 0 };
		}

		const query = this.notesRepository.createQueryBuilder('note')
			.select(['note.id', 'note.fileIds', 'note.tags', 'note.visibility', 'note.localOnly', 'note.replyId', 'note.renoteId', 'note.channelId', 'note.text', 'note.userHost'])
			.where('note.userId = :userId', { userId })
			.andWhere('note.userHost IS NULL')
			.andWhere('note.visibility IN (:...visibilities)', { visibilities })
			.andWhere('note.localOnly = false')
			.andWhere('note.replyId IS NULL')
			.andWhere('note.channelId IS NULL')
			.andWhere('cardinality("note"."fileIds") > 0')
			.orderBy('note.id', 'DESC')
			.limit(maxNotes);

		if (params.sinceDate != null) {
			query.andWhere('note.id >= :sinceId', { sinceId: this.idService.gen(params.sinceDate) });
		}
		if (params.untilDate != null && this.idService.isSafeT(params.untilDate)) {
			query.andWhere('note.id <= :untilId', { untilId: this.idService.gen(params.untilDate) });
		}

		const notes = await query.getMany();
		if (notes.length === 0) {
			return { imported: 0, skippedExisting: 0, scannedNotes: 0 };
		}

		const candidateFileIds = Array.from(new Set(notes.flatMap(n => n.fileIds)));
		if (candidateFileIds.length === 0) {
			return { imported: 0, skippedExisting: 0, scannedNotes: notes.length };
		}

		const [files, existing] = await Promise.all([
			this.driveFilesRepository.findBy({ id: In(candidateFileIds), userId }),
			this.portfolioItemsRepository.find({
				where: { userId, fileId: In(candidateFileIds) },
				select: { fileId: true },
			}),
		]);

		const validFileIds = new Set(files.filter(f => isPortfolioMediaMimeType(f.type)).map(f => f.id));
		const existingFileIds = new Set(existing.map(item => item.fileId));
		const processedFileIds = new Set<string>();
		const now = new Date();
		let imported = 0;
		let skippedExisting = 0;

		for (const note of notes) {
			if (!isNoteEligibleForPortfolio(note, includeHome)) continue;
			const noteDate = this.idService.parse(note.id).date;
			const initialTags = autoHashtag ? normalizePortfolioTags(note.tags) : [];

			for (const fileId of note.fileIds) {
				if (!validFileIds.has(fileId)) continue;
				if (processedFileIds.has(fileId)) continue;
				processedFileIds.add(fileId);

				if (existingFileIds.has(fileId)) {
					skippedExisting++;
					continue;
				}

				const item = new MiPortfolioItem({
					id: this.idService.gen(),
					userId,
					fileId,
					noteId: note.id,
					isHidden: false,
					isPinned: false,
					pinnedAt: null,
					tags: initialTags,
					sortDate: noteDate,
					updatedAt: now,
				});

				try {
					await this.portfolioItemsRepository.insert(item);
					existingFileIds.add(fileId);
					imported++;
				} catch (err) {
					if (isDuplicateKeyValueError(err)) {
						skippedExisting++;
					} else {
						throw err;
					}
				}
			}
		}

		return { imported, skippedExisting, scannedNotes: notes.length };
	}

	@bindThis
	public async getItems(
		targetUser: MiUser,
		viewer: { id: MiUser['id']; } | null,
		params: {
			tags?: string[];
			untaggedOnly?: boolean;
			sort?: PortfolioSort;
			pinnedOnly?: boolean;
			includeHidden?: boolean;
			limit?: number;
			offset?: number;
		},
	): Promise<{ items: PackedPortfolioItem[]; totalCount: number; untaggedCount: number; }> {
		if (targetUser.host != null || targetUser.isSuspended) {
			return { items: [], totalCount: 0, untaggedCount: 0 };
		}

		const isOwner = viewer?.id === targetUser.id;
		if (!isOwner) {
			const profile = await this.userProfilesRepository.findOne({
				where: { userId: targetUser.id },
				select: { userId: true, portfolioEnabled: true },
			});
			if (!profile?.portfolioEnabled) {
				return { items: [], totalCount: 0, untaggedCount: 0 };
			}
		}

		const includeHidden = isOwner && Boolean(params.includeHidden);
		const untaggedOnly = Boolean(params.untaggedOnly);
		const normalizedFilterTags = untaggedOnly ? [] : normalizePortfolioTags(params.tags);
		const sort: PortfolioSort = params.sort ?? 'newest';
		const limit = Math.min(Math.max(params.limit ?? 30, 1), 100);
		const offset = Math.max(params.offset ?? 0, 0);

		const untaggedCountQuery = this.portfolioItemsRepository.createQueryBuilder('item')
			.where('item.userId = :userId', { userId: targetUser.id })
			.andWhere('cardinality(item.tags) = 0');
		if (!includeHidden) {
			untaggedCountQuery.andWhere('item.isHidden = false');
		}

		const baseQuery = this.portfolioItemsRepository.createQueryBuilder('item')
			.where('item.userId = :userId', { userId: targetUser.id });

		if (!includeHidden) {
			baseQuery.andWhere('item.isHidden = false');
		}
		if (params.pinnedOnly) {
			baseQuery.andWhere('item.isPinned = true');
		}
		if (untaggedOnly) {
			baseQuery.andWhere('cardinality(item.tags) = 0');
		} else if (normalizedFilterTags.length > 0) {
			baseQuery.andWhere('item.tags @> :filterTags', { filterTags: normalizedFilterTags });
		}

		const [totalCount, untaggedCount] = await Promise.all([
			baseQuery.clone().getCount(),
			params.pinnedOnly ? Promise.resolve(0) : untaggedCountQuery.getCount(),
		]);
		if (totalCount === 0) {
			return { items: [], totalCount: 0, untaggedCount };
		}

		let entities: MiPortfolioItem[];
		if (params.pinnedOnly) {
			entities = await baseQuery
				.orderBy('item.pinnedAt', 'DESC', 'NULLS LAST')
				.addOrderBy('item.sortDate', 'DESC')
				.addOrderBy('item.id', 'DESC')
				.skip(offset)
				.take(limit)
				.getMany();
		} else if (sort === 'reactions') {
			const rawRows = await baseQuery
				.leftJoin('note', 'note', '"note"."id" = "item"."noteId"')
				.select('"item"."id"', 'id')
				.addSelect(REACTION_SUM_SQL, 'reaction_count')
				.orderBy('reaction_count', 'DESC')
				.addOrderBy('"item"."sortDate"', 'DESC')
				.addOrderBy('"item"."id"', 'DESC')
				.offset(offset)
				.limit(limit)
				.getRawMany<{ id: string; }>();

			const ids = rawRows.map(r => r.id);
			if (ids.length === 0) {
				entities = [];
			} else {
				const fetched = await this.portfolioItemsRepository.findBy({ id: In(ids) });
				const byId = new Map(fetched.map(e => [e.id, e]));
				entities = ids.map(id => byId.get(id)).filter((e): e is MiPortfolioItem => e != null);
			}
		} else if (sort === 'oldest') {
			entities = await baseQuery
				.orderBy('item.sortDate', 'ASC')
				.addOrderBy('item.id', 'ASC')
				.skip(offset)
				.take(limit)
				.getMany();
		} else {
			entities = await baseQuery
				.orderBy('item.sortDate', 'DESC')
				.addOrderBy('item.id', 'DESC')
				.skip(offset)
				.take(limit)
				.getMany();
		}

		const packed = await this.packItems(entities, viewer);
		return { items: packed, totalCount, untaggedCount };
	}

	@bindThis
	public async getTags(
		targetUser: MiUser,
		viewer: { id: MiUser['id']; } | null,
		includeHidden = false,
	): Promise<PortfolioTagSummary[]> {
		if (targetUser.host != null || targetUser.isSuspended) return [];
		const isOwner = viewer?.id === targetUser.id;
		if (!isOwner) {
			const profile = await this.userProfilesRepository.findOne({
				where: { userId: targetUser.id },
				select: { userId: true, portfolioEnabled: true },
			});
			if (!profile?.portfolioEnabled) return [];
		}

		const allowHidden = isOwner && includeHidden;
		const rows = await this.portfolioItemsRepository.query(
			`SELECT tag, COUNT(*)::int AS count
			 FROM (
				SELECT unnest("tags") AS tag
				FROM "portfolio_item"
				WHERE "userId" = $1 AND ($2::boolean OR "isHidden" = false)
			 ) AS t
			 GROUP BY tag
			 ORDER BY count DESC, tag ASC`,
			[targetUser.id, allowHidden],
		) as { tag: string; count: string | number; }[];

		return rows.map(row => ({
			tag: row.tag,
			count: Number(row.count),
		}));
	}

	@bindThis
	public async getRecentTags(userId: MiUser['id'], limit = PORTFOLIO_RECENT_TAGS_LIMIT): Promise<string[]> {
		const rows = await this.portfolioItemsRepository.query(
			`SELECT tag
			 FROM (
				SELECT DISTINCT ON (lower(t.tag))
					t.tag AS tag,
					item."updatedAt" AS updated_at,
					item."id" AS item_id,
					t.ord AS ord
				FROM "portfolio_item" item
				CROSS JOIN LATERAL unnest(item."tags") WITH ORDINALITY AS t(tag, ord)
				WHERE item."userId" = $1
				ORDER BY lower(t.tag), item."updatedAt" DESC, item."id" DESC, t.ord DESC
			 ) sub
			 ORDER BY sub.updated_at DESC, sub.item_id DESC, sub.ord DESC
			 LIMIT $2`,
			[userId, limit],
		) as { tag: string; }[];

		return normalizePortfolioTags(rows.map(row => row.tag)).slice(0, limit);
	}

	@bindThis
	public async updateItems(
		userId: MiUser['id'],
		itemIds: string[],
		patch: {
			isHidden?: boolean;
			isPinned?: boolean;
			tags?: string[];
			addTags?: string[];
			removeTags?: string[];
		},
	): Promise<{ updatedItems: PackedPortfolioItem[]; pinnedLimitExceeded?: boolean; }> {
		const uniqueIds = Array.from(new Set(itemIds));
		if (uniqueIds.length === 0) {
			return { updatedItems: [] };
		}

		const items = await this.portfolioItemsRepository.findBy({
			id: In(uniqueIds),
			userId,
		});
		if (items.length === 0) {
			return { updatedItems: [] };
		}

		if (patch.isPinned === true) {
			const currentPinnedCount = await this.portfolioItemsRepository.countBy({
				userId,
				isPinned: true,
			});
			const newlyPinningCount = items.filter(i => !i.isPinned).length;
			if (currentPinnedCount + newlyPinningCount > PORTFOLIO_MAX_PINNED) {
				return { updatedItems: [], pinnedLimitExceeded: true };
			}
		}

		const now = new Date();
		const updatedEntities: MiPortfolioItem[] = [];

		for (const item of items) {
			let nextTags = item.tags;
			if (patch.tags !== undefined) {
				nextTags = normalizePortfolioTags(patch.tags);
			} else {
				if (patch.addTags && patch.addTags.length > 0) {
					nextTags = mergePortfolioTags(nextTags, patch.addTags);
				}
				if (patch.removeTags && patch.removeTags.length > 0) {
					nextTags = removePortfolioTags(nextTags, patch.removeTags);
				}
			}

			const nextHidden = patch.isHidden !== undefined ? patch.isHidden : item.isHidden;
			let nextPinned = patch.isPinned !== undefined ? patch.isPinned : item.isPinned;
			let nextPinnedAt = item.pinnedAt;

			if (nextHidden) {
				// 非表示にしたアイテムはピン留めを自動解除
				nextPinned = false;
				nextPinnedAt = null;
			} else if (patch.isPinned === true && !item.isPinned) {
				nextPinnedAt = now;
			} else if (patch.isPinned === false) {
				nextPinnedAt = null;
			}

			await this.portfolioItemsRepository.update(
				{ id: item.id, userId },
				{
					isHidden: nextHidden,
					isPinned: nextPinned,
					pinnedAt: nextPinnedAt,
					tags: nextTags,
					updatedAt: now,
				},
			);

			item.isHidden = nextHidden;
			item.isPinned = nextPinned;
			item.pinnedAt = nextPinnedAt;
			item.tags = nextTags;
			item.updatedAt = now;
			updatedEntities.push(item);
		}

		const packed = await this.packItems(updatedEntities, { id: userId });
		return { updatedItems: packed };
	}

	@bindThis
	public async deleteItems(
		userId: MiUser['id'],
		itemIds: string[],
	): Promise<{ deletedCount: number; }> {
		const uniqueIds = Array.from(new Set(itemIds));
		if (uniqueIds.length === 0) {
			return { deletedCount: 0 };
		}

		const result = await this.portfolioItemsRepository.delete({
			id: In(uniqueIds),
			userId,
		});

		return { deletedCount: result.affected ?? 0 };
	}

	@bindThis
	public async getOgpThumbnailUrl(
		user: MiUser,
		profile: MiUserProfile,
		requestedTags: string[],
	): Promise<{ imageUrl: string | null; count: number; normalizedTags: string[]; }> {
		const normalizedTags = normalizePortfolioTags(requestedTags);
		if (user.host != null || user.isSuspended || !profile.portfolioEnabled) {
			return { imageUrl: null, count: 0, normalizedTags };
		}

		const countQuery = this.portfolioItemsRepository.createQueryBuilder('item')
			.where('item.userId = :userId', { userId: user.id })
			.andWhere('item.isHidden = false');
		if (normalizedTags.length > 0) {
			countQuery.andWhere('item.tags @> :tags', { tags: normalizedTags });
		}
		const count = await countQuery.getCount();

		const safeQuery = this.portfolioItemsRepository.createQueryBuilder('item')
			.innerJoinAndSelect('item.file', 'file')
			.leftJoin('note', 'note', '"note"."id" = "item"."noteId"')
			.where('item.userId = :userId', { userId: user.id })
			.andWhere('item.isHidden = false')
			.andWhere('file.isSensitive = false')
			.andWhere('("item"."noteId" IS NULL OR "note"."cw" IS NULL)')
			.orderBy('item.isPinned', 'DESC')
			.addOrderBy('item.pinnedAt', 'DESC', 'NULLS LAST')
			.addOrderBy('item.sortDate', 'DESC')
			.addOrderBy('item.id', 'DESC')
			.limit(1);

		if (normalizedTags.length > 0) {
			safeQuery.andWhere('item.tags @> :tags', { tags: normalizedTags });
		}

		const picked = await safeQuery.getOne();
		if (picked?.file == null) {
			return { imageUrl: null, count, normalizedTags };
		}

		const packedFile = await this.driveFileEntityService.pack(picked.file);
		return {
			imageUrl: packedFile.thumbnailUrl ?? packedFile.url ?? null,
			count,
			normalizedTags,
		};
	}

	@bindThis
	private async packItems(
		items: MiPortfolioItem[],
		viewer: { id: MiUser['id']; } | null,
	): Promise<PackedPortfolioItem[]> {
		if (items.length === 0) return [];

		const fileIds = Array.from(new Set(items.map(i => i.fileId)));
		const noteIds = Array.from(new Set(items.map(i => i.noteId).filter((id): id is string => id != null)));

		const [fileMap, notes] = await Promise.all([
			this.driveFileEntityService.packManyByIdsMap(fileIds),
			noteIds.length > 0 ? this.notesRepository.findBy({ id: In(noteIds) }) : Promise.resolve([]),
		]);

		const packedNotes = notes.length > 0
			? await this.noteEntityService.packMany(notes, viewer, { detail: false })
			: [];
		const packedNoteMap = new Map(packedNotes.map(n => [n.id, n]));

		const results: PackedPortfolioItem[] = [];
		for (const item of items) {
			const packedFile = fileMap.get(item.fileId);
			if (packedFile == null) continue;

			const packedNote = item.noteId != null ? (packedNoteMap.get(item.noteId) ?? null) : null;
			const reactionCount = packedNote != null
				? Object.values(packedNote.reactions).reduce((acc, v) => acc + v, 0)
				: 0;

			results.push({
				id: item.id,
				createdAt: this.idService.parse(item.id).date.toISOString(),
				updatedAt: item.updatedAt.toISOString(),
				sortDate: item.sortDate.toISOString(),
				userId: item.userId,
				fileId: item.fileId,
				noteId: packedNote != null ? item.noteId : null,
				isHidden: item.isHidden,
				isPinned: item.isPinned,
				pinnedAt: item.pinnedAt ? item.pinnedAt.toISOString() : null,
				tags: item.tags,
				reactionCount,
				file: packedFile,
				note: packedNote,
			});
		}

		return results;
	}
}
