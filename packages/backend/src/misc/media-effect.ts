/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

export const MEDIA_EFFECT_KINDS = [
	'sparkle',
	'magic-aura',
	'hologram',
	'fireworks',
	'confetti',
	'heart-shower',
	'sakura-storm',
	'crystal-snow',
	'rain-ripples',
	'ember-flame',
	'shooting-stars',
	'speed-lines',
	'cyber-neon',
	'lightning',
	'neko-blue',
] as const;

export type MediaEffectKind = typeof MEDIA_EFFECT_KINDS[number];

export const MEDIA_EFFECT_INTENSITIES = [
	'subtle',
	'normal',
	'vivid',
] as const;

export type MediaEffectIntensity = typeof MEDIA_EFFECT_INTENSITIES[number];

export type DriveFileMediaEffect = {
	kind: MediaEffectKind;
	intensity: MediaEffectIntensity;
};

const VALID_KINDS = new Set<string>(MEDIA_EFFECT_KINDS);
const VALID_INTENSITIES = new Set<string>(MEDIA_EFFECT_INTENSITIES);

export function isMediaEffectSupportedMime(type: string | null | undefined): boolean {
	if (typeof type !== 'string') return false;
	return type.startsWith('image/') || type.startsWith('video/');
}

export function normalizeDriveFileMediaEffect(value: unknown): DriveFileMediaEffect | null {
	if (value == null || typeof value !== 'object') return null;
	const raw = value as { kind?: unknown; intensity?: unknown };
	if (typeof raw.kind !== 'string' || !VALID_KINDS.has(raw.kind)) return null;
	const intensity: MediaEffectIntensity = typeof raw.intensity === 'string' && VALID_INTENSITIES.has(raw.intensity)
		? raw.intensity as MediaEffectIntensity
		: 'normal';
	return {
		kind: raw.kind as MediaEffectKind,
		intensity,
	};
}

export function mergeDriveFilePropertiesWithMediaEffect<T extends Record<string, unknown>>(
	currentProperties: T | null | undefined,
	mediaEffect: DriveFileMediaEffect | null,
): T & { mediaEffect?: DriveFileMediaEffect } {
	const next: Record<string, unknown> = { ...(currentProperties ?? {}) };
	if (mediaEffect == null) {
		delete next.mediaEffect;
	} else {
		next.mediaEffect = {
			kind: mediaEffect.kind,
			intensity: mediaEffect.intensity,
		};
	}
	return next as T & { mediaEffect?: DriveFileMediaEffect };
}
