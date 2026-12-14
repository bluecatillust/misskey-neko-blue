/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { escapeHtml } from '@/misc/escape-html.js';

export const MEDIA_EFFECT_KINDS = [
	'sparkle',
	'magic-aura',
	'hologram',
	'pink-spotlight',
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
	'white-splash',
	'flash-text',
	'neko-blue',
	'seasonal-limited',
] as const;

export type MediaEffectKind = typeof MEDIA_EFFECT_KINDS[number];

export const MEDIA_EFFECT_INTENSITIES = [
	'subtle',
	'normal',
	'vivid',
] as const;

export type MediaEffectIntensity = typeof MEDIA_EFFECT_INTENSITIES[number];

export const MEDIA_EFFECT_TEXT_STYLES = [
	'pop',
	'comic',
	'neon',
	'horror',
] as const;

export type MediaEffectTextStyle = typeof MEDIA_EFFECT_TEXT_STYLES[number];

export const MEDIA_EFFECT_TEXT_SPEEDS = [
	'slow',
	'normal',
	'fast',
] as const;

export type MediaEffectTextSpeed = typeof MEDIA_EFFECT_TEXT_SPEEDS[number];

export const MEDIA_EFFECT_TEXT_SIZES = [
	'small',
	'normal',
	'large',
] as const;

export type MediaEffectTextSize = typeof MEDIA_EFFECT_TEXT_SIZES[number];

export const MEDIA_EFFECT_SPOTLIGHT_COLORS = [
	'pink',
	'red',
	'orange',
	'yellow',
	'lime',
	'green',
	'cyan',
	'blue',
	'purple',
	'white',
	'live',
	'random',
] as const;

export type MediaEffectSpotlightColor = typeof MEDIA_EFFECT_SPOTLIGHT_COLORS[number];

export const MEDIA_EFFECT_SEASONAL_IDS = [
	'new-year',
	'setsubun',
	'valentine',
	'cat-day',
	'hinamatsuri',
	'kodomo-no-hi',
	'fresh-green',
	'rainy-season',
	'tanabata',
	'summer-beach',
	'summer-festival',
	'tsukimi',
	'halloween',
	'autumn-leaves',
	'christmas',
] as const;

export type MediaEffectSeasonalId = typeof MEDIA_EFFECT_SEASONAL_IDS[number];

export type SeasonalLimitedMediaEffectSchedule = {
	readonly id: MediaEffectSeasonalId;
	readonly startMonth: number;
	readonly startDay: number;
	readonly endMonth: number;
	readonly endDay: number;
};

export const SEASONAL_LIMITED_MEDIA_EFFECT_SCHEDULES: readonly SeasonalLimitedMediaEffectSchedule[] = [
	{ id: 'new-year', startMonth: 1, startDay: 1, endMonth: 1, endDay: 8 },
	{ id: 'setsubun', startMonth: 2, startDay: 1, endMonth: 2, endDay: 3 },
	{ id: 'valentine', startMonth: 2, startDay: 7, endMonth: 2, endDay: 14 },
	{ id: 'cat-day', startMonth: 2, startDay: 20, endMonth: 2, endDay: 22 },
	{ id: 'hinamatsuri', startMonth: 2, startDay: 25, endMonth: 3, endDay: 3 },
	{ id: 'kodomo-no-hi', startMonth: 4, startDay: 28, endMonth: 5, endDay: 5 },
	{ id: 'fresh-green', startMonth: 5, startDay: 15, endMonth: 5, endDay: 25 },
	{ id: 'rainy-season', startMonth: 6, startDay: 10, endMonth: 6, endDay: 25 },
	{ id: 'tanabata', startMonth: 7, startDay: 1, endMonth: 7, endDay: 7 },
	{ id: 'summer-beach', startMonth: 8, startDay: 1, endMonth: 8, endDay: 15 },
	{ id: 'summer-festival', startMonth: 8, startDay: 16, endMonth: 8, endDay: 25 },
	{ id: 'tsukimi', startMonth: 9, startDay: 15, endMonth: 9, endDay: 30 },
	{ id: 'halloween', startMonth: 10, startDay: 18, endMonth: 10, endDay: 31 },
	{ id: 'autumn-leaves', startMonth: 11, startDay: 10, endMonth: 11, endDay: 25 },
	{ id: 'christmas', startMonth: 12, startDay: 11, endMonth: 12, endDay: 25 },
];

export const MEDIA_EFFECT_TEXT_MAX_LENGTH = 32;

export type DriveFileMediaEffect = {
	kind: MediaEffectKind;
	intensity: MediaEffectIntensity;
	spotlightColor?: MediaEffectSpotlightColor;
	seasonalId?: MediaEffectSeasonalId;
	text?: string;
	textStyle?: MediaEffectTextStyle;
	textSpeed?: MediaEffectTextSpeed;
	textSize?: MediaEffectTextSize;
};

const VALID_KINDS = new Set<string>(MEDIA_EFFECT_KINDS);
const VALID_INTENSITIES = new Set<string>(MEDIA_EFFECT_INTENSITIES);
const VALID_TEXT_STYLES = new Set<string>(MEDIA_EFFECT_TEXT_STYLES);
const VALID_TEXT_SPEEDS = new Set<string>(MEDIA_EFFECT_TEXT_SPEEDS);
const VALID_TEXT_SIZES = new Set<string>(MEDIA_EFFECT_TEXT_SIZES);
const VALID_SPOTLIGHT_COLORS = new Set<string>(MEDIA_EFFECT_SPOTLIGHT_COLORS);
const VALID_SEASONAL_IDS = new Set<string>(MEDIA_EFFECT_SEASONAL_IDS);

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

export function getJstMonthDay(now: Date = new Date()): { month: number; day: number } {
	const jst = new Date(now.getTime() + JST_OFFSET_MS);
	return {
		month: jst.getUTCMonth() + 1,
		day: jst.getUTCDate(),
	};
}

function isScheduleActiveOn(schedule: SeasonalLimitedMediaEffectSchedule, month: number, day: number): boolean {
	const key = month * 100 + day;
	const start = schedule.startMonth * 100 + schedule.startDay;
	const end = schedule.endMonth * 100 + schedule.endDay;
	if (start <= end) {
		return key >= start && key <= end;
	}
	return key >= start || key <= end;
}

export function getActiveSeasonalMediaEffectId(now: Date = new Date()): MediaEffectSeasonalId | null {
	const { month, day } = getJstMonthDay(now);
	for (const schedule of SEASONAL_LIMITED_MEDIA_EFFECT_SCHEDULES) {
		if (isScheduleActiveOn(schedule, month, day)) {
			return schedule.id;
		}
	}
	return null;
}

export function isSeasonalMediaEffectAllowedToSave(
	nextEffect: DriveFileMediaEffect,
	currentEffect: DriveFileMediaEffect | null,
	now: Date = new Date(),
): boolean {
	if (nextEffect.kind !== 'seasonal-limited') return true;
	if (nextEffect.seasonalId == null) return false;
	if (currentEffect?.kind === 'seasonal-limited' && currentEffect.seasonalId === nextEffect.seasonalId) {
		return true;
	}
	return getActiveSeasonalMediaEffectId(now) === nextEffect.seasonalId;
}

export function isMediaEffectSupportedMime(type: string | null | undefined): boolean {
	if (typeof type !== 'string') return false;
	return type.startsWith('image/') || type.startsWith('video/');
}

export function sanitizeMediaEffectText(value: unknown): string | undefined {
	if (typeof value !== 'string') return undefined;
	const cleaned = value
		// eslint-disable-next-line no-control-regex
		.replace(/[\u0000-\u001f\u007f]/g, ' ')
		.trim()
		.slice(0, MEDIA_EFFECT_TEXT_MAX_LENGTH);
	return cleaned.length > 0 ? cleaned : undefined;
}

export function normalizeDriveFileMediaEffect(value: unknown): DriveFileMediaEffect | null {
	if (value == null || typeof value !== 'object') return null;
	const raw = value as {
		kind?: unknown;
		intensity?: unknown;
		spotlightColor?: unknown;
		seasonalId?: unknown;
		text?: unknown;
		textStyle?: unknown;
		textSpeed?: unknown;
		textSize?: unknown;
	};
	if (typeof raw.kind !== 'string' || !VALID_KINDS.has(raw.kind)) return null;
	const kind = raw.kind as MediaEffectKind;
	const intensity: MediaEffectIntensity = typeof raw.intensity === 'string' && VALID_INTENSITIES.has(raw.intensity)
		? raw.intensity as MediaEffectIntensity
		: 'normal';

	if (kind === 'seasonal-limited') {
		if (typeof raw.seasonalId !== 'string' || !VALID_SEASONAL_IDS.has(raw.seasonalId)) {
			return null;
		}
		return {
			kind,
			intensity,
			seasonalId: raw.seasonalId as MediaEffectSeasonalId,
		};
	}

	if (kind === 'pink-spotlight') {
		const spotlightColor: MediaEffectSpotlightColor =
			typeof raw.spotlightColor === 'string' && VALID_SPOTLIGHT_COLORS.has(raw.spotlightColor)
				? raw.spotlightColor as MediaEffectSpotlightColor
				: 'pink';
		return {
			kind,
			intensity,
			spotlightColor,
		};
	}

	if (kind !== 'flash-text') {
		return {
			kind,
			intensity,
		};
	}

	const text = sanitizeMediaEffectText(raw.text);
	const textStyle: MediaEffectTextStyle = typeof raw.textStyle === 'string' && VALID_TEXT_STYLES.has(raw.textStyle)
		? raw.textStyle as MediaEffectTextStyle
		: 'pop';
	const textSpeed: MediaEffectTextSpeed = typeof raw.textSpeed === 'string' && VALID_TEXT_SPEEDS.has(raw.textSpeed)
		? raw.textSpeed as MediaEffectTextSpeed
		: 'normal';
	const textSize: MediaEffectTextSize = typeof raw.textSize === 'string' && VALID_TEXT_SIZES.has(raw.textSize)
		? raw.textSize as MediaEffectTextSize
		: 'normal';

	const result: DriveFileMediaEffect = {
		kind,
		intensity,
		textStyle,
		textSpeed,
		textSize,
	};
	if (text !== undefined) {
		result.text = text;
	}
	return result;
}

export function mergeDriveFilePropertiesWithMediaEffect<T extends Record<string, unknown>>(
	currentProperties: T | null | undefined,
	mediaEffect: DriveFileMediaEffect | null,
): T & { mediaEffect?: DriveFileMediaEffect } {
	const next: Record<string, unknown> = { ...(currentProperties ?? {}) };
	if (mediaEffect == null) {
		delete next.mediaEffect;
	} else {
		const normalized = normalizeDriveFileMediaEffect(mediaEffect);
		if (normalized == null) {
			delete next.mediaEffect;
		} else {
			next.mediaEffect = normalized;
		}
	}
	return next as T & { mediaEffect?: DriveFileMediaEffect };
}

export const MEDIA_EFFECT_FEDERATION_LABEL = '✨ エフェクト付きで見る';

export type MediaEffectFileCandidate = {
	type: string | null | undefined;
	isSensitive?: boolean;
	properties?: {
		mediaEffect?: unknown;
	} | null;
};

export function hasMediaEffectFile(files: readonly MediaEffectFileCandidate[]): boolean {
	return files.some((file) =>
		isMediaEffectSupportedMime(file.type) &&
		normalizeDriveFileMediaEffect(file.properties?.mediaEffect) != null,
	);
}

export function hasPublicMediaEffectFile(files: readonly MediaEffectFileCandidate[]): boolean {
	return files.some((file) =>
		isMediaEffectSupportedMime(file.type) &&
		file.isSensitive !== true &&
		normalizeDriveFileMediaEffect(file.properties?.mediaEffect) != null,
	);
}

export function buildMediaEffectViewerUrl(instanceUrl: string, noteId: string): string {
	const base = instanceUrl.replace(/\/+$/, '');
	return `${base}/fx/${encodeURIComponent(noteId)}`;
}

export function buildMediaEffectFederationNotice(
	instanceUrl: string,
	noteId: string,
	hasExistingText: boolean,
): { url: string; mfm: string; html: string } {
	const url = buildMediaEffectViewerUrl(instanceUrl, noteId);
	const mfmPrefix = hasExistingText ? '\n\n' : '';
	const htmlPrefix = hasExistingText ? '<br><br>' : '';
	const escapedLabel = escapeHtml(MEDIA_EFFECT_FEDERATION_LABEL);
	const escapedUrl = escapeHtml(url);

	return {
		url,
		mfm: `${mfmPrefix}${MEDIA_EFFECT_FEDERATION_LABEL}: ?[${url}](${url})`,
		html: `${htmlPrefix}<span class="media-effect-link">${escapedLabel}: <a href="${escapedUrl}" rel="nofollow noopener">${escapedUrl}</a></span>`,
	};
}
