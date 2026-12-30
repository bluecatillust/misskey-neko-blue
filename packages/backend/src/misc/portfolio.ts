/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

export const PORTFOLIO_MAX_PINNED = 8;
export const PORTFOLIO_MAX_TAGS_PER_ITEM = 20;
export const PORTFOLIO_MAX_TAG_LENGTH = 50;
export const PORTFOLIO_RECENT_TAGS_LIMIT = 5;
export const PORTFOLIO_MAX_IMPORT_LIMIT = 500;
export const PORTFOLIO_DEFAULT_IMPORT_LIMIT = 200;

export type PortfolioSort = 'newest' | 'oldest' | 'reactions';

export type PortfolioNoteInput = {
	enabled?: boolean;
	tags?: string[];
	fileOverrides?: Record<string, {
		exclude?: boolean;
		tags?: string[];
	}>;
};

export function isPortfolioMediaMimeType(type: string): boolean {
	return type.startsWith('image/') || type.startsWith('video/');
}

export function normalizePortfolioTag(raw: string): string | null {
	if (typeof raw !== 'string') return null;
	const trimmed = raw
		.trim()
		.replace(/^#+/, '')
		.replace(/\s+/g, ' ')
		.trim();
	if (trimmed.length === 0) return null;
	const chars = Array.from(trimmed);
	return chars.length > PORTFOLIO_MAX_TAG_LENGTH
		? chars.slice(0, PORTFOLIO_MAX_TAG_LENGTH).join('')
		: trimmed;
}

export function normalizePortfolioTags(tags: readonly string[] | null | undefined): string[] {
	if (!tags || tags.length === 0) return [];
	const seen = new Set<string>();
	const result: string[] = [];
	for (const raw of tags) {
		const normalized = normalizePortfolioTag(raw);
		if (normalized == null) continue;
		const key = normalized.toLowerCase();
		if (seen.has(key)) continue;
		seen.add(key);
		result.push(normalized);
		if (result.length >= PORTFOLIO_MAX_TAGS_PER_ITEM) break;
	}
	return result;
}

export function mergePortfolioTags(existing: readonly string[], additions: readonly string[]): string[] {
	return normalizePortfolioTags([...existing, ...additions]);
}

export function removePortfolioTags(existing: readonly string[], removals: readonly string[]): string[] {
	const removeKeys = new Set(
		normalizePortfolioTags(removals).map(tag => tag.toLowerCase()),
	);
	if (removeKeys.size === 0) return [...existing];
	return existing.filter(tag => !removeKeys.has(tag.toLowerCase()));
}

export function isNoteEligibleForPortfolio(note: {
	userHost: string | null;
	visibility: string;
	localOnly: boolean;
	replyId: string | null;
	renoteId: string | null;
	channelId: string | null;
	text: string | null;
	fileIds: string[];
}, includeHome: boolean): boolean {
	if (note.userHost != null) return false;
	if (note.localOnly) return false;
	if (note.replyId != null) return false;
	if (note.channelId != null) return false;

	const isPureRenote = note.renoteId != null && note.text == null && note.fileIds.length === 0;
	if (isPureRenote) return false;

	if (note.visibility === 'public') return true;
	if (includeHome && note.visibility === 'home') return true;
	return false;
}

export function extractRecentTagsFromRows(rows: readonly { tags: string[] }[], limit = PORTFOLIO_RECENT_TAGS_LIMIT): string[] {
	const seen = new Set<string>();
	const result: string[] = [];
	for (const row of rows) {
		if (!Array.isArray(row.tags)) continue;
		for (const raw of row.tags) {
			const normalized = normalizePortfolioTag(raw);
			if (normalized == null) continue;
			const key = normalized.toLowerCase();
			if (seen.has(key)) continue;
			seen.add(key);
			result.push(normalized);
			if (result.length >= limit) return result;
		}
	}
	return result;
}
