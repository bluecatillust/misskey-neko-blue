/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { describe, expect, test } from 'vitest';
import {
	SEASONAL_CANVAS_EFFECT_KINDS,
	parseSeasonalEffectQuery,
	resolveSeasonalScreenEffect,
} from '@/utility/seasonal-effect.js';
import {
	SEASONAL_EFFECT_TUNING,
	computeSeasonalParticleCount,
	pickWeightedSeasonalMotif,
} from '@/utility/seasonal-canvas-effect.js';
import { loadSeasonalEffectPreset } from '@/utility/seasonal-effect-loader.js';

function localDate(year: number, month: number, day: number): Date {
	return new Date(year, month - 1, day, 12, 0, 0, 0);
}

describe('seasonal-effect resolver', () => {
	test('resolves northern hemisphere full-year schedule boundaries', () => {
		const cases: readonly [number, number, number, string | null][] = [
			[2026, 1, 1, 'new-year'],
			[2026, 1, 7, 'new-year'],
			[2026, 1, 8, 'snow'],
			[2026, 1, 31, 'snow'],
			[2026, 2, 1, 'setsubun'],
			[2026, 2, 3, 'setsubun'],
			[2026, 2, 4, 'valentine'],
			[2026, 2, 14, 'valentine'],
			[2026, 2, 15, null],
			[2026, 2, 19, null],
			[2026, 2, 20, 'cat-day'],
			[2026, 2, 22, 'cat-day'],
			[2026, 2, 23, null],
			[2026, 2, 24, 'hinamatsuri'],
			[2026, 3, 3, 'hinamatsuri'],
			[2026, 3, 4, 'sakura'],
			[2026, 4, 27, 'sakura'],
			[2026, 4, 28, 'kodomo-no-hi'],
			[2026, 5, 5, 'kodomo-no-hi'],
			[2026, 5, 6, 'fresh-green'],
			[2026, 5, 31, 'fresh-green'],
			[2026, 6, 1, 'rainy-season'],
			[2026, 6, 30, 'rainy-season'],
			[2026, 7, 1, 'tanabata'],
			[2026, 7, 7, 'tanabata'],
			[2026, 7, 8, 'sunflower'],
			[2026, 7, 31, 'sunflower'],
			[2026, 8, 1, 'summer-beach'],
			[2026, 8, 15, 'summer-beach'],
			[2026, 8, 16, 'summer-festival'],
			[2026, 8, 31, 'summer-festival'],
			[2026, 9, 1, 'cosmos'],
			[2026, 9, 14, 'cosmos'],
			[2026, 9, 15, 'tsukimi'],
			[2026, 9, 30, 'tsukimi'],
			[2026, 10, 1, null],
			[2026, 10, 15, null],
			[2026, 10, 16, 'halloween'],
			[2026, 10, 30, 'halloween'],
			[2026, 10, 31, 'halloween-day'],
			[2026, 11, 1, 'autumn-leaves'],
			[2026, 11, 30, 'autumn-leaves'],
			[2026, 12, 1, 'christmas'],
			[2026, 12, 23, 'christmas'],
			[2026, 12, 24, 'christmas-eve'],
			[2026, 12, 25, 'christmas-eve'],
			[2026, 12, 26, 'snow'],
			[2026, 12, 31, 'snow'],
		];

		for (const [year, month, day, expected] of cases) {
			expect(resolveSeasonalScreenEffect({ now: localDate(year, month, day), hemisphere: 'N' })).toBe(expected);
		}
	});

	test('resolves southern hemisphere fixed-date events and winter snow', () => {
		const cases: readonly [number, number, number, string | null][] = [
			[2026, 1, 1, 'new-year'],
			[2026, 1, 7, 'new-year'],
			[2026, 1, 8, null],
			[2026, 2, 2, null],
			[2026, 2, 4, 'valentine'],
			[2026, 2, 14, 'valentine'],
			[2026, 2, 20, 'cat-day'],
			[2026, 2, 22, 'cat-day'],
			[2026, 3, 1, null],
			[2026, 4, 15, null],
			[2026, 5, 10, null],
			[2026, 6, 30, null],
			[2026, 7, 1, 'snow'],
			[2026, 8, 31, 'snow'],
			[2026, 9, 1, null],
			[2026, 10, 15, null],
			[2026, 10, 16, 'halloween'],
			[2026, 10, 30, 'halloween'],
			[2026, 10, 31, 'halloween-day'],
			[2026, 11, 15, null],
			[2026, 12, 1, 'christmas'],
			[2026, 12, 23, 'christmas'],
			[2026, 12, 24, 'christmas-eve'],
			[2026, 12, 25, 'christmas-eve'],
			[2026, 12, 26, null],
		];

		for (const [year, month, day, expected] of cases) {
			expect(resolveSeasonalScreenEffect({ now: localDate(year, month, day), hemisphere: 'S' })).toBe(expected);
		}
	});

	test('supports query parameter overrides for every effect and ignores invalid values', () => {
		for (const kind of SEASONAL_CANVAS_EFFECT_KINDS) {
			expect(parseSeasonalEffectQuery(`?seasonalEffect=${kind}`)).toBe(kind);
		}
		expect(parseSeasonalEffectQuery('?seasonalEffect=Christmas-Eve')).toBe('christmas-eve');
		expect(parseSeasonalEffectQuery('?seasonalEffect=%20snow%20')).toBe('snow');
		expect(parseSeasonalEffectQuery(new URLSearchParams('seasonalEffect=sakura'))).toBe('sakura');
		expect(parseSeasonalEffectQuery('?seasonalEffect=none')).toBe('none');
		expect(parseSeasonalEffectQuery('?seasonalEffect=invalid')).toBeNull();
		expect(parseSeasonalEffectQuery('')).toBeNull();

		const offDay = localDate(2026, 10, 10);
		expect(resolveSeasonalScreenEffect({ now: offDay, hemisphere: 'N', search: '?seasonalEffect=summer-festival' })).toBe('summer-festival');
		expect(resolveSeasonalScreenEffect({ now: offDay, hemisphere: 'N', search: '?seasonalEffect=cat-day' })).toBe('cat-day');

		const eveDate = localDate(2026, 12, 24);
		expect(resolveSeasonalScreenEffect({ now: eveDate, hemisphere: 'N', search: '?seasonalEffect=none' })).toBeNull();
		expect(resolveSeasonalScreenEffect({ now: eveDate, hemisphere: 'N', search: '?seasonalEffect=unknown' })).toBe('christmas-eve');
	});
});

describe('seasonal canvas presets and tuning helpers', () => {
	test('loads all 19 Canvas 2D presets with 100% weight sums and valid motifs', async () => {
		expect(SEASONAL_CANVAS_EFFECT_KINDS.length).toBe(19);

		for (const kind of SEASONAL_CANVAS_EFFECT_KINDS) {
			const preset = await loadSeasonalEffectPreset(kind);
			expect(preset.id).toBe(kind);

			const totalWeight = preset.motifs.reduce((sum, item) => sum + item.weight, 0);
			expect(totalWeight).toBe(100);

			const ids = new Set(preset.motifs.map((item) => item.id));
			expect(ids.size).toBe(preset.motifs.length);

			expect(pickWeightedSeasonalMotif(preset.motifs, 0).id).toBe(preset.motifs[0].id);
			expect(pickWeightedSeasonalMotif(preset.motifs, 0.999).id).toBe(preset.motifs[preset.motifs.length - 1].id);
		}
	});

	test('matches requested motif adjustments and tuned particle count scaling', async () => {
		expect(SEASONAL_EFFECT_TUNING.densityScale).toBe(2.0);
		expect(SEASONAL_EFFECT_TUNING.sizeScale).toBe(1.0);
		expect(SEASONAL_EFFECT_TUNING.opacityScale).toBe(0.6);
		expect(SEASONAL_EFFECT_TUNING.speedScale).toBe(1.5);

		const newYear = await loadSeasonalEffectPreset('new-year');
		const plumWeight = newYear.motifs
			.filter((m) => m.id === 'plumRed' || m.id === 'plumWhite')
			.reduce((sum, m) => sum + m.weight, 0);
		const maneki = newYear.motifs.find((m) => m.id === 'blueManekiNeko');
		const kagamimochi = newYear.motifs.find((m) => m.id === 'kagamimochi');
		expect(plumWeight).toBe(9);
		expect(maneki?.rare).toBe(true);
		expect(kagamimochi?.weight).toBe(15);

		const setsubun = await loadSeasonalEffectPreset('setsubun');
		expect(setsubun.motifs.some((m) => m.id === 'setsubunHolly')).toBe(true);

		const valentine = await loadSeasonalEffectPreset('valentine');
		const heartWeight = valentine.motifs
			.filter((m) => m.id === 'pinkHeart' || m.id === 'softHeart')
			.reduce((sum, m) => sum + m.weight, 0);
		expect(heartWeight).toBe(72);

		const hinamatsuri = await loadSeasonalEffectPreset('hinamatsuri');
		expect(hinamatsuri.motifs.find((m) => m.id === 'hinaArare')?.sizeScale).toBe(1.12);
		expect(hinamatsuri.motifs.find((m) => m.id === 'hishimochi')?.sizeScale).toBe(1.32);

		const tsukimi = await loadSeasonalEffectPreset('tsukimi');
		expect(tsukimi.motifs.find((m) => m.id === 'dango')?.weight).toBe(22);

		const halloween = await loadSeasonalEffectPreset('halloween');
		const halloweenDay = await loadSeasonalEffectPreset('halloween-day');
		expect(halloween.motifs.find((m) => m.id === 'pumpkin')?.weight).toBe(32);
		expect(halloween.motifs.find((m) => m.id === 'halloweenStar')?.weight).toBe(10);
		expect(halloweenDay.motifs.find((m) => m.id === 'pumpkin')?.weight).toBe(32);
		expect(halloweenDay.motifs.find((m) => m.id === 'halloweenStar')?.weight).toBe(8);

		const summerFestival = await loadSeasonalEffectPreset('summer-festival');
		expect(summerFestival.fireworks).toBe(true);

		const christmas = await loadSeasonalEffectPreset('christmas');
		const christmasEve = await loadSeasonalEffectPreset('christmas-eve');
		expect(computeSeasonalParticleCount(1440, 900, christmas)).toBe(84);
		expect(computeSeasonalParticleCount(1440, 900, christmasEve)).toBe(108);
		expect(computeSeasonalParticleCount(1920, 1080, christmasEve)).toBeGreaterThan(
			computeSeasonalParticleCount(1920, 1080, christmas),
		);
		expect(computeSeasonalParticleCount(320, 568, christmas)).toBe(christmas.minCount);
		expect(computeSeasonalParticleCount(5120, 2880, christmas)).toBe(christmas.maxCount);
	});
});
