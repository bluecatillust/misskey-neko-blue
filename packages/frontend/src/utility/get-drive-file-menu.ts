/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import * as Misskey from 'misskey-js';
import { defineAsyncComponent } from 'vue';
import { selectDriveFolder } from './drive.js';
import type { MenuItem } from '@/types/menu.js';
import { i18n } from '@/i18n.js';
import { copyToClipboard } from '@/utility/copy-to-clipboard.js';
import * as os from '@/os.js';
import { misskeyApi } from '@/utility/misskey-api.js';
import { prefer } from '@/preferences.js';
import { globalEvents } from '@/events.js';
import { $i } from '@/i.js';
import { canDetectDriveImage, detectDriveImage } from '@/utility/detect-drive-image.js';
import { isPortfolioMediaFile } from '@/utility/portfolio.js';
import {
	canEditDriveFileMediaEffect,
	getDriveFileMediaEffect,
} from '@/utility/media-effect.js';
import type { MediaEffectConfig } from '@/utility/media-effect.js';

function rename(file: Misskey.entities.DriveFile) {
	os.inputText({
		title: i18n.ts.renameFile,
		placeholder: i18n.ts.inputNewFileName,
		default: file.name,
	}).then(({ canceled, result: name }) => {
		if (canceled) return;
		misskeyApi('drive/files/update', {
			fileId: file.id,
			name: name,
		}).then(updated => {
			globalEvents.emit('driveFilesUpdated', [updated]);
		});
	});
}

async function describe(file: Misskey.entities.DriveFile) {
	const { dispose } = await os.popupAsyncWithDialog(import('@/components/MkFileCaptionEditWindow.vue').then(x => x.default), {
		default: file.comment ?? '',
		file: file,
	}, {
		done: caption => {
			misskeyApi('drive/files/update', {
				fileId: file.id,
				comment: caption.length === 0 ? null : caption,
			}).then(updated => {
				globalEvents.emit('driveFilesUpdated', [updated]);
			});
		},
		closed: () => dispose(),
	});
}

async function editMediaEffect(file: Misskey.entities.DriveFile) {
	const { dispose } = await os.popupAsyncWithDialog(import('@/components/MkMediaEffectEditWindow.vue').then(x => x.default), {
		default: getDriveFileMediaEffect(file),
		file,
	}, {
		done: ({ effect }: { effect: MediaEffectConfig | null }) => {
			misskeyApi('drive/files/update', {
				fileId: file.id,
				mediaEffect: effect,
			}).then(updated => {
				globalEvents.emit('driveFilesUpdated', [updated]);
			}).catch((err: any) => {
				os.alert({
					type: 'error',
					title: i18n.ts.error,
					text: err?.message ?? String(err),
				});
			});
		},
		closed: () => dispose(),
	});
}

function move(file: Misskey.entities.DriveFile) {
	selectDriveFolder(null).then(({ canceled, folders }) => {
		if (canceled) return;
		misskeyApi('drive/files/update', {
			fileId: file.id,
			folderId: folders[0] ? folders[0].id : null,
		}).then(updated => {
			globalEvents.emit('driveFilesUpdated', [updated]);
		});
	});
}

function toggleSensitive(file: Misskey.entities.DriveFile) {
	misskeyApi('drive/files/update', {
		fileId: file.id,
		isSensitive: !file.isSensitive,
	}).then(updated => {
		globalEvents.emit('driveFilesUpdated', [updated]);
	}).catch(err => {
		os.alert({
			type: 'error',
			title: i18n.ts.error,
			text: err.message,
		});
	});
}

function copyUrl(file: Misskey.entities.DriveFile) {
	copyToClipboard(file.url);
}

/*
function addApp() {
	alert('not implemented yet');
}
*/
async function deleteFile(file: Misskey.entities.DriveFile) {
	const { canceled } = await os.confirm({
		type: 'warning',
		text: i18n.tsx.driveFileDeleteConfirm({ name: file.name }),
	});
	if (canceled) return;

	await os.apiWithDialog('drive/files/delete', {
		fileId: file.id,
	});

	globalEvents.emit('driveFilesDeleted', [file]);
}

/** 自分のドライブファイルを操作する際のメニュー */
export function getDriveFileMenu(
	file: Misskey.entities.DriveFile,
	moveAction = () => move(file),
	options: { inModal?: boolean; } = {},
): MenuItem[] {
	const _isImage = file.type.startsWith('image/');

	const menuItems: MenuItem[] = [];

	// A regular page window is not registered with the modal focus trap.
	menuItems.push(options.inModal ? {
		text: i18n.ts._fileViewer.title,
		icon: 'ti ti-info-circle',
		action: () => os.pageWindow(`/my/drive/file/${file.id}`, { modal: true }),
	} : {
		type: 'link',
		to: `/my/drive/file/${file.id}`,
		text: i18n.ts._fileViewer.title,
		icon: 'ti ti-info-circle',
	}, { type: 'divider' }, {
		text: i18n.ts.rename,
		icon: 'ti ti-forms',
		action: () => rename(file),
	}, {
		text: i18n.ts.move,
		icon: 'ti ti-folder-symlink',
		action: moveAction,
	}, {
		text: file.isSensitive ? i18n.ts.unmarkAsSensitive : i18n.ts.markAsSensitive,
		icon: file.isSensitive ? 'ti ti-eye' : 'ti ti-eye-exclamation',
		action: () => toggleSensitive(file),
	}, {
		text: i18n.ts.describeFile,
		icon: 'ti ti-text-caption',
		action: () => describe(file),
	});

	if (canEditDriveFileMediaEffect(file, $i?.id, { allowMissingUserId: true })) {
		menuItems.push({
			text: i18n.ts._mediaEffect.setEffect,
			icon: 'ti ti-sparkles',
			action: () => { void editMediaEffect(file); },
		});
	}

	if (canDetectDriveImage(file)) {
		menuItems.push({
			text: '画像判定',
			icon: 'ti ti-scan',
			action: () => detectDriveImage(file),
		});
	}

	if ($i?.portfolioEnabled && isPortfolioMediaFile(file)) {
		menuItems.push({
			text: i18n.ts._portfolio.addFromDriveMenu,
			icon: 'ti ti-layout-collage',
			action: async () => {
				try {
					const res = await os.apiWithDialog('i/portfolio/add-files', {
						fileIds: [file.id],
					});
					os.alert({
						type: 'info',
						text: i18n.tsx._portfolio.addFromDriveResult({ added: res.added, updated: res.updated }),
					});
				} catch {
					// apiWithDialog handles error
				}
			},
		});
	}

	menuItems.push({ type: 'divider' }, {
		text: i18n.ts.createNoteFromTheFile,
		icon: 'ti ti-pencil',
		action: () => os.post({
			initialFiles: [file],
			instant: true,
		}),
	}, {
		text: i18n.ts.copyUrl,
		icon: 'ti ti-link',
		action: () => copyUrl(file),
	}, {
		type: 'a',
		href: file.url,
		target: '_blank',
		text: i18n.ts.download,
		icon: 'ti ti-download',
		download: file.name,
	}, { type: 'divider' }, {
		text: i18n.ts.delete,
		icon: 'ti ti-trash',
		danger: true,
		action: () => deleteFile(file),
	});

	if (prefer.s.devMode) {
		menuItems.push({ type: 'divider' }, {
			icon: 'ti ti-hash',
			text: i18n.ts.copyFileId,
			action: () => {
				copyToClipboard(file.id);
			},
		});
	}

	return menuItems;
}
