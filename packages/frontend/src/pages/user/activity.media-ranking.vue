<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<div v-if="isSelf" class="_panel" :class="$style.root">
	<div :class="$style.controls">
		<MkSelect v-model="periodPreset" :items="periodItems">
			<template #label>{{ i18n.ts.mediaRankingPeriod }}</template>
		</MkSelect>

		<div v-if="periodPreset === 'custom'" :class="$style.dateRange">
			<MkInput v-model="customStart" type="date">
				<template #label>{{ i18n.ts.mediaRankingStartDate }}</template>
			</MkInput>
			<MkInput v-model="customEnd" type="date">
				<template #label>{{ i18n.ts.mediaRankingEndDate }}</template>
			</MkInput>
		</div>

		<MkSwitch v-model="excludeSensitive">
			<template #label>{{ i18n.ts.mediaRankingExcludeSensitive }}</template>
		</MkSwitch>
	</div>

	<div v-if="currentRange.invalid" :class="$style.message">
		<i class="ti ti-alert-triangle"></i>
		<span>{{ i18n.ts.mediaRankingInvalidRange }}</span>
	</div>
	<MkLoading v-else-if="fetching"/>
	<MkError v-else-if="fetchError" @retry="fetchRanking"/>
	<div v-else-if="items.length === 0" :class="$style.message">
		<span>{{ i18n.ts.mediaRankingEmpty }}</span>
	</div>
	<template v-else>
		<div :class="$style.toolbar">
			<div :class="$style.presets">
				<MkButton
					small
					:primary="activeSelectionPreset === 4"
					@click="applySelectionPreset(4)"
				>
					{{ i18n.ts.mediaRankingPresetTop4 }}
				</MkButton>
				<MkButton
					small
					:primary="activeSelectionPreset === 10"
					@click="applySelectionPreset(10)"
				>
					{{ i18n.ts.mediaRankingPresetTop10 }}
				</MkButton>
				<span :class="$style.selectedCount">
					{{ i18n.tsx.mediaRankingSelectedCount({ count: number(selectedCount) }) }}
				</span>
			</div>

			<MkButton
				primary
				small
				:disabled="selectedFiles.length === 0"
				@click="shareRanking"
			>
				<i class="ti ti-share"></i> {{ i18n.ts.mediaRankingShare }}
			</MkButton>
		</div>

		<div :class="$style.list">
			<div
				v-for="(item, index) in items"
				:key="item.noteId"
				:class="[$style.item, { [$style.itemSelected]: isSelected(item.noteId) }]"
			>
				<label :class="$style.checkboxLabel">
					<input
						type="checkbox"
						:checked="isSelected(item.noteId)"
						:class="$style.checkbox"
						@change="toggleSelection(item.noteId)"
					>
				</label>

				<div :class="$style.rank">{{ index + 1 }}</div>

				<div :class="$style.thumbnailWrap">
					<MkDriveFileThumbnail
						:file="item.file"
						fit="cover"
						:highlightWhenSensitive="true"
						:class="$style.thumbnail"
					/>
				</div>

				<div :class="$style.info">
					<div :class="$style.scoreRow">
						<strong :class="$style.score">
							{{ i18n.tsx.mediaRankingScore({ count: number(item.score) }) }}
						</strong>
						<span :class="$style.meta">
							<MkTime :time="item.createdAt"/>
						</span>
					</div>

					<div :class="$style.breakdown">
						{{ i18n.tsx.mediaRankingScoreBreakdown({
							reactions: number(item.reactionCount),
							renotes: number(item.renoteCount),
							replies: number(item.repliesCount),
							clips: number(item.clippedCount),
						}) }}
					</div>

					<div v-if="item.text" :class="$style.excerpt">{{ item.text }}</div>
				</div>

				<MkA
					:to="`/notes/${item.noteId}`"
					:title="i18n.ts.mediaRankingOpenNote"
					:class="$style.noteLink"
				>
					<i class="ti ti-external-link"></i>
				</MkA>
			</div>
		</div>
	</template>
</div>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from 'vue';
import * as Misskey from 'misskey-js';
import MkButton from '@/components/MkButton.vue';
import MkDriveFileThumbnail from '@/components/MkDriveFileThumbnail.vue';
import MkInput from '@/components/MkInput.vue';
import MkSelect from '@/components/MkSelect.vue';
import MkSwitch from '@/components/MkSwitch.vue';
import number from '@/filters/number.js';
import { $i } from '@/i.js';
import { i18n } from '@/i18n.js';
import * as os from '@/os.js';
import { misskeyApi } from '@/utility/misskey-api.js';
import {
	buildMediaRankingShareText,
	collectMediaRankingFiles,
	getDefaultCustomDateRange,
	resolveMediaRankingDateRange,
	selectTopNoteIds,
} from '@/utility/media-ranking.js';
import type {
	MediaRankingPeriodPreset,
	MediaRankingSelectionPreset,
} from '@/utility/media-ranking.js';

type RankingItem = Misskey.Endpoints['i/media-ranking']['res']['items'][number];

const props = defineProps<{
	user: Misskey.entities.User;
}>();

const isSelf = computed(() => $i != null && $i.id === props.user.id);

const defaultCustomRange = getDefaultCustomDateRange();
const periodPreset = ref<MediaRankingPeriodPreset>('30d');
const customStart = ref(defaultCustomRange.start);
const customEnd = ref(defaultCustomRange.end);
const excludeSensitive = ref(false);
const selectionPreset = ref<MediaRankingSelectionPreset>(4);

const items = ref<RankingItem[]>([]);
const selectedNoteIds = ref<Set<string>>(new Set());
const fetching = ref(false);
const fetchError = ref(false);
let requestSeq = 0;

const periodItems = computed(() => [
	{ label: i18n.ts.mediaRankingPeriod7Days, value: '7d' as const },
	{ label: i18n.ts.mediaRankingPeriod30Days, value: '30d' as const },
	{ label: i18n.ts.mediaRankingPeriodThisMonth, value: 'thisMonth' as const },
	{ label: i18n.ts.mediaRankingPeriodLastMonth, value: 'lastMonth' as const },
	{ label: i18n.ts.mediaRankingPeriodThisYear, value: 'thisYear' as const },
	{ label: i18n.ts.mediaRankingPeriodAll, value: 'all' as const },
	{ label: i18n.ts.mediaRankingPeriodCustom, value: 'custom' as const },
]);

const currentRange = computed(() => resolveMediaRankingDateRange(periodPreset.value, {
	customStart: customStart.value,
	customEnd: customEnd.value,
	allLabel: i18n.ts.mediaRankingPeriodAll,
}));

const selectedCount = computed(() => items.value.filter(item => selectedNoteIds.value.has(item.noteId)).length);

const selectedFiles = computed(() => collectMediaRankingFiles(items.value, selectedNoteIds.value));

const activeSelectionPreset = computed<MediaRankingSelectionPreset | null>(() => {
	const current = items.value.filter(item => selectedNoteIds.value.has(item.noteId)).map(item => item.noteId);
	const candidates: readonly MediaRankingSelectionPreset[] = selectionPreset.value === 10 ? [10, 4] : [4, 10];
	for (const preset of candidates) {
		const expected = selectTopNoteIds(items.value, preset);
		if (current.length === expected.length && current.every((id, index) => id === expected[index])) {
			return preset;
		}
	}
	return null;
});

function isSelected(noteId: string): boolean {
	return selectedNoteIds.value.has(noteId);
}

function applySelectionPreset(preset: MediaRankingSelectionPreset): void {
	selectionPreset.value = preset;
	selectedNoteIds.value = new Set(selectTopNoteIds(items.value, preset));
}

function toggleSelection(noteId: string): void {
	const next = new Set(selectedNoteIds.value);
	if (next.has(noteId)) {
		next.delete(noteId);
	} else {
		next.add(noteId);
	}
	selectedNoteIds.value = next;
}

async function fetchRanking(): Promise<void> {
	if (!isSelf.value) return;

	const range = currentRange.value;
	if (range.invalid) {
		items.value = [];
		selectedNoteIds.value = new Set();
		fetching.value = false;
		fetchError.value = false;
		return;
	}

	const seq = ++requestSeq;
	fetching.value = true;
	fetchError.value = false;

	try {
		const res = await misskeyApi('i/media-ranking', {
			sinceDate: range.sinceDate,
			untilDate: range.untilDate,
			excludeSensitive: excludeSensitive.value,
			limit: 10,
		});
		if (seq !== requestSeq) return;

		items.value = res.items;
		selectedNoteIds.value = new Set(selectTopNoteIds(res.items, selectionPreset.value));
	} catch {
		if (seq !== requestSeq) return;
		fetchError.value = true;
	} finally {
		if (seq === requestSeq) {
			fetching.value = false;
		}
	}
}

function shareRanking(): void {
	if (selectedFiles.value.length === 0 || currentRange.value.invalid) return;

	os.post({
		initialText: buildMediaRankingShareText(
			period => i18n.tsx.mediaRankingShareTitle({ period }),
			currentRange.value.label,
		),
		initialFiles: selectedFiles.value,
		instant: true,
	});
}

watch(
	[() => props.user.id, periodPreset, customStart, customEnd, excludeSensitive],
	() => {
		void fetchRanking();
	},
	{ immediate: true },
);
</script>

<style lang="scss" module>
.root {
	padding: 16px;
}

.controls {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.dateRange {
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	gap: 12px;
}

.message {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 8px;
	padding: 24px 12px;
	opacity: 0.75;
	text-align: center;
}

.toolbar {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	margin-top: 16px;
	padding-top: 16px;
	border-top: solid 1px var(--MI_THEME-divider);
}

.presets {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px;
}

.selectedCount {
	font-size: 0.9em;
	opacity: 0.75;
	font-variant-numeric: tabular-nums;
}

.list {
	display: flex;
	flex-direction: column;
	gap: 8px;
	margin-top: 12px;
}

.item {
	display: flex;
	align-items: center;
	gap: 10px;
	padding: 8px 10px;
	border-radius: var(--MI-radius);
	background: var(--MI_THEME-bg);
	border: solid 1px transparent;
}

.itemSelected {
	border-color: var(--MI_THEME-accent);
}

.checkboxLabel {
	display: flex;
	align-items: center;
	cursor: pointer;
}

.checkbox {
	width: 16px;
	height: 16px;
	cursor: pointer;
	accent-color: var(--MI_THEME-accent);
}

.rank {
	width: 24px;
	text-align: center;
	font-weight: bold;
	font-variant-numeric: tabular-nums;
	flex-shrink: 0;
}

.thumbnailWrap {
	width: 56px;
	height: 56px;
	border-radius: calc(var(--MI-radius) / 2);
	overflow: hidden;
	flex-shrink: 0;
}

.thumbnail {
	width: 100%;
	height: 100%;
}

.info {
	min-width: 0;
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 2px;
}

.scoreRow {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	gap: 8px;
}

.score {
	font-variant-numeric: tabular-nums;
}

.meta {
	font-size: 0.85em;
	opacity: 0.7;
	flex-shrink: 0;
}

.breakdown {
	font-size: 0.8em;
	opacity: 0.75;
	font-variant-numeric: tabular-nums;
}

.excerpt {
	font-size: 0.85em;
	opacity: 0.85;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.noteLink {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 32px;
	height: 32px;
	flex-shrink: 0;
	opacity: 0.75;

	&:hover {
		opacity: 1;
		color: var(--MI_THEME-accent);
	}
}

@media (max-width: 500px) {
	.dateRange {
		grid-template-columns: 1fr;
	}
}
</style>
