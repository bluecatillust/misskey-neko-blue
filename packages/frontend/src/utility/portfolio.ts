/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import type * as Misskey from 'misskey-js';

export const PORTFOLIO_MAX_TAGS = 20;
export const PORTFOLIO_MAX_TAG_LENGTH = 50;
export const PORTFOLIO_RECENT_TAGS_LIMIT = 5;
export const PORTFOLIO_MAX_PINNED = 8;

export type PortfolioItem = Misskey.entities.UsersPortfolioItemsResponse['items'][number];
export type PortfolioTagSummary = Misskey.entities.UsersPortfolioTagsResponse[number];
export type PortfolioSort = 'newest' | 'oldest' | 'reactions';
export type PortfolioLayout = 'masonry' | 'square' | 'magazine' | 'museum' | 'justified';
export type MagazineTileVariant = 'hero' | 'wide' | 'tall' | 'normal';

const VALID_SORTS = new Set<PortfolioSort>(['newest', 'oldest', 'reactions']);
const VALID_LAYOUTS = new Set<PortfolioLayout>(['masonry', 'square', 'magazine', 'museum', 'justified']);

export function isPortfolioMediaFile(file: Pick<Misskey.entities.DriveFile, 'type'>): boolean {
	return file.type.startsWith('image/') || file.type.startsWith('video/');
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
		if (result.length >= PORTFOLIO_MAX_TAGS) break;
	}
	return result;
}

export function mergeRecentPortfolioTags(existing: readonly string[], additions: readonly string[], limit = PORTFOLIO_RECENT_TAGS_LIMIT): string[] {
	const seen = new Set<string>();
	const result: string[] = [];
	for (const raw of [...additions, ...existing]) {
		const normalized = normalizePortfolioTag(raw);
		if (normalized == null) continue;
		const key = normalized.toLowerCase();
		if (seen.has(key)) continue;
		seen.add(key);
		result.push(normalized);
		if (result.length >= limit) break;
	}
	return result;
}

export function parsePortfolioTagsFromSearch(search: string): string[] {
	if (!search) return [];
	const params = new URLSearchParams(search);
	const rawValues = params.getAll('tag');
	const split: string[] = [];
	for (const value of rawValues) {
		for (const part of value.split(',')) {
			split.push(part);
		}
	}
	return normalizePortfolioTags(split);
}

export function parsePortfolioStateFromSearch(search: string): {
	tags: string[];
	untaggedOnly: boolean;
	sort: PortfolioSort;
	layout: PortfolioLayout;
} {
	const params = new URLSearchParams(search || '');
	const rawUntagged = params.get('untagged');
	const untaggedOnly = rawUntagged === '1' || rawUntagged === 'true';
	const tags = untaggedOnly ? [] : parsePortfolioTagsFromSearch(search);
	const rawSort = params.get('sort') as PortfolioSort | null;
	const rawLayout = params.get('layout') as PortfolioLayout | null;

	return {
		tags,
		untaggedOnly,
		sort: rawSort != null && VALID_SORTS.has(rawSort) ? rawSort : 'newest',
		layout: rawLayout != null && VALID_LAYOUTS.has(rawLayout) ? rawLayout : 'masonry',
	};
}

export function buildPortfolioShareUrl(
	origin: string,
	username: string,
	tags: readonly string[],
	options: {
		untaggedOnly?: boolean;
		sort?: PortfolioSort;
		layout?: PortfolioLayout;
		includeDefaults?: boolean;
	} = {},
): string {
	const normalized = options.untaggedOnly ? [] : normalizePortfolioTags(tags);
	const base = `${origin.replace(/\/$/, '')}/@${username}/portfolio`;
	const queryParts: string[] = [];

	if (options.untaggedOnly) {
		queryParts.push('untagged=1');
	} else {
		for (const tag of normalized) {
			queryParts.push(`tag=${encodeURIComponent(tag)}`);
		}
	}
	if (options.sort && (options.includeDefaults || options.sort !== 'newest')) {
		queryParts.push(`sort=${encodeURIComponent(options.sort)}`);
	}
	if (options.layout && (options.includeDefaults || options.layout !== 'masonry')) {
		queryParts.push(`layout=${encodeURIComponent(options.layout)}`);
	}

	return queryParts.length > 0 ? `${base}?${queryParts.join('&')}` : base;
}

export function togglePortfolioFilterTag(
	selectedTags: readonly string[],
	tag: string,
	multiSelect: boolean,
): string[] {
	const key = tag.toLowerCase();
	if (multiSelect) {
		const exists = selectedTags.some(t => t.toLowerCase() === key);
		return exists
			? selectedTags.filter(t => t.toLowerCase() !== key)
			: [...selectedTags, tag];
	}
	if (selectedTags.length === 1 && selectedTags[0].toLowerCase() === key) {
		return [];
	}
	return [tag];
}

export function getMagazineTileVariant(index: number): MagazineTileVariant {
	const slot = index % 10;
	if (slot === 0) return 'hero';
	if (slot === 5) return 'wide';
	if (slot === 7) return 'tall';
	return 'normal';
}

export function getJustifiedItemStyle(
	file: Pick<Misskey.entities.DriveFile, 'properties'>,
	targetRowHeight = 240,
): { flexGrow: string; flexBasis: string; aspectRatio: string; } {
	const w = file.properties?.width;
	const h = file.properties?.height;
	const rawRatio = w && h && w > 0 && h > 0 ? w / h : 1;
	const ratio = Math.min(Math.max(rawRatio, 0.55), 2.4);
	return {
		flexGrow: `${Math.round(ratio * 100)}`,
		flexBasis: `${Math.round(targetRowHeight * ratio)}px`,
		aspectRatio: `${ratio}`,
	};
}

export function isPortfolioItemMasked(
	item: Pick<PortfolioItem, 'file' | 'note'>,
	revealAll: boolean,
	revealedIds: ReadonlySet<string>,
	itemId: string,
): boolean {
	const needsMask = item.file.isSensitive || (item.note?.cw != null && item.note.cw.length > 0);
	if (!needsMask) return false;
	if (revealAll) return false;
	return !revealedIds.has(itemId);
}

export function getPortfolioImageSrc(
	file: Pick<Misskey.entities.DriveFile, 'url' | 'thumbnailUrl' | 'type' | 'isSensitive'>,
	options: {
		raw?: boolean;
		loadRawImages?: boolean;
		disableShowingAnimatedImages?: boolean;
		resolveStaticImageUrl?: (url: string) => string;
	} = {},
): string {
	if (options.raw || options.loadRawImages) {
		return file.url;
	}
	if (options.disableShowingAnimatedImages) {
		return options.resolveStaticImageUrl ? options.resolveStaticImageUrl(file.url) : file.url;
	}
	if (['image/gif', 'image/webp'].includes(file.type) || (file.isSensitive && file.type === 'image/apng')) {
		return file.url;
	}
	return file.thumbnailUrl ?? file.url;
}
