/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

export type SeasonalCanvasEffectKind =
	| 'new-year'
	| 'setsubun'
	| 'valentine'
	| 'cat-day'
	| 'hinamatsuri'
	| 'kodomo-no-hi'
	| 'fresh-green'
	| 'rainy-season'
	| 'tanabata'
	| 'sunflower'
	| 'summer-beach'
	| 'summer-festival'
	| 'cosmos'
	| 'tsukimi'
	| 'halloween'
	| 'halloween-day'
	| 'autumn-leaves'
	| 'christmas'
	| 'christmas-eve';

export type SeasonalScreenEffectKind = SeasonalCanvasEffectKind | 'snow' | 'sakura';

export type SeasonalScreenEffectOverride = SeasonalScreenEffectKind | 'none';

export type SeasonalHemisphere = 'N' | 'S';

export const SEASONAL_EFFECT_QUERY_PARAM = 'seasonalEffect';

export const SEASONAL_CANVAS_EFFECT_KINDS: readonly SeasonalCanvasEffectKind[] = [
	'new-year',
	'setsubun',
	'valentine',
	'cat-day',
	'hinamatsuri',
	'kodomo-no-hi',
	'fresh-green',
	'rainy-season',
	'tanabata',
	'sunflower',
	'summer-beach',
	'summer-festival',
	'cosmos',
	'tsukimi',
	'halloween',
	'halloween-day',
	'autumn-leaves',
	'christmas',
	'christmas-eve',
];

const VALID_OVERRIDES = new Set<string>([
	...SEASONAL_CANVAS_EFFECT_KINDS,
	'snow',
	'sakura',
	'none',
]);

export function parseSeasonalEffectQuery(
	search: string | URLSearchParams | null | undefined,
): SeasonalScreenEffectOverride | null {
	if (search == null) return null;

	const params = typeof search === 'string' ? new URLSearchParams(search) : search;
	const raw = params.get(SEASONAL_EFFECT_QUERY_PARAM);
	if (raw == null) return null;

	const normalized = raw.trim().toLowerCase();
	if (VALID_OVERRIDES.has(normalized)) {
		return normalized as SeasonalScreenEffectOverride;
	}

	return null;
}

export function resolveSeasonalScreenEffect(options: {
	now?: Date;
	hemisphere?: SeasonalHemisphere;
	search?: string | URLSearchParams | null;
} = {}): SeasonalScreenEffectKind | null {
	const override = parseSeasonalEffectQuery(options.search);
	if (override === 'none') return null;
	if (override != null) return override;

	const now = options.now ?? new Date();
	const month = now.getMonth() + 1;
	const day = now.getDate();

	// ▼日付固定の行事（北半球・南半球 共通）
	if (month === 1 && day >= 1 && day <= 7) return 'new-year';
	if (month === 2 && day >= 4 && day <= 14) return 'valentine';
	if (month === 2 && day >= 20 && day <= 22) return 'cat-day';
	if (month === 10 && day >= 16 && day <= 30) return 'halloween';
	if (month === 10 && day === 31) return 'halloween-day';
	if (month === 12 && day >= 1 && day <= 23) return 'christmas';
	if (month === 12 && (day === 24 || day === 25)) return 'christmas-eve';

	if (options.hemisphere === 'S') {
		// ▼南半球の季節演出
		if (month === 7 || month === 8) return 'snow';
		return null;
	}

	// ▼北半球の季節演出
	if ((month === 1 && day >= 8) || (month === 12 && day >= 26)) return 'snow';
	if (month === 2 && day >= 1 && day <= 3) return 'setsubun';
	if ((month === 2 && day >= 24) || (month === 3 && day <= 3)) return 'hinamatsuri';
	if ((month === 3 && day >= 4) || (month === 4 && day <= 27)) return 'sakura';
	if ((month === 4 && day >= 28) || (month === 5 && day <= 5)) return 'kodomo-no-hi';
	if (month === 5 && day >= 6) return 'fresh-green';
	if (month === 6) return 'rainy-season';
	if (month === 7 && day <= 7) return 'tanabata';
	if (month === 7 && day >= 8) return 'sunflower';
	if (month === 8 && day <= 15) return 'summer-beach';
	if (month === 8 && day >= 16) return 'summer-festival';
	if (month === 9 && day <= 14) return 'cosmos';
	if (month === 9 && day >= 15) return 'tsukimi';
	if (month === 11) return 'autumn-leaves';

	return null;
}
