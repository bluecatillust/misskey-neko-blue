/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

export type SeasonalScreenEffectKind = 'christmas' | 'christmas-eve' | 'snow' | 'sakura';

export type SeasonalScreenEffectOverride = SeasonalScreenEffectKind | 'none';

export type SeasonalHemisphere = 'N' | 'S';

export const SEASONAL_EFFECT_QUERY_PARAM = 'seasonalEffect';

export function parseSeasonalEffectQuery(
	search: string | URLSearchParams | null | undefined,
): SeasonalScreenEffectOverride | null {
	if (search == null) return null;

	const params = typeof search === 'string' ? new URLSearchParams(search) : search;
	const raw = params.get(SEASONAL_EFFECT_QUERY_PARAM);
	if (raw == null) return null;

	switch (raw.trim().toLowerCase()) {
		case 'christmas':
			return 'christmas';
		case 'christmas-eve':
			return 'christmas-eve';
		case 'snow':
			return 'snow';
		case 'sakura':
			return 'sakura';
		case 'none':
			return 'none';
		default:
			return null;
	}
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

	// クリスマス期間（12/1〜12/25）は北半球・南半球のどちらでも表示する
	if (month === 12 && day >= 1 && day <= 23) {
		return 'christmas';
	}
	if (month === 12 && (day === 24 || day === 25)) {
		return 'christmas-eve';
	}

	if (options.hemisphere === 'S') {
		// ▼南半球
		if (month === 7 || month === 8) {
			return 'snow';
		}
		return null;
	}

	// ▼北半球
	if ((month === 12 && day >= 26) || month === 1) {
		return 'snow';
	}
	if (month === 3 || month === 4) {
		return 'sakura';
	}

	return null;
}
