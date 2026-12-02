/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { describe, expect, test } from 'vitest';
import {
	parseSeasonalEffectQuery,
	resolveSeasonalScreenEffect,
} from '@/utility/seasonal-effect.js';
import {
	CHRISTMAS_EFFECT_TUNING,
	computeChristmasParticleCount,
	getChristmasMotifWeights,
	pickWeightedMotif,
} from '@/utility/christmas-effect.js';

function localDate(year: number, month: number, day: number): Date {
	return new Date(year, month - 1, day, 12, 0, 0, 0);
}

describe('seasonal-effect resolver', () => {
	test('resolves northern hemisphere schedule boundaries', () => {
		expect(resolveSeasonalScreenEffect({ now: localDate(2026, 11, 30), hemisphere: 'N' })).toBeNull();
		expect(resolveSeasonalScreenEffect({ now: localDate(2026, 12, 1), hemisphere: 'N' })).toBe('christmas');
		expect(resolveSeasonalScreenEffect({ now: localDate(2026, 12, 23), hemisphere: 'N' })).toBe('christmas');
		expect(resolveSeasonalScreenEffect({ now: localDate(2026, 12, 24), hemisphere: 'N' })).toBe('christmas-eve');
		expect(resolveSeasonalScreenEffect({ now: localDate(2026, 12, 25), hemisphere: 'N' })).toBe('christmas-eve');
		expect(resolveSeasonalScreenEffect({ now: localDate(2026, 12, 26), hemisphere: 'N' })).toBe('snow');
		expect(resolveSeasonalScreenEffect({ now: localDate(2026, 12, 31), hemisphere: 'N' })).toBe('snow');
		expect(resolveSeasonalScreenEffect({ now: localDate(2027, 1, 1), hemisphere: 'N' })).toBe('snow');
		expect(resolveSeasonalScreenEffect({ now: localDate(2027, 1, 31), hemisphere: 'N' })).toBe('snow');
		expect(resolveSeasonalScreenEffect({ now: localDate(2027, 2, 1), hemisphere: 'N' })).toBeNull();
		expect(resolveSeasonalScreenEffect({ now: localDate(2027, 3, 1), hemisphere: 'N' })).toBe('sakura');
		expect(resolveSeasonalScreenEffect({ now: localDate(2027, 4, 30), hemisphere: 'N' })).toBe('sakura');
		expect(resolveSeasonalScreenEffect({ now: localDate(2027, 5, 1), hemisphere: 'N' })).toBeNull();
		expect(resolveSeasonalScreenEffect({ now: localDate(2027, 7, 15), hemisphere: 'N' })).toBeNull();
	});

	test('resolves southern hemisphere schedule boundaries', () => {
		expect(resolveSeasonalScreenEffect({ now: localDate(2026, 11, 30), hemisphere: 'S' })).toBeNull();
		expect(resolveSeasonalScreenEffect({ now: localDate(2026, 12, 1), hemisphere: 'S' })).toBe('christmas');
		expect(resolveSeasonalScreenEffect({ now: localDate(2026, 12, 23), hemisphere: 'S' })).toBe('christmas');
		expect(resolveSeasonalScreenEffect({ now: localDate(2026, 12, 24), hemisphere: 'S' })).toBe('christmas-eve');
		expect(resolveSeasonalScreenEffect({ now: localDate(2026, 12, 25), hemisphere: 'S' })).toBe('christmas-eve');
		expect(resolveSeasonalScreenEffect({ now: localDate(2026, 12, 26), hemisphere: 'S' })).toBeNull();
		expect(resolveSeasonalScreenEffect({ now: localDate(2027, 1, 15), hemisphere: 'S' })).toBeNull();
		expect(resolveSeasonalScreenEffect({ now: localDate(2027, 3, 15), hemisphere: 'S' })).toBeNull();
		expect(resolveSeasonalScreenEffect({ now: localDate(2027, 6, 30), hemisphere: 'S' })).toBeNull();
		expect(resolveSeasonalScreenEffect({ now: localDate(2027, 7, 1), hemisphere: 'S' })).toBe('snow');
		expect(resolveSeasonalScreenEffect({ now: localDate(2027, 8, 31), hemisphere: 'S' })).toBe('snow');
		expect(resolveSeasonalScreenEffect({ now: localDate(2027, 9, 1), hemisphere: 'S' })).toBeNull();
	});

	test('supports query parameter overrides and ignores invalid values', () => {
		expect(parseSeasonalEffectQuery('?seasonalEffect=christmas')).toBe('christmas');
		expect(parseSeasonalEffectQuery('?seasonalEffect=Christmas-Eve')).toBe('christmas-eve');
		expect(parseSeasonalEffectQuery('?seasonalEffect=%20snow%20')).toBe('snow');
		expect(parseSeasonalEffectQuery(new URLSearchParams('seasonalEffect=sakura'))).toBe('sakura');
		expect(parseSeasonalEffectQuery('?seasonalEffect=none')).toBe('none');
		expect(parseSeasonalEffectQuery('?seasonalEffect=invalid')).toBeNull();
		expect(parseSeasonalEffectQuery('')).toBeNull();

		const mayDate = localDate(2026, 5, 10);
		expect(resolveSeasonalScreenEffect({ now: mayDate, hemisphere: 'N', search: '?seasonalEffect=christmas-eve' })).toBe('christmas-eve');
		expect(resolveSeasonalScreenEffect({ now: mayDate, hemisphere: 'N', search: '?seasonalEffect=snow' })).toBe('snow');
		expect(resolveSeasonalScreenEffect({ now: mayDate, hemisphere: 'N', search: '?seasonalEffect=sakura' })).toBe('sakura');

		const eveDate = localDate(2026, 12, 24);
		expect(resolveSeasonalScreenEffect({ now: eveDate, hemisphere: 'N', search: '?seasonalEffect=none' })).toBeNull();
		expect(resolveSeasonalScreenEffect({ now: eveDate, hemisphere: 'N', search: '?seasonalEffect=unknown' })).toBe('christmas-eve');
	});
});

describe('christmas-effect configuration helpers', () => {
	test('maintains expected motif weight sums and rare ratios', () => {
		const normal = getChristmasMotifWeights(false);
		const normalTotal = normal.reduce((sum, item) => sum + item.weight, 0);
		const normalRare = normal
			.filter((item) => item.motif.id === 'santaHat' || item.motif.id === 'bluePaw')
			.reduce((sum, item) => sum + item.weight, 0);

		expect(normalTotal).toBe(100);
		expect(normalRare).toBe(5);

		const eve = getChristmasMotifWeights(true);
		const eveTotal = eve.reduce((sum, item) => sum + item.weight, 0);
		const eveRare = eve
			.filter((item) => item.motif.id === 'santaHat' || item.motif.id === 'bluePaw')
			.reduce((sum, item) => sum + item.weight, 0);

		expect(eveTotal).toBe(100);
		expect(eveRare).toBe(10);

		expect(pickWeightedMotif(normal, 0).id).toBe('snowflake');
		expect(pickWeightedMotif(normal, 0.999).id).toBe('bluePaw');
	});

	test('uses tuned density, opacity, and speed constants and scales particle counts', () => {
		expect(CHRISTMAS_EFFECT_TUNING.densityScale).toBe(2.0);
		expect(CHRISTMAS_EFFECT_TUNING.sizeScale).toBe(1.0);
		expect(CHRISTMAS_EFFECT_TUNING.opacityScale).toBe(0.6);
		expect(CHRISTMAS_EFFECT_TUNING.speedScale).toBe(1.5);

		const normal1440 = computeChristmasParticleCount(1440, 900, false);
		const eve1440 = computeChristmasParticleCount(1440, 900, true);
		expect(normal1440).toBe(84);
		expect(eve1440).toBe(108);

		const normal1080p = computeChristmasParticleCount(1920, 1080, false);
		const eve1080p = computeChristmasParticleCount(1920, 1080, true);
		expect(normal1080p).toBe(134);
		expect(eve1080p).toBe(173);
		expect(eve1080p).toBeGreaterThan(normal1080p);

		expect(computeChristmasParticleCount(320, 568, false)).toBe(CHRISTMAS_EFFECT_TUNING.normalMinCount);
		expect(computeChristmasParticleCount(5120, 2880, false)).toBe(CHRISTMAS_EFFECT_TUNING.normalMaxCount);
		expect(computeChristmasParticleCount(5120, 2880, true)).toBe(CHRISTMAS_EFFECT_TUNING.eveMaxCount);
	});
});
