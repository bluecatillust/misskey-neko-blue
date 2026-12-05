/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
	MEDIA_EFFECT_INTENSITIES,
	MEDIA_EFFECT_KINDS,
	isMediaEffectSupportedMime,
	mergeDriveFilePropertiesWithMediaEffect,
	normalizeDriveFileMediaEffect,
} from '@/misc/media-effect.js';
import { DriveService } from '@/core/DriveService.js';
import { ApRendererService } from '@/core/activitypub/ApRendererService.js';
import type { MiDriveFile } from '@/models/DriveFile.js';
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
		expect(MEDIA_EFFECT_KINDS).toHaveLength(18);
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
				} else {
					expect(normalizeDriveFileMediaEffect({ kind, intensity })).toEqual({ kind, intensity });
				}
			}
			const fallback = normalizeDriveFileMediaEffect({ kind, intensity: 'unknown' });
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
		// Non-flash-text strips extra text properties
		expect(normalizeDriveFileMediaEffect({
			kind: 'white-splash',
			intensity: 'normal',
			text: 'ignored',
			textStyle: 'horror',
		})).toEqual({
			kind: 'white-splash',
			intensity: 'normal',
		});
		expect(normalizeDriveFileMediaEffect({ kind: 'invalid', intensity: 'normal' })).toBeNull();
		expect(normalizeDriveFileMediaEffect(null)).toBeNull();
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
