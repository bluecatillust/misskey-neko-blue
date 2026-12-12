/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Derived from MEGAMOJI (Copyright (c) zk-phi, MIT License).
 */

export type RgbColor = {
	r: number;
	g: number;
	b: number;
};

export type HsvColor = {
	h: number;
	s: number;
	v: number;
};

export type HslColor = {
	h: number;
	s: number;
	l: number;
};

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

function normalizeHue(hue: number): number {
	const mod = hue % 360;
	return mod < 0 ? mod + 360 : mod;
}

export function hexToRgb(hexColor: string): RgbColor {
	const cleaned = hexColor.trim().replace(/^#/, '');
	if (cleaned.length === 3) {
		return {
			r: parseInt(cleaned[0] + cleaned[0], 16) || 0,
			g: parseInt(cleaned[1] + cleaned[1], 16) || 0,
			b: parseInt(cleaned[2] + cleaned[2], 16) || 0,
		};
	}
	const full = cleaned.slice(0, 6).padEnd(6, '0');
	return {
		r: parseInt(full.slice(0, 2), 16) || 0,
		g: parseInt(full.slice(2, 4), 16) || 0,
		b: parseInt(full.slice(4, 6), 16) || 0,
	};
}

export function rgbToHex(rgb: RgbColor): string {
	const r = clamp(Math.round(rgb.r), 0, 255).toString(16).padStart(2, '0');
	const g = clamp(Math.round(rgb.g), 0, 255).toString(16).padStart(2, '0');
	const b = clamp(Math.round(rgb.b), 0, 255).toString(16).padStart(2, '0');
	return `#${r}${g}${b}`;
}

/**
 * Converts HSV (h: 0-360, s: 0-1, v: 0-1) to RGB (0-255).
 */
export function hsvToRgb(hsv: HsvColor): RgbColor {
	const h = normalizeHue(hsv.h);
	const s = clamp(hsv.s, 0, 1);
	const v = clamp(hsv.v, 0, 1);
	const c = v * s;
	const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
	const m = v - c;

	let r1 = 0;
	let g1 = 0;
	let b1 = 0;
	if (h < 60) {
		r1 = c;
		g1 = x;
	} else if (h < 120) {
		r1 = x;
		g1 = c;
	} else if (h < 180) {
		g1 = c;
		b1 = x;
	} else if (h < 240) {
		g1 = x;
		b1 = c;
	} else if (h < 300) {
		r1 = x;
		b1 = c;
	} else {
		r1 = c;
		b1 = x;
	}

	return {
		r: Math.round((r1 + m) * 255),
		g: Math.round((g1 + m) * 255),
		b: Math.round((b1 + m) * 255),
	};
}

/**
 * Converts HEX color to HSL (h: 0-360, s: 0-100, l: 0-100).
 */
export function hexToHsl(hexColor: string): HslColor {
	const rgb = hexToRgb(hexColor);
	const r = rgb.r / 255;
	const g = rgb.g / 255;
	const b = rgb.b / 255;
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	const delta = max - min;
	const l = (max + min) / 2;

	let h = 0;
	let s = 0;
	if (delta !== 0) {
		s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
		if (max === r) {
			h = ((g - b) / delta + (g < b ? 6 : 0)) * 60;
		} else if (max === g) {
			h = ((b - r) / delta + 2) * 60;
		} else {
			h = ((r - g) / delta + 4) * 60;
		}
	}

	return {
		h: Math.round(h),
		s: Math.round(s * 100),
		l: Math.round(l * 100),
	};
}

/**
 * Converts HSL (h: 0-360, s: 0-100, l: 0-100) to HEX color.
 */
export function hslToHex(hsl: HslColor): string {
	const h = normalizeHue(hsl.h);
	const s = clamp(hsl.s, 0, 100) / 100;
	const l = clamp(hsl.l, 0, 100) / 100;

	const c = (1 - Math.abs(2 * l - 1)) * s;
	const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
	const m = l - c / 2;

	let r1 = 0;
	let g1 = 0;
	let b1 = 0;
	if (h < 60) {
		r1 = c;
		g1 = x;
	} else if (h < 120) {
		r1 = x;
		g1 = c;
	} else if (h < 180) {
		g1 = c;
		b1 = x;
	} else if (h < 240) {
		g1 = x;
		b1 = c;
	} else if (h < 300) {
		r1 = x;
		b1 = c;
	} else {
		r1 = c;
		b1 = x;
	}

	return rgbToHex({
		r: (r1 + m) * 255,
		g: (g1 + m) * 255,
		b: (b1 + m) * 255,
	});
}

function adjustLightness(hexColor: string, deltaL: number): string {
	const hsl = hexToHsl(hexColor);
	return hslToHex({
		h: hsl.h,
		s: hsl.s,
		l: clamp(hsl.l + deltaL, 0, 100),
	});
}

export function resolveRelativeColor(relColor: string, baseColor: string): string {
	if (relColor === 'darker') {
		return adjustLightness(baseColor, -15);
	} else if (relColor === 'lighter') {
		return adjustLightness(baseColor, 20);
	} else if (relColor === 'lighterer') {
		return adjustLightness(baseColor, 40);
	} else if (relColor === 'identical') {
		return baseColor;
	}
	return relColor;
}
