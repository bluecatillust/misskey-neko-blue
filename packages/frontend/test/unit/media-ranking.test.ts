/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { describe, expect, test } from 'vitest';
import {
	buildMediaRankingShareText,
	collectMediaRankingFiles,
	getDefaultCustomDateRange,
	parseDateInputValue,
	resolveMediaRankingDateRange,
	selectTopNoteIds,
} from '@/utility/media-ranking.js';

describe('media-ranking utility', () => {
	const fixedNow = new Date(2026, 10, 29, 11, 30, 0, 0); // 2026-11-29 local

	test('resolves 7d and 30d preset date ranges inclusively', () => {
		const r7 = resolveMediaRankingDateRange('7d', { now: fixedNow, allLabel: '全期間' });
		expect(r7.label).toBe('2026/11/23〜2026/11/29');
		expect(r7.sinceDate).toBe(new Date(2026, 10, 23, 0, 0, 0, 0).getTime());
		expect(r7.untilDate).toBe(new Date(2026, 10, 29, 23, 59, 59, 999).getTime());

		const r30 = resolveMediaRankingDateRange('30d', { now: fixedNow, allLabel: '全期間' });
		expect(r30.label).toBe('2026/10/31〜2026/11/29');
		expect(r30.sinceDate).toBe(new Date(2026, 9, 31, 0, 0, 0, 0).getTime());
		expect(r30.untilDate).toBe(new Date(2026, 10, 29, 23, 59, 59, 999).getTime());
	});

	test('resolves thisMonth, lastMonth, thisYear, and all presets', () => {
		const thisMonth = resolveMediaRankingDateRange('thisMonth', { now: fixedNow, allLabel: '全期間' });
		expect(thisMonth.label).toBe('2026/11/01〜2026/11/29');
		expect(thisMonth.sinceDate).toBe(new Date(2026, 10, 1, 0, 0, 0, 0).getTime());

		const lastMonth = resolveMediaRankingDateRange('lastMonth', { now: fixedNow, allLabel: '全期間' });
		expect(lastMonth.label).toBe('2026/10/01〜2026/10/31');
		expect(lastMonth.sinceDate).toBe(new Date(2026, 9, 1, 0, 0, 0, 0).getTime());
		expect(lastMonth.untilDate).toBe(new Date(2026, 9, 31, 23, 59, 59, 999).getTime());

		const janNow = new Date(2026, 0, 15, 9, 0, 0, 0);
		const decLastMonth = resolveMediaRankingDateRange('lastMonth', { now: janNow, allLabel: '全期間' });
		expect(decLastMonth.label).toBe('2025/12/01〜2025/12/31');

		const thisYear = resolveMediaRankingDateRange('thisYear', { now: fixedNow, allLabel: '全期間' });
		expect(thisYear.label).toBe('2026/01/01〜2026/11/29');

		const all = resolveMediaRankingDateRange('all', { now: fixedNow, allLabel: '全期間' });
		expect(all).toEqual({ label: '全期間' });
	});

	test('resolves custom date ranges and detects inverted ranges', () => {
		const normal = resolveMediaRankingDateRange('custom', {
			customStart: '2026-11-01',
			customEnd: '2026-11-15',
			allLabel: '全期間',
		});
		expect(normal.invalid).toBeUndefined();
		expect(normal.label).toBe('2026/11/01〜2026/11/15');
		expect(normal.sinceDate).toBe(new Date(2026, 10, 1, 0, 0, 0, 0).getTime());
		expect(normal.untilDate).toBe(new Date(2026, 10, 15, 23, 59, 59, 999).getTime());

		const singleDay = resolveMediaRankingDateRange('custom', {
			customStart: '2026-11-10',
			customEnd: '2026-11-10',
			allLabel: '全期間',
		});
		expect(singleDay.label).toBe('2026/11/10');

		const startOnly = resolveMediaRankingDateRange('custom', {
			customStart: '2026-11-10',
			customEnd: '',
			allLabel: '全期間',
		});
		expect(startOnly.label).toBe('2026/11/10〜');
		expect(startOnly.untilDate).toBeUndefined();

		const endOnly = resolveMediaRankingDateRange('custom', {
			customStart: '',
			customEnd: '2026-11-10',
			allLabel: '全期間',
		});
		expect(endOnly.label).toBe('〜2026/11/10');
		expect(endOnly.sinceDate).toBeUndefined();

		const inverted = resolveMediaRankingDateRange('custom', {
			customStart: '2026-11-20',
			customEnd: '2026-11-10',
			allLabel: '全期間',
		});
		expect(inverted.invalid).toBe(true);
	});

	test('rejects invalid calendar dates in parseDateInputValue', () => {
		expect(parseDateInputValue('2026-02-31')).toBeNull();
		expect(parseDateInputValue('not-a-date')).toBeNull();
		expect(parseDateInputValue('2026-11-29')?.getDate()).toBe(29);
		expect(getDefaultCustomDateRange(fixedNow)).toEqual({
			start: '2026-10-31',
			end: '2026-11-29',
		});
	});

	test('selects TOP4 / TOP10 presets and deduplicates attached DriveFiles in rank order', () => {
		const items = [
			{ noteId: 'n1', file: { id: 'f1' } },
			{ noteId: 'n2', file: { id: 'f2' } },
			{ noteId: 'n3', file: { id: 'f2' } },
			{ noteId: 'n4', file: { id: 'f4' } },
			{ noteId: 'n5', file: { id: 'f5' } },
		];

		expect(selectTopNoteIds(items, 4)).toEqual(['n1', 'n2', 'n3', 'n4']);
		expect(selectTopNoteIds(items, 10)).toEqual(['n1', 'n2', 'n3', 'n4', 'n5']);

		const selected = new Set(['n1', 'n2', 'n3', 'n5']);
		expect(collectMediaRankingFiles(items, selected)).toEqual([
			{ id: 'f1' },
			{ id: 'f2' },
			{ id: 'f5' },
		]);
		expect(collectMediaRankingFiles(items, selected, 2)).toEqual([
			{ id: 'f1' },
			{ id: 'f2' },
		]);
	});

	test('builds share text with title and period only', () => {
		const text = buildMediaRankingShareText(
			period => `メディア投稿ランキング！（${period}）`,
			'2026/11/01〜2026/11/29',
		);
		expect(text).toBe('メディア投稿ランキング！（2026/11/01〜2026/11/29）');
		expect(text).not.toContain('http');
	});
});
