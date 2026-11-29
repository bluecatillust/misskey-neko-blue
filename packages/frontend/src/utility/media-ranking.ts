/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

export type MediaRankingPeriodPreset =
	| '7d'
	| '30d'
	| 'thisMonth'
	| 'lastMonth'
	| 'thisYear'
	| 'all'
	| 'custom';

export type MediaRankingSelectionPreset = 4 | 10;

export type MediaRankingDateRange = {
	sinceDate?: number;
	untilDate?: number;
	label: string;
	invalid?: boolean;
};

export const MAX_NOTE_ATTACHMENTS = 16;

function pad2(value: number): string {
	return String(value).padStart(2, '0');
}

export function formatDateInputValue(date: Date): string {
	return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function formatDisplayDate(date: Date): string {
	return `${date.getFullYear()}/${pad2(date.getMonth() + 1)}/${pad2(date.getDate())}`;
}

export function parseDateInputValue(value: string): Date | null {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
	if (match == null) return null;

	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	const date = new Date(year, month - 1, day);

	if (
		date.getFullYear() !== year
		|| date.getMonth() !== month - 1
		|| date.getDate() !== day
	) {
		return null;
	}

	return date;
}

function startOfDay(date: Date): Date {
	return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

function endOfDay(date: Date): Date {
	return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

export function getDefaultCustomDateRange(now: Date = new Date()): { start: string; end: string } {
	const end = startOfDay(now);
	const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 29);
	return {
		start: formatDateInputValue(start),
		end: formatDateInputValue(end),
	};
}

export function resolveMediaRankingDateRange(
	preset: MediaRankingPeriodPreset,
	options: {
		now?: Date;
		customStart?: string;
		customEnd?: string;
		allLabel: string;
	},
): MediaRankingDateRange {
	const now = options.now ?? new Date();
	const todayStart = startOfDay(now);
	const todayEnd = endOfDay(now);

	switch (preset) {
		case '7d': {
			const start = new Date(todayStart.getFullYear(), todayStart.getMonth(), todayStart.getDate() - 6);
			return {
				sinceDate: start.getTime(),
				untilDate: todayEnd.getTime(),
				label: `${formatDisplayDate(start)}〜${formatDisplayDate(todayStart)}`,
			};
		}
		case '30d': {
			const start = new Date(todayStart.getFullYear(), todayStart.getMonth(), todayStart.getDate() - 29);
			return {
				sinceDate: start.getTime(),
				untilDate: todayEnd.getTime(),
				label: `${formatDisplayDate(start)}〜${formatDisplayDate(todayStart)}`,
			};
		}
		case 'thisMonth': {
			const start = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);
			return {
				sinceDate: start.getTime(),
				untilDate: todayEnd.getTime(),
				label: `${formatDisplayDate(start)}〜${formatDisplayDate(todayStart)}`,
			};
		}
		case 'lastMonth': {
			const start = new Date(todayStart.getFullYear(), todayStart.getMonth() - 1, 1);
			const endDay = new Date(todayStart.getFullYear(), todayStart.getMonth(), 0);
			return {
				sinceDate: start.getTime(),
				untilDate: endOfDay(endDay).getTime(),
				label: `${formatDisplayDate(start)}〜${formatDisplayDate(endDay)}`,
			};
		}
		case 'thisYear': {
			const start = new Date(todayStart.getFullYear(), 0, 1);
			return {
				sinceDate: start.getTime(),
				untilDate: todayEnd.getTime(),
				label: `${formatDisplayDate(start)}〜${formatDisplayDate(todayStart)}`,
			};
		}
		case 'all': {
			return {
				label: options.allLabel,
			};
		}
		case 'custom': {
			const startDate = options.customStart ? parseDateInputValue(options.customStart) : null;
			const endDate = options.customEnd ? parseDateInputValue(options.customEnd) : null;

			if (startDate != null && endDate != null) {
				const sinceDate = startOfDay(startDate).getTime();
				const untilDate = endOfDay(endDate).getTime();
				if (sinceDate > untilDate) {
					return {
						label: '',
						invalid: true,
					};
				}

				const startLabel = formatDisplayDate(startDate);
				const endLabel = formatDisplayDate(endDate);
				return {
					sinceDate,
					untilDate,
					label: startLabel === endLabel ? startLabel : `${startLabel}〜${endLabel}`,
				};
			}

			if (startDate != null) {
				return {
					sinceDate: startOfDay(startDate).getTime(),
					label: `${formatDisplayDate(startDate)}〜`,
				};
			}

			if (endDate != null) {
				return {
					untilDate: endOfDay(endDate).getTime(),
					label: `〜${formatDisplayDate(endDate)}`,
				};
			}

			return {
				label: options.allLabel,
			};
		}
	}
}

export function selectTopNoteIds<T extends { noteId: string }>(
	items: readonly T[],
	count: MediaRankingSelectionPreset,
): string[] {
	return items.slice(0, count).map(item => item.noteId);
}

export function collectMediaRankingFiles<T extends { noteId: string; file: { id: string } }>(
	items: readonly T[],
	selectedNoteIds: ReadonlySet<string>,
	maxFiles = MAX_NOTE_ATTACHMENTS,
): T['file'][] {
	const files: T['file'][] = [];
	const seenFileIds = new Set<string>();

	for (const item of items) {
		if (!selectedNoteIds.has(item.noteId)) continue;
		if (seenFileIds.has(item.file.id)) continue;

		seenFileIds.add(item.file.id);
		files.push(item.file);

		if (files.length >= maxFiles) break;
	}

	return files;
}

export function buildMediaRankingShareText(
	formatTitle: (period: string) => string,
	periodLabel: string,
): string {
	return formatTitle(periodLabel);
}
