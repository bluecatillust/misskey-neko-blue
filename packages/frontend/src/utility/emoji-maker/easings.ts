/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Derived from MEGAMOJI (Copyright (c) zk-phi, MIT License).
 */

import type { EmojiEasing } from './types.js';

export type EasingOption = {
	id: string;
	label: string;
	value: EmojiEasing;
};

export const easingLinear: EmojiEasing = (x) => x;

export const easingStopNGo: EmojiEasing = (x) => (x < 0.5 ? x * 2 : 1);

export const easingExponent: EmojiEasing = (x) => (
	x === 0
		? 0
		: x === 1
			? 1
			: x < 0.5
				? (2 ** (20 * x - 10)) / 2
				: (2 - 2 ** (-20 * x + 10)) / 2
);

const BOUNCE_N1 = 7.5625;
const BOUNCE_D1 = 2.75;

export const easingBounce: EmojiEasing = (x) => (
	x < 1 / BOUNCE_D1
		? BOUNCE_N1 * (x ** 2)
		: x < 2 / BOUNCE_D1
			? BOUNCE_N1 * ((x - 1.5 / BOUNCE_D1) ** 2) + 0.75
			: x < 2.5 / BOUNCE_D1
				? BOUNCE_N1 * ((x - 2.25 / BOUNCE_D1) ** 2) + 0.9375
				: BOUNCE_N1 * ((x - 2.625 / BOUNCE_D1) ** 2) + 0.984375
);

export const EASING_OPTIONS: EasingOption[] = [
	{ id: 'linear', label: 'スルスル', value: easingLinear },
	{ id: 'stopngo', label: 'シュッシュ', value: easingStopNGo },
	{ id: 'exponent', label: 'ニュルニュル', value: easingExponent },
	{ id: 'bounce', label: 'ボテボテ', value: easingBounce },
];
