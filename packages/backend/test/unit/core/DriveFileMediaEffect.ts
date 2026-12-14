/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
	MEDIA_EFFECT_FEDERATION_LABEL,
	MEDIA_EFFECT_INTENSITIES,
	MEDIA_EFFECT_KINDS,
	MEDIA_EFFECT_SEASONAL_IDS,
	MEDIA_EFFECT_SPOTLIGHT_COLORS,
	buildMediaEffectFederationNotice,
	buildMediaEffectViewerUrl,
	getActiveSeasonalMediaEffectId,
	hasMediaEffectFile,
	hasPublicMediaEffectFile,
	isMediaEffectSupportedMime,
	isSeasonalMediaEffectAllowedToSave,
	mergeDriveFilePropertiesWithMediaEffect,
	normalizeDriveFileMediaEffect,
} from '@/misc/media-effect.js';
import { DriveService } from '@/core/DriveService.js';
import { MfmService } from '@/core/MfmService.js';
import { ApMfmService } from '@/core/activitypub/ApMfmService.js';
import { ApRendererService } from '@/core/activitypub/ApRendererService.js';
import { MediaEffectNotePage } from '@/server/web/views/media-effect-note.js';
import type { MiDriveFile } from '@/models/DriveFile.js';
import type { MiNote } from '@/models/Note.js';
import type { MiUser } from '@/models/User.js';

describe('media-effect backend helpers', () => {
	test('accepts only image/* and video/* MIME types', () => {
		expect(isMediaEffectSupportedMime('image/png')).toBe(true);
		expect(isMediaEffectSupportedMime('image/gif')).toBe(true);
		expect(isMediaEffectSupportedMime('image/webp')).toBe(true);
		expect(isMediaEffectSupportedMime('video/mp4')).toBe(true);
		expect(isMediaEffectSupportedMime('video/webm')).toBe(true);
		expect(isMediaEffectSupportedMime('audio/mpeg')).toBe(false);
		expect(isMediaEffectSupportedMime('application/pdf')).toBe(false);
		expect(isMediaEffectSupportedMime('text/plain')).toBe(false);
		expect(isMediaEffectSupportedMime(null)).toBe(false);
	});

	test('normalizes valid effects and rejects unknown kinds', () => {
		expect(MEDIA_EFFECT_KINDS).toHaveLength(19);
		for (const kind of MEDIA_EFFECT_KINDS) {
			for (const intensity of MEDIA_EFFECT_INTENSITIES) {
				if (kind === 'flash-text') {
					expect(normalizeDriveFileMediaEffect({ kind, intensity })).toEqual({
						kind,
						intensity,
						textStyle: 'pop',
						textSpeed: 'normal',
						textSize: 'normal',
					});
				} else if (kind === 'pink-spotlight') {
					expect(normalizeDriveFileMediaEffect({ kind, intensity })).toEqual({
						kind,
						intensity,
						spotlightColor: 'pink',
					});
				} else if (kind === 'seasonal-limited') {
					expect(normalizeDriveFileMediaEffect({ kind, intensity })).toBeNull();
					expect(normalizeDriveFileMediaEffect({ kind, intensity, seasonalId: 'christmas' })).toEqual({
						kind,
						intensity,
						seasonalId: 'christmas',
					});
				} else {
					expect(normalizeDriveFileMediaEffect({ kind, intensity })).toEqual({ kind, intensity });
				}
			}
			const fallback = kind === 'seasonal-limited'
				? normalizeDriveFileMediaEffect({ kind, intensity: 'unknown', seasonalId: 'new-year' })
				: normalizeDriveFileMediaEffect({ kind, intensity: 'unknown' });
			expect(fallback?.kind).toBe(kind);
			expect(fallback?.intensity).toBe('normal');
		}
		expect(normalizeDriveFileMediaEffect({
			kind: 'flash-text',
			intensity: 'vivid',
			text: '  かわいい\n尊い\tすき  ',
			textStyle: 'neon',
			textSpeed: 'slow',
			textSize: 'large',
		})).toEqual({
			kind: 'flash-text',
			intensity: 'vivid',
			text: 'かわいい 尊い すき',
			textStyle: 'neon',
			textSpeed: 'slow',
			textSize: 'large',
		});
		// Spotlight color options normalize cleanly and fall back to pink for unknown values
		expect(MEDIA_EFFECT_SPOTLIGHT_COLORS).toHaveLength(12);
		for (const spotlightColor of MEDIA_EFFECT_SPOTLIGHT_COLORS) {
			expect(normalizeDriveFileMediaEffect({
				kind: 'pink-spotlight',
				intensity: 'normal',
				spotlightColor,
			})).toEqual({
				kind: 'pink-spotlight',
				intensity: 'normal',
				spotlightColor,
			});
		}
		expect(normalizeDriveFileMediaEffect({
			kind: 'pink-spotlight',
			intensity: 'vivid',
			spotlightColor: 'unknown-color',
		})).toEqual({
			kind: 'pink-spotlight',
			intensity: 'vivid',
			spotlightColor: 'pink',
		});
		// Seasonal limited requires a valid seasonalId
		expect(MEDIA_EFFECT_SEASONAL_IDS).toHaveLength(15);
		expect(normalizeDriveFileMediaEffect({
			kind: 'seasonal-limited',
			intensity: 'normal',
			seasonalId: 'invalid-season',
		})).toBeNull();
		// Non-flash-text / non-spotlight / non-seasonal strips extra properties
		expect(normalizeDriveFileMediaEffect({
			kind: 'white-splash',
			intensity: 'normal',
			spotlightColor: 'cyan',
			seasonalId: 'christmas',
			text: 'ignored',
			textStyle: 'horror',
		})).toEqual({
			kind: 'white-splash',
			intensity: 'normal',
		});
		expect(normalizeDriveFileMediaEffect({ kind: 'invalid', intensity: 'normal' })).toBeNull();
		expect(normalizeDriveFileMediaEffect(null)).toBeNull();
	});

	test('resolves active seasonal-limited schedule in JST and validates save rules', () => {
		// JST boundaries around Christmas (12/11-12/25) and New Year (1/1-1/8)
		expect(getActiveSeasonalMediaEffectId(new Date('2026-12-10T14:59:59Z'))).toBeNull(); // 12/10 23:59 JST
		expect(getActiveSeasonalMediaEffectId(new Date('2026-12-10T15:00:00Z'))).toBe('christmas'); // 12/11 00:00 JST
		expect(getActiveSeasonalMediaEffectId(new Date('2026-12-25T14:59:59Z'))).toBe('christmas'); // 12/25 23:59 JST
		expect(getActiveSeasonalMediaEffectId(new Date('2026-12-25T15:00:00Z'))).toBeNull(); // 12/26 00:00 JST
		expect(getActiveSeasonalMediaEffectId(new Date('2026-12-31T15:00:00Z'))).toBe('new-year'); // 1/1 00:00 JST
		expect(getActiveSeasonalMediaEffectId(new Date('2027-01-08T14:59:59Z'))).toBe('new-year'); // 1/8 23:59 JST
		expect(getActiveSeasonalMediaEffectId(new Date('2027-01-08T15:00:00Z'))).toBeNull(); // 1/9 00:00 JST
		expect(getActiveSeasonalMediaEffectId(new Date('2026-02-22T03:00:00Z'))).toBe('cat-day');
		expect(getActiveSeasonalMediaEffectId(new Date('2026-03-01T03:00:00Z'))).toBe('hinamatsuri');
		expect(getActiveSeasonalMediaEffectId(new Date('2026-10-31T03:00:00Z'))).toBe('halloween');

		const christmasNow = new Date('2026-12-14T12:00:00Z');
		const offSeasonNow = new Date('2026-12-28T12:00:00Z');

		// New assignment allowed only during active period
		expect(isSeasonalMediaEffectAllowedToSave(
			{ kind: 'seasonal-limited', intensity: 'normal', seasonalId: 'christmas' },
			null,
			christmasNow,
		)).toBe(true);
		expect(isSeasonalMediaEffectAllowedToSave(
			{ kind: 'seasonal-limited', intensity: 'normal', seasonalId: 'christmas' },
			null,
			offSeasonNow,
		)).toBe(false);
		expect(isSeasonalMediaEffectAllowedToSave(
			{ kind: 'seasonal-limited', intensity: 'normal', seasonalId: 'new-year' },
			null,
			christmasNow,
		)).toBe(false);

		// Existing seasonal file can adjust intensity even off-season, but cannot switch to another expired season
		expect(isSeasonalMediaEffectAllowedToSave(
			{ kind: 'seasonal-limited', intensity: 'vivid', seasonalId: 'christmas' },
			{ kind: 'seasonal-limited', intensity: 'normal', seasonalId: 'christmas' },
			offSeasonNow,
		)).toBe(true);
		expect(isSeasonalMediaEffectAllowedToSave(
			{ kind: 'seasonal-limited', intensity: 'normal', seasonalId: 'halloween' },
			{ kind: 'seasonal-limited', intensity: 'normal', seasonalId: 'christmas' },
			offSeasonNow,
		)).toBe(false);
	});

	test('merges and clears mediaEffect while preserving existing drive file properties', () => {
		const base = { width: 1280, height: 720, avgColor: 'rgb(10,20,30)' };
		const withEffect = mergeDriveFilePropertiesWithMediaEffect(base, {
			kind: 'fireworks',
			intensity: 'vivid',
		});
		expect(withEffect).toEqual({
			width: 1280,
			height: 720,
			avgColor: 'rgb(10,20,30)',
			mediaEffect: { kind: 'fireworks', intensity: 'vivid' },
		});
		// Ensure input object was not mutated
		expect((base as any).mediaEffect).toBeUndefined();

		const cleared = mergeDriveFilePropertiesWithMediaEffect(withEffect, null);
		expect(cleared).toEqual({
			width: 1280,
			height: 720,
			avgColor: 'rgb(10,20,30)',
		});
		expect('mediaEffect' in cleared).toBe(false);
	});
});

describe('DriveService.updateFile mediaEffect handling', () => {
	const driveFilesRepository = {
		update: vi.fn(),
	};
	const driveFoldersRepository = {
		findOneBy: vi.fn(),
	};
	const usersRepository = {
		findOneByOrFail: vi.fn(),
	};
	const driveFileEntityService = {
		validateFileName: vi.fn(() => true),
		pack: vi.fn(),
	};
	const globalEventService = {
		publishDriveStream: vi.fn(),
	};
	const roleService = {
		getUserPolicies: vi.fn(async () => ({ alwaysMarkNsfw: false })),
		isModerator: vi.fn(async () => false),
	};

	let service: DriveService;

	const localOwner = { id: 'user-1', host: null } as unknown as MiUser;

	function makeDriveFile(overrides: Partial<MiDriveFile> = {}): MiDriveFile {
		return {
			id: 'file-1',
			userId: 'user-1',
			userHost: null,
			name: 'illust.webp',
			type: 'image/webp',
			isSensitive: false,
			properties: { width: 800, height: 600 },
			...overrides,
		} as unknown as MiDriveFile;
	}

	beforeEach(() => {
		vi.clearAllMocks();
		driveFilesRepository.update.mockResolvedValue({});
		driveFileEntityService.pack.mockImplementation(async (id: string) => ({ id }));
		service = new DriveService(
			{} as any, // 1: config
			{} as any, // 2: meta
			usersRepository as any, // 3: usersRepository
			{} as any, // 4: userProfilesRepository
			driveFilesRepository as any, // 5: driveFilesRepository
			driveFoldersRepository as any, // 6: driveFoldersRepository
			{} as any, // 7: fileInfoService
			{} as any, // 8: userEntityService
			driveFileEntityService as any, // 9: driveFileEntityService
			{} as any, // 10: idService
			{} as any, // 11: downloadService
			{} as any, // 12: internalStorageService
			{} as any, // 13: s3Service
			{} as any, // 14: imageProcessingService
			{} as any, // 15: videoProcessingService
			globalEventService as any, // 16: globalEventService
			{} as any, // 17: queueService
			roleService as any, // 18: roleService
			{} as any, // 19: moderationLogService
			{} as any, // 20: driveChart
			{} as any, // 21: perUserDriveChart
			{} as any, // 22: instanceChart
			{} as any, // 23: utilityService
		);
	});

	test('saves and clears mediaEffect into properties jsonb for local image/video files', async () => {
		const file = makeDriveFile();
		await service.updateFile(file, {
			mediaEffect: { kind: 'neko-blue', intensity: 'vivid' },
		}, localOwner);

		expect(driveFilesRepository.update).toHaveBeenCalledWith('file-1', {
			properties: {
				width: 800,
				height: 600,
				mediaEffect: { kind: 'neko-blue', intensity: 'vivid' },
			},
		});

		await service.updateFile(file, {
			mediaEffect: {
				kind: 'flash-text',
				intensity: 'normal',
				text: 'かわいい 尊い',
				textStyle: 'comic',
				textSpeed: 'fast',
				textSize: 'small',
			},
		}, localOwner);

		expect(driveFilesRepository.update).toHaveBeenLastCalledWith('file-1', {
			properties: {
				width: 800,
				height: 600,
				mediaEffect: {
					kind: 'flash-text',
					intensity: 'normal',
					text: 'かわいい 尊い',
					textStyle: 'comic',
					textSpeed: 'fast',
					textSize: 'small',
				},
			},
		});

		await service.updateFile(file, {
			mediaEffect: {
				kind: 'pink-spotlight',
				intensity: 'vivid',
				spotlightColor: 'live',
			},
		}, localOwner);

		expect(driveFilesRepository.update).toHaveBeenLastCalledWith('file-1', {
			properties: {
				width: 800,
				height: 600,
				mediaEffect: {
					kind: 'pink-spotlight',
					intensity: 'vivid',
					spotlightColor: 'live',
				},
			},
		});

		const updatedFile = makeDriveFile({
			properties: {
				width: 800,
				height: 600,
				mediaEffect: { kind: 'neko-blue', intensity: 'vivid' },
			},
		});
		await service.updateFile(updatedFile, { mediaEffect: null }, localOwner);

		expect(driveFilesRepository.update).toHaveBeenLastCalledWith('file-1', {
			properties: {
				width: 800,
				height: 600,
			},
		});
	});

	test('enforces JST availability window for seasonal-limited effects in DriveService.updateFile', async () => {
		vi.useFakeTimers();
		try {
			// Active Christmas window (2026-12-14 JST)
			vi.setSystemTime(new Date('2026-12-14T12:00:00Z'));
			const plainFile = makeDriveFile();
			await service.updateFile(plainFile, {
				mediaEffect: { kind: 'seasonal-limited', intensity: 'normal', seasonalId: 'christmas' },
			}, localOwner);
			expect(driveFilesRepository.update).toHaveBeenLastCalledWith('file-1', {
				properties: {
					width: 800,
					height: 600,
					mediaEffect: { kind: 'seasonal-limited', intensity: 'normal', seasonalId: 'christmas' },
				},
			});

			// Off-season (2026-12-28 JST): new assignment rejected
			vi.setSystemTime(new Date('2026-12-28T12:00:00Z'));
			await expect(service.updateFile(plainFile, {
				mediaEffect: { kind: 'seasonal-limited', intensity: 'normal', seasonalId: 'christmas' },
			}, localOwner)).rejects.toThrow(DriveService.SeasonalMediaEffectUnavailableError);

			// Off-season: intensity-only update on already-assigned file succeeds
			const christmasFile = makeDriveFile({
				properties: {
					width: 800,
					height: 600,
					mediaEffect: { kind: 'seasonal-limited', intensity: 'normal', seasonalId: 'christmas' },
				},
			});
			await service.updateFile(christmasFile, {
				mediaEffect: { kind: 'seasonal-limited', intensity: 'vivid', seasonalId: 'christmas' },
			}, localOwner);
			expect(driveFilesRepository.update).toHaveBeenLastCalledWith('file-1', {
				properties: {
					width: 800,
					height: 600,
					mediaEffect: { kind: 'seasonal-limited', intensity: 'vivid', seasonalId: 'christmas' },
				},
			});
		} finally {
			vi.useRealTimers();
		}
	});

	test('rejects mediaEffect on remote files and non-image/video files', async () => {
		const remoteFile = makeDriveFile({ userHost: 'remote.example' });
		await expect(service.updateFile(remoteFile, {
			mediaEffect: { kind: 'sparkle', intensity: 'normal' },
		}, localOwner)).rejects.toBeInstanceOf(DriveService.UnsupportedMediaEffectFileError);

		const audioFile = makeDriveFile({ type: 'audio/mpeg', name: 'track.mp3' });
		await expect(service.updateFile(audioFile, {
			mediaEffect: { kind: 'sparkle', intensity: 'normal' },
		}, localOwner)).rejects.toBeInstanceOf(DriveService.UnsupportedMediaEffectFileError);

		expect(driveFilesRepository.update).not.toHaveBeenCalled();
	});

	test('does not leak mediaEffect into ActivityPub Document rendering', () => {
		const file = makeDriveFile({
			properties: {
				width: 1200,
				height: 800,
				mediaEffect: { kind: 'fireworks', intensity: 'vivid' },
			},
			comment: 'sample alt',
		});

		const doc = ApRendererService.prototype.renderDocument.call({
			driveFileEntityService: {
				getPublicUrl: () => 'https://neko.blue/files/illust.webp',
			},
		}, file);

		expect(doc).toEqual({
			type: 'Document',
			mediaType: 'image/webp',
			url: 'https://neko.blue/files/illust.webp',
			name: 'sample alt',
			width: 1200,
			height: 800,
			sensitive: false,
		});
		expect('mediaEffect' in doc).toBe(false);
	});
});

describe('media-effect federation viewer link', () => {
	test('builds /fx/:noteId viewer URL and HTML/MFM federation notice', () => {
		expect(buildMediaEffectViewerUrl('https://neko.blue/', 'abc123')).toBe('https://neko.blue/fx/abc123');

		const withText = buildMediaEffectFederationNotice('https://neko.blue', 'abc123', true);
		expect(withText.url).toBe('https://neko.blue/fx/abc123');
		expect(withText.mfm).toBe(`\n\n${MEDIA_EFFECT_FEDERATION_LABEL}: ?[https://neko.blue/fx/abc123](https://neko.blue/fx/abc123)`);
		expect(withText.html).toBe(`<br><br><span class="media-effect-link">${MEDIA_EFFECT_FEDERATION_LABEL}: <a href="https://neko.blue/fx/abc123" rel="nofollow noopener">https://neko.blue/fx/abc123</a></span>`);

		const withoutText = buildMediaEffectFederationNotice('https://neko.blue', 'abc123', false);
		expect(withoutText.mfm).toBe(`${MEDIA_EFFECT_FEDERATION_LABEL}: ?[https://neko.blue/fx/abc123](https://neko.blue/fx/abc123)`);
		expect(withoutText.html).toBe(`<span class="media-effect-link">${MEDIA_EFFECT_FEDERATION_LABEL}: <a href="https://neko.blue/fx/abc123" rel="nofollow noopener">https://neko.blue/fx/abc123</a></span>`);
	});

	test('detects effected media files accurately (including sensitive and non-sensitive helpers)', () => {
		expect(hasMediaEffectFile([
			{ type: 'image/webp', isSensitive: false, properties: { mediaEffect: { kind: 'pink-spotlight', intensity: 'normal' } } },
		])).toBe(true);
		expect(hasMediaEffectFile([
			{ type: 'image/webp', isSensitive: true, properties: { mediaEffect: { kind: 'pink-spotlight', intensity: 'normal' } } },
		])).toBe(true);
		expect(hasMediaEffectFile([
			{ type: 'audio/mpeg', isSensitive: false, properties: { mediaEffect: { kind: 'sparkle', intensity: 'normal' } } },
		])).toBe(false);
		expect(hasMediaEffectFile([
			{ type: 'image/png', isSensitive: false, properties: {} },
		])).toBe(false);

		expect(hasPublicMediaEffectFile([
			{ type: 'image/webp', isSensitive: false, properties: { mediaEffect: { kind: 'pink-spotlight', intensity: 'normal' } } },
		])).toBe(true);
		expect(hasPublicMediaEffectFile([
			{ type: 'image/webp', isSensitive: true, properties: { mediaEffect: { kind: 'pink-spotlight', intensity: 'normal' } } },
		])).toBe(false);
		expect(hasPublicMediaEffectFile([
			{ type: 'image/webp', isSensitive: true, properties: { mediaEffect: { kind: 'pink-spotlight', intensity: 'normal' } } },
			{ type: 'video/mp4', isSensitive: false, properties: { mediaEffect: { kind: 'flash-text', intensity: 'vivid', text: 'LIVE!' } } },
		])).toBe(true);
	});

	function createRendererHarness(options: {
		files?: MiDriveFile[];
		author?: Partial<MiUser> | null;
		renote?: Partial<MiNote> | null;
		ugcVisibilityForVisitor?: 'all' | 'local' | 'none';
	} = {}) {
		const config = { url: 'https://neko.blue' } as any;
		const mfmService = new MfmService(config);
		const apMfmService = new ApMfmService(mfmService);
		const usersRepository = {
			findBy: vi.fn(async () => []),
			findOneBy: vi.fn(async () => options.author === undefined ? {
				id: 'user-1',
				host: null,
				requireSigninToViewContents: false,
				makeNotesFollowersOnlyBefore: null,
				makeNotesHiddenBefore: null,
			} : options.author),
			exists: vi.fn(async () => false),
		};
		const driveFilesRepository = {
			findBy: vi.fn(async () => options.files ?? []),
		};
		const notesRepository = {
			findOneBy: vi.fn(async () => options.renote ?? null),
		};
		const renderer = new ApRendererService(
			config,
			{ ugcVisibilityForVisitor: options.ugcVisibilityForVisitor ?? 'all' } as any,
			usersRepository as any,
			{} as any,
			notesRepository as any,
			driveFilesRepository as any,
			{} as any,
			{ localEmojisCache: { fetch: vi.fn(async () => new Map()) } } as any,
			{ genLocalUserUri: (id: string) => `https://neko.blue/users/${id}` } as any,
			{ getPublicUrl: (f: MiDriveFile) => `https://neko.blue/files/${f.id}` } as any,
			{} as any,
			{} as any,
			apMfmService,
			mfmService,
			{ parse: () => ({ date: new Date('2026-12-06T00:00:00.000Z') }) } as any,
			{} as any,
		);
		return { renderer, usersRepository };
	}

	function makeNote(overrides: Partial<MiNote> = {}): MiNote {
		return {
			id: 'note-fx-1',
			userId: 'user-1',
			text: 'イラスト描きました！',
			cw: null,
			visibility: 'public',
			localOnly: false,
			replyId: null,
			renoteId: null,
			fileIds: ['file-1'],
			tags: [],
			mentions: [],
			mentionedRemoteUsers: '[]',
			emojis: [],
			hasPoll: false,
			...overrides,
		} as unknown as MiNote;
	}

	function makeEffectFile(overrides: Partial<MiDriveFile> = {}): MiDriveFile {
		return {
			id: 'file-1',
			userId: 'user-1',
			userHost: null,
			type: 'image/webp',
			isSensitive: false,
			comment: null,
			properties: {
				width: 1000,
				height: 1000,
				mediaEffect: { kind: 'pink-spotlight', intensity: 'normal' },
			},
			...overrides,
		} as unknown as MiDriveFile;
	}

	test('appends /fx/:noteId silent MFM link and HTML link for public/home non-sensitive effected notes', async () => {
		const { renderer } = createRendererHarness({ files: [makeEffectFile()] });
		const rendered = await renderer.renderNote(makeNote());

		expect(rendered._misskey_content).toBe(
			`イラスト描きました！\n\n${MEDIA_EFFECT_FEDERATION_LABEL}: ?[https://neko.blue/fx/note-fx-1](https://neko.blue/fx/note-fx-1)`,
		);
		expect(rendered.source?.content).toBe(rendered._misskey_content);
		expect(rendered.content).toContain('<br><br><span class="media-effect-link">');
		expect(rendered.content).toContain('href="https://neko.blue/fx/note-fx-1"');

		// Image-only note (no text) omits leading blank line
		const imageOnly = await renderer.renderNote(makeNote({ id: 'note-fx-2', text: null }));
		expect(imageOnly._misskey_content).toBe(
			`${MEDIA_EFFECT_FEDERATION_LABEL}: ?[https://neko.blue/fx/note-fx-2](https://neko.blue/fx/note-fx-2)`,
		);
		expect(imageOnly.content?.startsWith('<span class="media-effect-link">')).toBe(true);

		// CW note with non-sensitive effected media still includes the link
		const cwNote = await renderer.renderNote(makeNote({ id: 'note-fx-cw', cw: 'ネタバレ注意', visibility: 'home' }));
		expect(cwNote._misskey_content).toContain('https://neko.blue/fx/note-fx-cw');
	});

	test('preserves quote-inline when both mediaEffect link and quote exist', async () => {
		const { renderer } = createRendererHarness({
			files: [makeEffectFile()],
			renote: { id: 'quoted-1', uri: null },
		});
		const rendered = await renderer.renderNote(makeNote({ renoteId: 'quoted-1' }));

		expect(rendered.content).toContain('https://neko.blue/fx/note-fx-1');
		expect(rendered.content).toContain('<span class="quote-inline">RE: <a href="https://neko.blue/notes/quoted-1">');
		expect(rendered.content!.indexOf('media-effect-link')).toBeLessThan(rendered.content!.indexOf('quote-inline'));
		expect(rendered._misskey_content).toContain('?[https://neko.blue/fx/note-fx-1](https://neko.blue/fx/note-fx-1)');
	});

	test('includes /fx/:noteId link for sensitive effected notes and omits it for private, signin-required, or non-effect notes', async () => {
		// All effected files sensitive => included with unified label
		const sensitiveHarness = createRendererHarness({
			files: [makeEffectFile({ isSensitive: true })],
		});
		const sensitiveNote = await sensitiveHarness.renderer.renderNote(makeNote());
		expect(sensitiveNote._misskey_content).toBe(
			`イラスト描きました！\n\n${MEDIA_EFFECT_FEDERATION_LABEL}: ?[https://neko.blue/fx/note-fx-1](https://neko.blue/fx/note-fx-1)`,
		);
		expect(sensitiveNote.content).toContain('href="https://neko.blue/fx/note-fx-1"');
		expect(sensitiveNote.sensitive).toBe(true);

		// Mixed: 1 sensitive + 1 non-sensitive effected => included
		const mixedHarness = createRendererHarness({
			files: [
				makeEffectFile({ id: 'file-1', isSensitive: true }),
				makeEffectFile({ id: 'file-2', isSensitive: false }),
			],
		});
		const mixedNote = await mixedHarness.renderer.renderNote(makeNote({ fileIds: ['file-1', 'file-2'] }));
		expect(mixedNote._misskey_content).toContain('https://neko.blue/fx/note-fx-1');

		// Followers-only / specified / localOnly
		const privHarness = createRendererHarness({ files: [makeEffectFile()] });
		for (const overrides of [
			{ visibility: 'followers' as const },
			{ visibility: 'specified' as const },
			{ localOnly: true },
		]) {
			const res = await privHarness.renderer.renderNote(makeNote(overrides));
			expect(res.content).not.toContain('/fx/');
		}

		// Author requires sign-in to view contents
		const signinHarness = createRendererHarness({
			files: [makeEffectFile()],
			author: {
				id: 'user-1',
				requireSigninToViewContents: true,
				makeNotesFollowersOnlyBefore: null,
				makeNotesHiddenBefore: null,
			},
		});
		const signinRes = await signinHarness.renderer.renderNote(makeNote());
		expect(signinRes.content).not.toContain('/fx/');

		// Instance disables visitor UGC visibility
		const noVisitorHarness = createRendererHarness({
			files: [makeEffectFile()],
			ugcVisibilityForVisitor: 'none',
		});
		const noVisitorRes = await noVisitorHarness.renderer.renderNote(makeNote());
		expect(noVisitorRes.content).not.toContain('/fx/');

		// Note without media effect does not query author
		const plainHarness = createRendererHarness({
			files: [makeEffectFile({ properties: { width: 800, height: 600 } })],
		});
		const plainRes = await plainHarness.renderer.renderNote(makeNote());
		expect(plainRes.content).not.toContain('/fx/');
		expect(plainHarness.usersRepository.findOneBy).not.toHaveBeenCalled();
	});

	test('renders /fx/:note HTML with noindex, no OGP image, and no ActivityPub alternate link', async () => {
		const baseProps = {
			version: '2026.11.1-neko.blue.8',
			config: { url: 'https://neko.blue' } as any,
			langs: ['ja-JP'],
			instanceName: 'neko.blue',
			icon: '/favicon.ico',
			appleTouchIcon: '/apple-touch-icon.png',
			themeColor: '#31748f',
			serverErrorImageUrl: '/err.png',
			infoImageUrl: '/info.png',
			notFoundImageUrl: '/404.png',
			instanceUrl: 'https://neko.blue',
			now: 1700000000000,
			federationEnabled: true,
			frontendViteFiles: null,
			frontendBootloaderJs: null,
			frontendBootloaderCss: null,
			frontendEmbedViteFiles: null,
			frontendEmbedBootloaderJs: null,
			frontendEmbedBootloaderCss: null,
		};

		const normalHtml = String(await MediaEffectNotePage({ ...baseProps, preventAiLearning: false }));
		expect(normalHtml).toContain('アニメエフェクト | neko.blue');
		expect(normalHtml).not.toContain('メディアエフェクト');
		expect(normalHtml).toContain('<meta name="robots" content="noindex, nofollow"');
		expect(normalHtml).not.toContain('og:image');
		expect(normalHtml).not.toContain('twitter:card');
		expect(normalHtml).not.toContain('application/activity+json');

		const noAiHtml = String(await MediaEffectNotePage({ ...baseProps, preventAiLearning: true }));
		expect(noAiHtml).toContain('<meta name="robots" content="noindex, nofollow, noai, noimageai"');
		expect(noAiHtml).not.toContain('og:image');
		expect(noAiHtml).not.toContain('application/activity+json');
	});
});
