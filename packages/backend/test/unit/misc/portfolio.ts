/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { describe, expect, test } from 'vitest';
import {
	PORTFOLIO_MAX_TAG_LENGTH,
	PORTFOLIO_MAX_TAGS_PER_ITEM,
	extractRecentTagsFromRows,
	isNoteEligibleForPortfolio,
	isPortfolioMediaMimeType,
	mergePortfolioTags,
	normalizePortfolioTag,
	normalizePortfolioTags,
	removePortfolioTags,
} from '@/misc/portfolio.js';

describe('portfolio misc utilities', () => {
	test('normalizes individual tags and enforces max length', () => {
		expect(normalizePortfolioTag('  #ミケちゃん  ')).toBe('ミケちゃん');
		expect(normalizePortfolioTag('###  foo   bar  ')).toBe('foo bar');
		expect(normalizePortfolioTag('   ')).toBeNull();
		expect(normalizePortfolioTag('###')).toBeNull();

		const longTag = 'あ'.repeat(PORTFOLIO_MAX_TAG_LENGTH + 15);
		expect(Array.from(normalizePortfolioTag(longTag)!)).toHaveLength(PORTFOLIO_MAX_TAG_LENGTH);
	});

	test('deduplicates tags case-insensitively and enforces max tag count', () => {
		expect(normalizePortfolioTags(['#Cat', 'cat', 'CAT', '犬', '  '])).toEqual(['Cat', '犬']);

		const many = Array.from({ length: PORTFOLIO_MAX_TAGS_PER_ITEM + 5 }, (_, i) => `tag${i}`);
		expect(normalizePortfolioTags(many)).toHaveLength(PORTFOLIO_MAX_TAGS_PER_ITEM);
	});

	test('merges and removes tags case-insensitively', () => {
		expect(mergePortfolioTags(['ミケちゃん', 'Original'], ['original', '衣装差分'])).toEqual([
			'ミケちゃん',
			'Original',
			'衣装差分',
		]);
		expect(removePortfolioTags(['ミケちゃん', 'Original', '衣装差分'], ['#original'])).toEqual([
			'ミケちゃん',
			'衣装差分',
		]);
	});

	test('checks portfolio media MIME types', () => {
		expect(isPortfolioMediaMimeType('image/png')).toBe(true);
		expect(isPortfolioMediaMimeType('image/webp')).toBe(true);
		expect(isPortfolioMediaMimeType('video/mp4')).toBe(true);
		expect(isPortfolioMediaMimeType('audio/mpeg')).toBe(false);
		expect(isPortfolioMediaMimeType('application/pdf')).toBe(false);
	});

	test('validates note eligibility including localOnly and visibility rules', () => {
		const baseNote = {
			userHost: null,
			visibility: 'public',
			localOnly: false,
			replyId: null,
			renoteId: null,
			channelId: null,
			text: '新作',
			fileIds: ['file1'],
		};

		expect(isNoteEligibleForPortfolio(baseNote, false)).toBe(true);
		expect(isNoteEligibleForPortfolio({ ...baseNote, visibility: 'home' }, false)).toBe(false);
		expect(isNoteEligibleForPortfolio({ ...baseNote, visibility: 'home' }, true)).toBe(true);
		expect(isNoteEligibleForPortfolio({ ...baseNote, localOnly: true }, true)).toBe(false);
		expect(isNoteEligibleForPortfolio({ ...baseNote, visibility: 'followers' }, true)).toBe(false);
		expect(isNoteEligibleForPortfolio({ ...baseNote, visibility: 'specified' }, true)).toBe(false);
		expect(isNoteEligibleForPortfolio({ ...baseNote, replyId: 'n1' }, true)).toBe(false);
		expect(isNoteEligibleForPortfolio({ ...baseNote, channelId: 'ch1' }, true)).toBe(false);
		expect(isNoteEligibleForPortfolio({ ...baseNote, userHost: 'remote.example' }, true)).toBe(false);
		expect(isNoteEligibleForPortfolio({ ...baseNote, renoteId: 'rn1', text: null, fileIds: [] }, true)).toBe(false);
		// Quote note with attachment is eligible
		expect(isNoteEligibleForPortfolio({ ...baseNote, renoteId: 'rn1', text: '引用', fileIds: ['file1'] }, true)).toBe(true);
	});

	test('extracts up to 5 recent deduplicated tags', () => {
		const rows = [
			{ tags: ['ミケちゃん', 'オリジナル'] },
			{ tags: ['original', '衣装差分', 'FA'] },
			{ tags: ['メイキング', '背景', '落書き'] },
		];
		expect(extractRecentTagsFromRows(rows, 5)).toEqual([
			'ミケちゃん',
			'オリジナル',
			'original',
			'衣装差分',
			'FA',
		]);

		const dupRows = [
			{ tags: ['Cat', 'Dog'] },
			{ tags: ['cat', 'Bird'] },
			{ tags: ['DOG', 'Fish', 'Fox', 'Wolf'] },
		];
		expect(extractRecentTagsFromRows(dupRows, 5)).toEqual([
			'Cat',
			'Dog',
			'Bird',
			'Fish',
			'Fox',
		]);
	});
});
