/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Inject, Injectable } from '@nestjs/common';
import type { DriveFilesRepository } from '@/models/_.js';
import { Endpoint } from '@/server/api/endpoint-base.js';
import { DI } from '@/di-symbols.js';
import { RoleService } from '@/core/RoleService.js';
import { DriveService } from '@/core/DriveService.js';
import {
	MEDIA_EFFECT_INTENSITIES,
	MEDIA_EFFECT_KINDS,
	MEDIA_EFFECT_SEASONAL_IDS,
	MEDIA_EFFECT_SPOTLIGHT_COLORS,
	MEDIA_EFFECT_TEXT_MAX_LENGTH,
	MEDIA_EFFECT_TEXT_SIZES,
	MEDIA_EFFECT_TEXT_SPEEDS,
	MEDIA_EFFECT_TEXT_STYLES,
} from '@/misc/media-effect.js';
import { ApiError } from '../../../error.js';

export const meta = {
	tags: ['drive'],

	requireCredential: true,

	kind: 'write:drive',

	description: 'Update the properties of a drive file.',

	errors: {
		invalidFileName: {
			message: 'Invalid file name.',
			code: 'INVALID_FILE_NAME',
			id: '395e7156-f9f0-475e-af89-53c3c23080c2',
		},

		noSuchFile: {
			message: 'No such file.',
			code: 'NO_SUCH_FILE',
			id: 'e7778c7e-3af9-49cd-9690-6dbc3e6c972d',
		},

		accessDenied: {
			message: 'Access denied.',
			code: 'ACCESS_DENIED',
			id: '01a53b27-82fc-445b-a0c1-b558465a8ed2',
		},

		noSuchFolder: {
			message: 'No such folder.',
			code: 'NO_SUCH_FOLDER',
			id: 'ea8fb7a5-af77-4a08-b608-c0218176cd73',
		},

		restrictedByRole: {
			message: 'This feature is restricted by your role.',
			code: 'RESTRICTED_BY_ROLE',
			id: '7f59dccb-f465-75ab-5cf4-3ce44e3282f7',
		},

		unsupportedMediaEffectFile: {
			message: 'Media effect can only be set on local image or video files.',
			code: 'UNSUPPORTED_MEDIA_EFFECT_FILE',
			id: 'd7a4c6e8-4f2b-4c3e-9a1d-5b8e3f2a1c90',
		},

		seasonalMediaEffectUnavailable: {
			message: 'This seasonal limited media effect is outside its availability period.',
			code: 'SEASONAL_MEDIA_EFFECT_UNAVAILABLE',
			id: 'b8c3f1d2-7a4e-4b90-8e21-9c5d6a1f3e04',
		},
	},
	res: {
		type: 'object',
		optional: false, nullable: false,
		ref: 'DriveFile',
	},
} as const;

export const paramDef = {
	type: 'object',
	properties: {
		fileId: { type: 'string', format: 'misskey:id' },
		folderId: { type: 'string', format: 'misskey:id', nullable: true },
		name: { type: 'string' },
		isSensitive: { type: 'boolean' },
		comment: { type: 'string', nullable: true, maxLength: 512 },
		mediaEffect: {
			type: 'object',
			nullable: true,
			properties: {
				kind: { type: 'string', enum: MEDIA_EFFECT_KINDS },
				intensity: { type: 'string', enum: MEDIA_EFFECT_INTENSITIES },
				spotlightColor: { type: 'string', enum: MEDIA_EFFECT_SPOTLIGHT_COLORS },
				seasonalId: { type: 'string', enum: MEDIA_EFFECT_SEASONAL_IDS },
				text: { type: 'string', maxLength: MEDIA_EFFECT_TEXT_MAX_LENGTH },
				textStyle: { type: 'string', enum: MEDIA_EFFECT_TEXT_STYLES },
				textSpeed: { type: 'string', enum: MEDIA_EFFECT_TEXT_SPEEDS },
				textSize: { type: 'string', enum: MEDIA_EFFECT_TEXT_SIZES },
			},
			required: ['kind', 'intensity'],
		},
	},
	required: ['fileId'],
} as const;

@Injectable()
export default class extends Endpoint<typeof meta, typeof paramDef> { // eslint-disable-line import/no-default-export
	constructor(
		@Inject(DI.driveFilesRepository)
		private driveFilesRepository: DriveFilesRepository,

		private driveService: DriveService,
		private roleService: RoleService,
	) {
		super(meta, paramDef, async (ps, me) => {
			const file = await this.driveFilesRepository.findOneBy({ id: ps.fileId });
			if (file == null) {
				throw new ApiError(meta.errors.noSuchFile);
			}

			if (!await this.roleService.isModerator(me) && (file.userId !== me.id)) {
				throw new ApiError(meta.errors.accessDenied);
			}

			if (ps.mediaEffect !== undefined && (file.userId !== me.id || file.userHost != null || me.host != null)) {
				throw new ApiError(meta.errors.accessDenied);
			}

			let packedFile;

			try {
				packedFile = await this.driveService.updateFile(file, {
					folderId: ps.folderId,
					name: ps.name,
					isSensitive: ps.isSensitive,
					comment: ps.comment,
					mediaEffect: ps.mediaEffect,
				}, me);
			} catch (e) {
				if (e instanceof DriveService.InvalidFileNameError) {
					throw new ApiError(meta.errors.invalidFileName);
				} else if (e instanceof DriveService.NoSuchFolderError) {
					throw new ApiError(meta.errors.noSuchFolder);
				} else if (e instanceof DriveService.CannotUnmarkSensitiveError) {
					throw new ApiError(meta.errors.restrictedByRole);
				} else if (e instanceof DriveService.UnsupportedMediaEffectFileError) {
					throw new ApiError(meta.errors.unsupportedMediaEffectFile);
				} else if (e instanceof DriveService.SeasonalMediaEffectUnavailableError) {
					throw new ApiError(meta.errors.seasonalMediaEffectUnavailable);
				} else {
					throw e;
				}
			}

			return packedFile;
		});
	}
}
