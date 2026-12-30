/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { describe, expect, test } from 'vitest';
import {
	NEW_YEAR_GREETING_QUERY_PARAM,
	NEW_YEAR_GREETING_STORAGE_KEY,
	getJstYearMonthDay,
	isNewYearGreetingPeriod,
	isNewYearGreetingPreviewQuery,
	resolveNewYearGreetingDecision,
	shouldPlayNewYearGreetingEffect,
} from '@/utility/new-year-greeting.js';

describe('new-year-greeting utility', () => {
	test('uses JST boundaries for Jan 1 00:00 through Jan 8 23:59:59.999', () => {
		const beforeNewYear = new Date('2026-12-31T14:59:59.999Z'); // 2026-12-31 23:59:59.999 JST
		const startOfNewYear = new Date('2026-12-31T15:00:00.000Z'); // 2027-01-01 00:00:00.000 JST
		const endOfPeriod = new Date('2027-01-08T14:59:59.999Z'); // 2027-01-08 23:59:59.999 JST
		const afterPeriod = new Date('2027-01-08T15:00:00.000Z'); // 2027-01-09 00:00:00.000 JST

		expect(getJstYearMonthDay(beforeNewYear)).toEqual({ year: 2026, month: 12, day: 31 });
		expect(getJstYearMonthDay(startOfNewYear)).toEqual({ year: 2027, month: 1, day: 1 });
		expect(getJstYearMonthDay(endOfPeriod)).toEqual({ year: 2027, month: 1, day: 8 });
		expect(getJstYearMonthDay(afterPeriod)).toEqual({ year: 2027, month: 1, day: 9 });

		expect(isNewYearGreetingPeriod(beforeNewYear)).toBe(false);
		expect(isNewYearGreetingPeriod(startOfNewYear)).toBe(true);
		expect(isNewYearGreetingPeriod(endOfPeriod)).toBe(true);
		expect(isNewYearGreetingPeriod(afterPeriod)).toBe(false);
	});

	test('shows once per year per browser and resets automatically the following year', () => {
		const newYear2027 = new Date('2026-12-31T15:00:00.000Z');
		const newYear2028 = new Date('2027-12-31T15:00:00.000Z');

		expect(NEW_YEAR_GREETING_STORAGE_KEY).toBe('newYearGreetingSeenYear');
		expect(NEW_YEAR_GREETING_QUERY_PARAM).toBe('newYearGreeting');

		expect(resolveNewYearGreetingDecision({ now: newYear2027, seenYear: null })).toEqual({
			shouldShow: true,
			year: 2027,
			isPreview: false,
		});

		expect(resolveNewYearGreetingDecision({ now: newYear2027, seenYear: '2026' })).toEqual({
			shouldShow: true,
			year: 2027,
			isPreview: false,
		});

		expect(resolveNewYearGreetingDecision({ now: newYear2027, seenYear: '2027' })).toEqual({
			shouldShow: false,
			year: 2027,
			isPreview: false,
		});

		expect(resolveNewYearGreetingDecision({ now: newYear2028, seenYear: '2027' })).toEqual({
			shouldShow: true,
			year: 2028,
			isPreview: false,
		});
	});

	test('skips /miauth paths during normal visits and supports preview query override', () => {
		const dec31 = new Date('2026-12-31T00:00:00.000Z'); // 2026-12-31 09:00 JST
		const jan2 = new Date('2027-01-02T00:00:00.000Z'); // 2027-01-02 09:00 JST

		expect(resolveNewYearGreetingDecision({
			now: jan2,
			seenYear: null,
			pathname: '/miauth/session-123',
		})).toEqual({
			shouldShow: false,
			year: 2027,
			isPreview: false,
		});

		expect(isNewYearGreetingPreviewQuery('?newYearGreeting=1')).toBe(true);
		expect(isNewYearGreetingPreviewQuery('?newYearGreeting=true')).toBe(true);
		expect(isNewYearGreetingPreviewQuery('?newYearGreeting=YES')).toBe(true);
		expect(isNewYearGreetingPreviewQuery(new URLSearchParams('newYearGreeting=1'))).toBe(true);
		expect(isNewYearGreetingPreviewQuery('?newYearGreeting=0')).toBe(false);
		expect(isNewYearGreetingPreviewQuery('?newYearGreeting=false')).toBe(false);
		expect(isNewYearGreetingPreviewQuery('?newYearGreeting=invalid')).toBe(false);
		expect(isNewYearGreetingPreviewQuery('')).toBe(false);

		// December preview displays the upcoming year (2027) and ignores seenYear
		expect(resolveNewYearGreetingDecision({
			now: dec31,
			seenYear: '2027',
			search: '?newYearGreeting=1',
		})).toEqual({
			shouldShow: true,
			year: 2027,
			isPreview: true,
		});

		expect(resolveNewYearGreetingDecision({
			now: jan2,
			seenYear: '2027',
			search: '?newYearGreeting=1',
		})).toEqual({
			shouldShow: true,
			year: 2027,
			isPreview: true,
		});
	});

	test('disables effect playback when animation is off or reduced motion is preferred', () => {
		expect(shouldPlayNewYearGreetingEffect({ animationEnabled: true, prefersReducedMotion: false })).toBe(true);
		expect(shouldPlayNewYearGreetingEffect({ animationEnabled: false, prefersReducedMotion: false })).toBe(false);
		expect(shouldPlayNewYearGreetingEffect({ animationEnabled: true, prefersReducedMotion: true })).toBe(false);
		expect(shouldPlayNewYearGreetingEffect({ animationEnabled: false, prefersReducedMotion: true })).toBe(false);
	});
});
