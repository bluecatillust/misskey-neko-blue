/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { describe, expect, test } from 'vitest';
import {
	buildPortfolioShareUrl,
	getPortfolioImageSrc,
	isPortfolioItemMasked,
	isPortfolioMediaFile,
	mergeRecentPortfolioTags,
	normalizePortfolioTags,
	parsePortfolioTagsFromSearch,
} from '@/utility/portfolio.js';

describe('portfolio frontend utility', () => {
	test('normalizes tags and merges recent 5 deduplicated tags', () => {
		expect(normalizePortfolioTags(['#ミケちゃん', 'ミケちゃん', '  衣装差分 '])).toEqual(['ミケちゃん', '衣装差分']);

		expect(mergeRecentPortfolioTags(
			['A', 'B', 'C', 'D', 'E'],
			['c', 'F'],
		)).toEqual(['c', 'F', 'A', 'B', 'D']);
	});

	test('builds and parses multi-tag share URLs', () => {
		const url = buildPortfolioShareUrl('https://neko.blue/', 'bluecat', ['ミケちゃん', '衣装差分']);
		expect(url).toBe('https://neko.blue/@bluecat/portfolio?tag=%E3%83%9F%E3%82%B1%E3%81%A1%E3%82%83%E3%82%93&tag=%E8%A1%A3%E8%A3%85%E5%B7%AE%E5%88%86');

		const parsed = parsePortfolioTagsFromSearch(new URL(url).search);
		expect(parsed).toEqual(['ミケちゃん', '衣装差分']);
		expect(buildPortfolioShareUrl('https://neko.blue', 'bluecat', [])).toBe('https://neko.blue/@bluecat/portfolio');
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
