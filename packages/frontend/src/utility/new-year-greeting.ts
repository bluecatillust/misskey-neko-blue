/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

export const NEW_YEAR_GREETING_STORAGE_KEY = 'newYearGreetingSeenYear' as const;
export const NEW_YEAR_GREETING_QUERY_PARAM = 'newYearGreeting';

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const NEW_YEAR_GREETING_MONTH = 1;
const NEW_YEAR_GREETING_START_DAY = 1;
const NEW_YEAR_GREETING_END_DAY = 8;

const PREVIEW_TRUTHY_VALUES = new Set(['1', 'true', 'yes']);

export type JstYearMonthDay = {
	year: number;
	month: number;
	day: number;
};

export type NewYearGreetingDecision = {
	shouldShow: boolean;
	year: number;
	isPreview: boolean;
};

export function getJstYearMonthDay(now: Date = new Date()): JstYearMonthDay {
	const jst = new Date(now.getTime() + JST_OFFSET_MS);
	return {
		year: jst.getUTCFullYear(),
		month: jst.getUTCMonth() + 1,
		day: jst.getUTCDate(),
	};
}

export function isNewYearGreetingPeriod(now: Date = new Date()): boolean {
	const { month, day } = getJstYearMonthDay(now);
	return (
		month === NEW_YEAR_GREETING_MONTH &&
		day >= NEW_YEAR_GREETING_START_DAY &&
		day <= NEW_YEAR_GREETING_END_DAY
	);
}

export function isNewYearGreetingPreviewQuery(
	search: string | URLSearchParams | null | undefined,
): boolean {
	if (search == null) return false;
	const params = typeof search === 'string' ? new URLSearchParams(search) : search;
	const raw = params.get(NEW_YEAR_GREETING_QUERY_PARAM);
	if (raw == null) return false;
	return PREVIEW_TRUTHY_VALUES.has(raw.trim().toLowerCase());
}

export function resolveNewYearGreetingDecision(options: {
	now?: Date;
	seenYear?: string | null;
	search?: string | URLSearchParams | null;
	pathname?: string | null;
} = {}): NewYearGreetingDecision {
	const now = options.now ?? new Date();
	const { year, month } = getJstYearMonthDay(now);
	const isPreview = isNewYearGreetingPreviewQuery(options.search);

	if (isPreview) {
		const displayYear = month === 12 ? year + 1 : year;
		return {
			shouldShow: true,
			year: displayYear,
			isPreview: true,
		};
	}

	if (options.pathname?.startsWith('/miauth')) {
		return {
			shouldShow: false,
			year,
			isPreview: false,
		};
	}

	if (!isNewYearGreetingPeriod(now)) {
		return {
			shouldShow: false,
			year,
			isPreview: false,
		};
	}

	const normalizedSeenYear = options.seenYear?.trim() ?? null;
	if (normalizedSeenYear === String(year)) {
		return {
			shouldShow: false,
			year,
			isPreview: false,
		};
	}

	return {
		shouldShow: true,
		year,
		isPreview: false,
	};
}

export function shouldPlayNewYearGreetingEffect(options: {
	animationEnabled: boolean;
	prefersReducedMotion: boolean;
}): boolean {
	return options.animationEnabled && !options.prefersReducedMotion;
}
