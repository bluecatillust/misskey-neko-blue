/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import type { SeasonalCanvasEffectKind } from './seasonal-effect.js';
import type { SeasonalEffectPreset } from './seasonal-canvas-effect.js';

export async function loadSeasonalEffectPreset(kind: SeasonalCanvasEffectKind): Promise<SeasonalEffectPreset> {
	switch (kind) {
		case 'new-year':
		case 'setsubun':
		case 'valentine':
		case 'cat-day':
		case 'christmas':
		case 'christmas-eve': {
			const mod = await import('./seasonal-presets-winter.js');
			return mod.WINTER_SEASONAL_PRESETS[kind];
		}
		case 'hinamatsuri':
		case 'kodomo-no-hi':
		case 'fresh-green':
		case 'rainy-season': {
			const mod = await import('./seasonal-presets-spring.js');
			return mod.SPRING_SEASONAL_PRESETS[kind];
		}
		case 'tanabata':
		case 'sunflower':
		case 'summer-beach':
		case 'summer-festival': {
			const mod = await import('./seasonal-presets-summer.js');
			return mod.SUMMER_SEASONAL_PRESETS[kind];
		}
		case 'cosmos':
		case 'tsukimi':
		case 'halloween':
		case 'halloween-day':
		case 'autumn-leaves': {
			const mod = await import('./seasonal-presets-autumn.js');
			return mod.AUTUMN_SEASONAL_PRESETS[kind];
		}
	}
}
