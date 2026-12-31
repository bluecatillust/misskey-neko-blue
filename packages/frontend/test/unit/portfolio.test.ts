/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { describe, expect, test } from 'vitest';
import {
	buildPortfolioShareUrl,
	getJustifiedItemStyle,
	getMagazineTileVariant,
	getPortfolioImageSrc,
	isPortfolioItemMasked,
	isPortfolioMediaFile,
	mergeRecentPortfolioTags,
	normalizePortfolioTags,
	parsePortfolioStateFromSearch,
	parsePortfolioTagsFromSearch,
	togglePortfolioFilterTag,
} from '@/utility/portfolio.js';

describe('portfolio frontend utility', () => {
	test('normalizes tags and merges recent 5 deduplicated tags', () => {
		expect(normalizePortfolioTags(['#ミケちゃん', 'ミケちゃん', '  衣装差分 '])).toEqual(['ミケちゃん', '衣装差分']);

		expect(mergeRecentPortfolioTags(
			['A', 'B', 'C', 'D', 'E'],
			['c', 'F'],
		)).toEqual(['c', 'F', 'A', 'B', 'D']);
	});

	test('builds and parses share URLs with tags, sort, and layout', () => {
		const url = buildPortfolioShareUrl('https://neko.blue/', 'bluecat', ['ミケちゃん', '衣装差分'], {
			sort: 'reactions',
			layout: 'magazine',
		});
		expect(url).toBe('https://neko.blue/@bluecat/portfolio?tag=%E3%83%9F%E3%82%B1%E3%81%A1%E3%82%83%E3%82%93&tag=%E8%A1%A3%E8%A3%85%E5%B7%AE%E5%88%86&sort=reactions&layout=magazine');

		const parsedTags = parsePortfolioTagsFromSearch(new URL(url).search);
		expect(parsedTags).toEqual(['ミケちゃん', '衣装差分']);

		const parsedState = parsePortfolioStateFromSearch(new URL(url).search);
		expect(parsedState).toEqual({
			tags: ['ミケちゃん', '衣装差分'],
			untaggedOnly: false,
			sort: 'reactions',
			layout: 'magazine',
		});

		const untaggedUrl = buildPortfolioShareUrl('https://neko.blue', 'bluecat', ['ignored'], {
			untaggedOnly: true,
			sort: 'oldest',
			layout: 'museum',
		});
		expect(untaggedUrl).toBe('https://neko.blue/@bluecat/portfolio?untagged=1&sort=oldest&layout=museum');
		expect(parsePortfolioStateFromSearch(new URL(untaggedUrl).search)).toEqual({
			tags: [],
			untaggedOnly: true,
			sort: 'oldest',
			layout: 'museum',
		});

		const withDefaults = buildPortfolioShareUrl('https://neko.blue', 'bluecat', [], {
			sort: 'newest',
			layout: 'masonry',
			includeDefaults: true,
		});
		expect(withDefaults).toBe('https://neko.blue/@bluecat/portfolio?sort=newest&layout=masonry');

		const invalidState = parsePortfolioStateFromSearch('?sort=unknown&layout=invalid');
		expect(invalidState).toEqual({
			tags: [],
			untaggedOnly: false,
			sort: 'newest',
			layout: 'masonry',
		});
	});

	test('toggles filter tags in single-select and multi-select modes', () => {
		// Single-select (default): switches tag, or clears when clicking active tag again
		expect(togglePortfolioFilterTag([], 'あおねこ', false)).toEqual(['あおねこ']);
		expect(togglePortfolioFilterTag(['あおねこ'], 'あかねこ', false)).toEqual(['あかねこ']);
		expect(togglePortfolioFilterTag(['あかねこ'], 'あかねこ', false)).toEqual([]);
		expect(togglePortfolioFilterTag(['A', 'B'], 'a', false)).toEqual(['a']);

		// Multi-select: adds and removes tags independently (case-insensitive)
		expect(togglePortfolioFilterTag([], 'あおねこ', true)).toEqual(['あおねこ']);
		expect(togglePortfolioFilterTag(['あおねこ'], 'あかねこ', true)).toEqual(['あおねこ', 'あかねこ']);
		expect(togglePortfolioFilterTag(['あおねこ', 'あかねこ'], 'あおねこ', true)).toEqual(['あかねこ']);
	});

	test('computes magazine tile variants and justified row styles', () => {
		expect(getMagazineTileVariant(0)).toBe('hero');
		expect(getMagazineTileVariant(5)).toBe('wide');
		expect(getMagazineTileVariant(7)).toBe('tall');
		expect(getMagazineTileVariant(1)).toBe('normal');

		const style = getJustifiedItemStyle({ properties: { width: 1600, height: 800 } }, 240);
		expect(style).toEqual({
			flexGrow: '200',
			flexBasis: '480px',
			aspectRatio: '2',
		});
	});

	test('evaluates sensitive and CW masking independently of login state', () => {
		const safeItem = {
			file: { isSensitive: false } as any,
			note: { cw: null } as any,
		};
		const sensitiveItem = {
			file: { isSensitive: true } as any,
			note: null,
		};
		const cwItem = {
			file: { isSensitive: false } as any,
			note: { cw: 'ネタバレ注意' } as any,
		};

		expect(isPortfolioItemMasked(safeItem, false, new Set(), '1')).toBe(false);
		expect(isPortfolioItemMasked(sensitiveItem, false, new Set(), '2')).toBe(true);
		expect(isPortfolioItemMasked(sensitiveItem, true, new Set(), '2')).toBe(false);
		expect(isPortfolioItemMasked(sensitiveItem, false, new Set(['2']), '2')).toBe(false);
		expect(isPortfolioItemMasked(cwItem, false, new Set(), '3')).toBe(true);
		expect(isPortfolioItemMasked(cwItem, true, new Set(), '3')).toBe(false);
	});

	test('resolves media file types and image source URLs', () => {
		expect(isPortfolioMediaFile({ type: 'image/webp' })).toBe(true);
		expect(isPortfolioMediaFile({ type: 'video/mp4' })).toBe(true);
		expect(isPortfolioMediaFile({ type: 'audio/ogg' })).toBe(false);

		expect(getPortfolioImageSrc({
			url: 'https://neko.blue/files/orig.webp',
			thumbnailUrl: 'https://neko.blue/files/thumb.webp',
			type: 'image/webp',
			isSensitive: false,
		})).toBe('https://neko.blue/files/orig.webp');

		expect(getPortfolioImageSrc({
			url: 'https://neko.blue/files/orig.png',
			thumbnailUrl: 'https://neko.blue/files/thumb.webp',
			type: 'image/png',
			isSensitive: false,
		})).toBe('https://neko.blue/files/thumb.webp');
	});
});
