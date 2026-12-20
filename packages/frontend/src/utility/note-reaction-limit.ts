/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

export const MULTIPLE_REACTION_MAX_COUNT = 5;
export const SINGLE_REACTION_MAX_COUNT = 1;

const MULTIPLE_REACTION_ALLOWED_REMOTE_HOSTS = new Set([
	'fedibird.com',
]);

export function getNoteMaxReactionCount(noteUserHost: string | null | undefined): number {
	if (noteUserHost == null) return MULTIPLE_REACTION_MAX_COUNT;
	return MULTIPLE_REACTION_ALLOWED_REMOTE_HOSTS.has(noteUserHost.trim().toLowerCase())
		? MULTIPLE_REACTION_MAX_COUNT
		: SINGLE_REACTION_MAX_COUNT;
}

export function allowsMultipleReactionsOnNote(noteUserHost: string | null | undefined): boolean {
	return getNoteMaxReactionCount(noteUserHost) > 1;
}
