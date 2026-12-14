<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<MkModalWindow
	ref="dialog"
	:width="760"
	:height="680"
	:withOkButton="false"
	@close="dialog?.close()"
	@esc="dialog?.close()"
	@closed="emit('closed')"
>
	<template #header>
		<i class="ti ti-sparkles" style="margin-right: 6px;"></i>
		{{ i18n.ts._mediaEffect.editTitle }}
	</template>

	<div :class="$style.body">
		<div :class="$style.previewSection">
			<div :class="$style.previewBox">
				<video
					v-if="resolvedPreviewType === 'video' && resolvedPreviewUrl && !useImageForVideo"
					:src="resolvedPreviewUrl"
					:class="$style.previewMedia"
					preload="metadata"
					muted
					playsinline
				></video>
				<img
					v-else-if="resolvedPreviewUrl"
					:src="resolvedPreviewUrl"
					:class="$style.previewMedia"
					alt=""
				/>
				<div v-else :class="$style.previewEmpty">
					<i class="ti ti-sparkles"></i>
				</div>
				<MkMediaEffectOverlay
					v-if="draftEffect != null"
					:class="$style.previewOverlay"
					:effect="draftEffect"
					mode="modal"
					:active="true"
				/>
			</div>

			<div :class="$style.statusRow">
				<span :class="$style.statusSummary">
					{{ draftSummary }}
				</span>
				<span v-if="draftMeta != null" :class="$style.scopeBadge">
					{{ draftMeta.scope === 'fullscreen' ? i18n.ts._mediaEffect.scopeFullscreen : i18n.ts._mediaEffect.scopeFrame }}
				</span>
			</div>

			<div :class="$style.intensityBlock">
				<div :class="$style.sectionLabel">{{ i18n.ts._mediaEffect.intensity }}</div>
				<div :class="$style.segmented">
					<button
						v-for="level in MEDIA_EFFECT_INTENSITIES"
						:key="level"
						type="button"
						class="_button"
						:class="[$style.segmentedBtn, { [$style.segmentedActive]: draftIntensity === level }]"
						:disabled="draftKind == null"
						@click="draftIntensity = level"
					>
						{{ MEDIA_EFFECT_INTENSITY_LABELS[level] }}
					</button>
				</div>
			</div>

			<div v-if="draftKind === 'pink-spotlight'" :class="$style.flashOptionsBox">
				<div :class="$style.sectionLabel">{{ i18n.ts._mediaEffect.spotlightColor }}</div>
				<div :class="$style.spotlightColorGrid">
					<button
						v-for="clr in MEDIA_EFFECT_SPOTLIGHT_SINGLE_COLORS"
						:key="clr"
						type="button"
						class="_button"
						:class="[$style.spotlightColorChip, { [$style.spotlightColorActive]: draftSpotlightColor === clr }]"
						@click="draftSpotlightColor = clr"
					>
						<span :class="$style.spotlightSwatch" :style="{ background: MEDIA_EFFECT_SPOTLIGHT_COLOR_SWATCHES[clr] }"></span>
						<span :class="$style.spotlightColorLabel">{{ MEDIA_EFFECT_SPOTLIGHT_COLOR_LABELS[clr] }}</span>
					</button>
				</div>
				<div :class="$style.spotlightDynamicGrid">
					<button
						v-for="clr in MEDIA_EFFECT_SPOTLIGHT_DYNAMIC_COLORS"
						:key="clr"
						type="button"
						class="_button"
						:class="[$style.spotlightDynamicChip, { [$style.spotlightColorActive]: draftSpotlightColor === clr }]"
						@click="draftSpotlightColor = clr"
					>
						<span :class="$style.spotlightSwatch" :style="{ background: MEDIA_EFFECT_SPOTLIGHT_COLOR_SWATCHES[clr] }"></span>
						<span :class="$style.spotlightDynamicLabel">{{ MEDIA_EFFECT_SPOTLIGHT_COLOR_LABELS[clr] }}</span>
					</button>
				</div>
			</div>

			<div v-if="draftKind === 'flash-text'" :class="$style.flashOptionsBox">
				<div :class="$style.sectionLabel">{{ i18n.ts._mediaEffect.flashTextLabel }}</div>
				<input
					v-model="draftText"
					type="text"
					:maxlength="MEDIA_EFFECT_TEXT_MAX_LENGTH"
					:placeholder="i18n.ts._mediaEffect.flashTextPlaceholder"
					:class="$style.textInput"
				/>
				<div :class="$style.presetChips">
					<button
						v-for="preset in FLASH_TEXT_PRESET_EXAMPLES"
						:key="preset.label"
						type="button"
						class="_button"
						:class="$style.presetChip"
						@click="applyFlashPreset(preset.text, preset.style)"
					>
						{{ preset.label }}
					</button>
				</div>

				<div :class="$style.sectionLabel">{{ i18n.ts._mediaEffect.flashTextStyle }}</div>
				<div :class="$style.styleGrid">
					<button
						v-for="st in MEDIA_EFFECT_TEXT_STYLES"
						:key="st"
						type="button"
						class="_button"
						:class="[$style.styleBtn, { [$style.segmentedActive]: draftTextStyle === st }]"
						@click="draftTextStyle = st"
					>
						{{ MEDIA_EFFECT_TEXT_STYLE_ICONS[st] }} {{ MEDIA_EFFECT_TEXT_STYLE_LABELS[st] }}
					</button>
				</div>

				<div :class="$style.sectionLabel">{{ i18n.ts._mediaEffect.flashTextSpeed }}</div>
				<div :class="$style.segmented">
					<button
						v-for="spd in MEDIA_EFFECT_TEXT_SPEEDS"
						:key="spd"
						type="button"
						class="_button"
						:class="[$style.segmentedBtn, { [$style.segmentedActive]: draftTextSpeed === spd }]"
						@click="draftTextSpeed = spd"
					>
						{{ MEDIA_EFFECT_TEXT_SPEED_LABELS[spd] }}
					</button>
				</div>

				<div :class="$style.sectionLabel">{{ i18n.ts._mediaEffect.flashTextSize }}</div>
				<div :class="$style.segmented">
					<button
						v-for="sz in MEDIA_EFFECT_TEXT_SIZES"
						:key="sz"
						type="button"
						class="_button"
						:class="[$style.segmentedBtn, { [$style.segmentedActive]: draftTextSize === sz }]"
						@click="draftTextSize = sz"
					>
						{{ MEDIA_EFFECT_TEXT_SIZE_LABELS[sz] }}
					</button>
				</div>
			</div>

			<div :class="$style.notes">
				<div>{{ i18n.ts._mediaEffect.federationNote }}</div>
				<div v-if="draftKind === 'seasonal-limited'">
					{{ i18n.ts._mediaEffect.seasonalPersistNote }}
				</div>
				<div v-if="showExpiredSeasonalWarning" :class="$style.warnText">
					{{ i18n.ts._mediaEffect.seasonalExpiredWarn }}
				</div>
				<div v-if="prefer.s.disableShowingAnimatedImages" :class="$style.warnText">
					{{ i18n.ts._mediaEffect.animatedImagesDisabledNote }}
				</div>
				<MkA to="/media-effects-preview" :class="$style.previewPageLink" @click="dialog?.close()">
					<i class="ti ti-external-link"></i> {{ i18n.ts._mediaEffect.openPreviewPage }}
				</MkA>
			</div>
		</div>

		<div :class="$style.pickerSection">
			<div :class="$style.categoryTabs">
				<button
					type="button"
					class="_button"
					:class="[$style.catTab, { [$style.catTabActive]: activeCategory === 'all' }]"
					@click="activeCategory = 'all'"
				>
					{{ i18n.ts._mediaEffect.allCategories }}
				</button>
				<button
					v-for="cat in MEDIA_EFFECT_CATEGORIES"
					:key="cat"
					type="button"
					class="_button"
					:class="[$style.catTab, { [$style.catTabActive]: activeCategory === cat }]"
					@click="activeCategory = cat"
				>
					{{ MEDIA_EFFECT_CATEGORY_LABELS[cat] }}
				</button>
			</div>

			<div :class="$style.effectGrid">
				<button
					type="button"
					class="_button"
					:class="[$style.effectChip, { [$style.effectChipActive]: draftKind === null }]"
					@click="selectPermanent(null)"
				>
					<span :class="$style.chipIcon"><i class="ti ti-ban"></i></span>
					<span :class="$style.chipText">
						<span :class="$style.chipName">{{ i18n.ts._mediaEffect.none }}</span>
					</span>
				</button>
				<button
					v-if="showSeasonalSlot && initialExpiredSeasonal != null"
					type="button"
					class="_button"
					:class="[$style.effectChip, $style.seasonalExpiredChip, { [$style.effectChipActive]: draftKind === 'seasonal-limited' && draftSeasonalId === initialExpiredSeasonal.id }]"
					:title="initialExpiredSeasonal.description"
					@click="selectSeasonal(initialExpiredSeasonal.id)"
				>
					<span :class="$style.chipIcon">{{ initialExpiredSeasonal.icon }}</span>
					<span :class="$style.chipText">
						<span :class="$style.chipNameRow">
							<span :class="$style.chipName">{{ initialExpiredSeasonal.label }}</span>
							<span :class="$style.seasonalExpiredBadge">{{ i18n.ts._mediaEffect.seasonalExpiredCurrent }}</span>
						</span>
						<span :class="$style.chipDesc">{{ initialExpiredSeasonal.description }}</span>
					</span>
				</button>
				<button
					v-if="showSeasonalSlot && seasonalState.active != null"
					type="button"
					class="_button"
					:class="[$style.effectChip, $style.seasonalChip, { [$style.effectChipActive]: draftKind === 'seasonal-limited' && draftSeasonalId === seasonalState.active.id }]"
					:title="seasonalState.active.description"
					@click="selectSeasonal(seasonalState.active.id)"
				>
					<span :class="$style.chipIcon">{{ seasonalState.active.icon }}</span>
					<span :class="$style.chipText">
						<span :class="$style.chipNameRow">
							<span :class="$style.chipName">{{ seasonalState.active.label }}</span>
							<span :class="$style.seasonalBadge">{{ i18n.ts._mediaEffect.seasonalLimitedBadge }} {{ formatSeasonalDateRange(seasonalState.active) }}</span>
						</span>
						<span :class="$style.chipDesc">{{ seasonalState.active.description }}</span>
					</span>
				</button>
				<button
					v-else-if="showSeasonalSlot"
					type="button"
					class="_button"
					:class="[$style.effectChip, $style.seasonalTeaserChip]"
					disabled
				>
					<span :class="$style.chipIcon">{{ seasonalState.next.icon }}</span>
					<span :class="$style.chipText">
						<span :class="$style.chipName">{{ i18n.ts._mediaEffect.seasonalOffSeasonTitle }}</span>
						<span :class="$style.chipDesc">{{ i18n.ts._mediaEffect.seasonalOffSeasonNextPrefix }} {{ formatSeasonalDateRange(seasonalState.next) }} {{ seasonalState.next.icon }} {{ seasonalState.next.label }}</span>
					</span>
				</button>
				<button
					v-for="ef in filteredEffects"
					:key="ef.id"
					type="button"
					class="_button"
					:class="[$style.effectChip, { [$style.effectChipActive]: draftKind === ef.id }]"
					:title="ef.description"
					@click="selectPermanent(ef.id)"
				>
					<span :class="$style.chipIcon">{{ ef.icon }}</span>
					<span :class="$style.chipText">
						<span :class="$style.chipName">{{ ef.label }}</span>
						<span :class="$style.chipDesc">{{ ef.description }}</span>
					</span>
				</button>
			</div>
		</div>
	</div>

	<template #footer>
		<div :class="$style.footer">
			<MkButton rounded @click="dialog?.close()">{{ i18n.ts.cancel }}</MkButton>
			<div :class="$style.footerRight">
				<MkButton v-if="canApplyAll" rounded @click="submit(true)">
					<i class="ti ti-sparkles"></i> {{ i18n.ts._mediaEffect.applyAllAttached }}
				</MkButton>
				<MkButton primary gradate rounded @click="submit(false)">
					<i class="ti ti-check"></i> {{ canApplyAll ? i18n.ts._mediaEffect.applyThisOnly : i18n.ts.save }}
				</MkButton>
			</div>
		</div>
	</template>
</MkModalWindow>
</template>

<script lang="ts" setup>
import { computed, ref, useTemplateRef } from 'vue';
import * as Misskey from 'misskey-js';
import MkModalWindow from '@/components/MkModalWindow.vue';
import MkButton from '@/components/MkButton.vue';
import MkMediaEffectOverlay from '@/components/MkMediaEffectOverlay.vue';
import { i18n } from '@/i18n.js';
import { prefer } from '@/preferences.js';
import {
	FLASH_TEXT_PRESET_EXAMPLES,
	MEDIA_EFFECT_CATEGORIES,
	MEDIA_EFFECT_CATEGORY_LABELS,
	MEDIA_EFFECT_INTENSITIES,
	MEDIA_EFFECT_INTENSITY_LABELS,
	MEDIA_EFFECT_PERMANENT_LIST,
	MEDIA_EFFECT_SPOTLIGHT_COLOR_LABELS,
	MEDIA_EFFECT_SPOTLIGHT_COLOR_SWATCHES,
	MEDIA_EFFECT_SPOTLIGHT_DYNAMIC_COLORS,
	MEDIA_EFFECT_SPOTLIGHT_SINGLE_COLORS,
	MEDIA_EFFECT_TEXT_MAX_LENGTH,
	MEDIA_EFFECT_TEXT_SIZES,
	MEDIA_EFFECT_TEXT_SIZE_LABELS,
	MEDIA_EFFECT_TEXT_SPEEDS,
	MEDIA_EFFECT_TEXT_SPEED_LABELS,
	MEDIA_EFFECT_TEXT_STYLES,
	MEDIA_EFFECT_TEXT_STYLE_ICONS,
	MEDIA_EFFECT_TEXT_STYLE_LABELS,
	formatMediaEffectSummary,
	formatSeasonalDateRange,
	getMediaEffectMeta,
	getMediaEffectSeasonalMeta,
	normalizeMediaEffect,
	resolveSeasonalLimitedMediaEffectState,
} from '@/utility/media-effect.js';
import type {
	MediaEffectCategory,
	MediaEffectConfig,
	MediaEffectIntensity,
	MediaEffectKind,
	MediaEffectSeasonalId,
	MediaEffectSpotlightColor,
	MediaEffectTextSize,
	MediaEffectTextSpeed,
	MediaEffectTextStyle,
} from '@/utility/media-effect.js';

const props = withDefaults(defineProps<{
	file?: Misskey.entities.DriveFile | null;
	previewUrl?: string | null;
	previewType?: 'image' | 'video';
	default?: MediaEffectConfig | null;
	allowApplyAll?: boolean;
}>(), {
	file: null,
	previewUrl: null,
	previewType: 'image',
	default: null,
	allowApplyAll: false,
});

const emit = defineEmits<{
	(ev: 'done', payload: { effect: MediaEffectConfig | null; applyAll: boolean }): void;
	(ev: 'closed'): void;
}>();

const dialog = useTemplateRef('dialog');

const initial = normalizeMediaEffect(props.default);
const seasonalState = resolveSeasonalLimitedMediaEffectState();
const initialExpiredSeasonal = (
	initial?.kind === 'seasonal-limited' &&
	initial.seasonalId != null &&
	seasonalState.active?.id !== initial.seasonalId
)
	? getMediaEffectSeasonalMeta(initial.seasonalId)
	: null;

const draftKind = ref<MediaEffectKind | null>(initial?.kind ?? null);
const draftIntensity = ref<MediaEffectIntensity>(initial?.intensity ?? 'normal');
const draftSpotlightColor = ref<MediaEffectSpotlightColor>(initial?.spotlightColor ?? 'pink');
const draftSeasonalId = ref<MediaEffectSeasonalId | null>(initial?.kind === 'seasonal-limited' ? (initial.seasonalId ?? null) : null);
const draftText = ref<string>(initial?.text ?? '');
const draftTextStyle = ref<MediaEffectTextStyle>(initial?.textStyle ?? 'pop');
const draftTextSpeed = ref<MediaEffectTextSpeed>(initial?.textSpeed ?? 'normal');
const draftTextSize = ref<MediaEffectTextSize>(initial?.textSize ?? 'normal');
const activeCategory = ref<'all' | MediaEffectCategory>('all');

const showSeasonalSlot = computed(() => activeCategory.value === 'all' || activeCategory.value === 'neko');

const showExpiredSeasonalWarning = computed(() => (
	initialExpiredSeasonal != null &&
	!(draftKind.value === 'seasonal-limited' && draftSeasonalId.value === initialExpiredSeasonal.id)
));

const canApplyAll = computed(() => (
	props.allowApplyAll &&
	!(draftKind.value === 'seasonal-limited' && draftSeasonalId.value !== seasonalState.active?.id)
));

const draftEffect = computed<MediaEffectConfig | null>(() => {
	if (draftKind.value == null) return null;
	if (draftKind.value === 'seasonal-limited') {
		return normalizeMediaEffect({
			kind: draftKind.value,
			intensity: draftIntensity.value,
			seasonalId: draftSeasonalId.value,
		});
	}
	if (draftKind.value === 'pink-spotlight') {
		return normalizeMediaEffect({
			kind: draftKind.value,
			intensity: draftIntensity.value,
			spotlightColor: draftSpotlightColor.value,
		});
	}
	if (draftKind.value === 'flash-text') {
		return normalizeMediaEffect({
			kind: draftKind.value,
			intensity: draftIntensity.value,
			text: draftText.value,
			textStyle: draftTextStyle.value,
			textSpeed: draftTextSpeed.value,
			textSize: draftTextSize.value,
		});
	}
	return {
		kind: draftKind.value,
		intensity: draftIntensity.value,
	};
});

function selectPermanent(kind: MediaEffectKind | null) {
	draftKind.value = kind;
}

function selectSeasonal(seasonalId: MediaEffectSeasonalId) {
	draftKind.value = 'seasonal-limited';
	draftSeasonalId.value = seasonalId;
}

function applyFlashPreset(text: string, style: MediaEffectTextStyle) {
	draftText.value = text;
	draftTextStyle.value = style;
}

const draftMeta = computed(() => (
	draftKind.value != null ? getMediaEffectMeta(draftKind.value) : null
));

const draftSummary = computed(() => formatMediaEffectSummary(draftEffect.value));

const filteredEffects = computed(() => (
	activeCategory.value === 'all'
		? MEDIA_EFFECT_PERMANENT_LIST
		: MEDIA_EFFECT_PERMANENT_LIST.filter((item) => item.category === activeCategory.value)
));

const resolvedPreviewType = computed<'image' | 'video'>(() => {
	if (props.file != null) {
		return props.file.type.startsWith('video/') ? 'video' : 'image';
	}
	return props.previewType;
});

const useImageForVideo = computed(() => (
	props.file != null && props.file.type.startsWith('video/') && props.file.thumbnailUrl != null
));

const resolvedPreviewUrl = computed<string | null>(() => {
	if (props.previewUrl != null) return props.previewUrl;
	if (props.file == null) return null;
	if (props.file.type.startsWith('video/')) {
		return props.file.thumbnailUrl ?? props.file.url;
	}
	return props.file.url;
});

function submit(applyAll: boolean) {
	emit('done', {
		effect: draftEffect.value,
		applyAll: applyAll && canApplyAll.value,
	});
	dialog.value?.close();
}
</script>

<style lang="scss" module>
.body {
	padding: 16px;
	display: grid;
	grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
	gap: 16px;
	align-items: start;
}

@media (max-width: 680px) {
	.body {
		grid-template-columns: 1fr;
	}
}

.previewSection {
	display: flex;
	flex-direction: column;
	gap: 10px;
}

.previewBox {
	position: relative;
	width: 100%;
	aspect-ratio: 16 / 10;
	border-radius: 10px;
	overflow: hidden;
	background: #0d1017;
	border: 1px solid var(--MI_THEME-divider);
}

.previewMedia {
	display: block;
	width: 100%;
	height: 100%;
	object-fit: contain;
}

.previewEmpty {
	width: 100%;
	height: 100%;
	display: grid;
	place-items: center;
	font-size: 2rem;
	opacity: 0.4;
}

.previewOverlay {
	z-index: 2;
}

.statusRow {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	font-size: 0.85em;
}

.statusSummary {
	font-weight: 700;
}

.scopeBadge {
	font-size: 0.82em;
	padding: 2px 8px;
	border-radius: 999px;
	background: var(--MI_THEME-accentedBg);
	color: var(--MI_THEME-accent);
	font-weight: 700;
	flex-shrink: 0;
}

.intensityBlock {
	display: flex;
	flex-direction: column;
	gap: 6px;
}

.sectionLabel {
	font-size: 0.82em;
	opacity: 0.75;
	font-weight: 700;
}

.segmented {
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 4px;
	padding: 4px;
	border-radius: 10px;
	background: var(--MI_THEME-panel);
	border: 1px solid var(--MI_THEME-divider);
}

.segmentedBtn {
	padding: 6px 4px;
	border-radius: 7px;
	font-size: 0.85em;
	font-weight: 600;
	text-align: center;

	&:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}
}

.segmentedActive {
	background: var(--MI_THEME-accent);
	color: var(--MI_THEME-fgOnAccent);
}

.flashOptionsBox {
	display: flex;
	flex-direction: column;
	gap: 6px;
	padding: 10px;
	border-radius: 10px;
	background: var(--MI_THEME-panel);
	border: 1px solid var(--MI_THEME-divider);
}

.textInput {
	width: 100%;
	box-sizing: border-box;
	padding: 7px 10px;
	border-radius: 8px;
	border: 1px solid var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	color: var(--MI_THEME-fg);
	font: inherit;
	font-size: 0.85em;
}

.presetChips {
	display: flex;
	flex-wrap: wrap;
	gap: 4px;
}

.presetChip {
	font-size: 0.74em;
	font-weight: 600;
	padding: 3px 7px;
	border-radius: 999px;
	border: 1px solid var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
}

.styleGrid {
	display: grid;
	grid-template-columns: repeat(2, 1fr);
	gap: 4px;
}

.styleBtn {
	padding: 5px 6px;
	border-radius: 7px;
	font-size: 0.8em;
	font-weight: 700;
	text-align: center;
	border: 1px solid var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
}

.spotlightColorGrid {
	display: grid;
	grid-template-columns: repeat(5, minmax(0, 1fr));
	gap: 5px;
}

.spotlightColorChip {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 3px;
	padding: 6px 2px;
	border-radius: 8px;
	border: 1px solid var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	min-width: 0;
}

.spotlightDynamicGrid {
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	gap: 5px;
	margin-top: 2px;
}

.spotlightDynamicChip {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 6px;
	padding: 6px 8px;
	border-radius: 8px;
	border: 1px solid var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	min-width: 0;
}

.spotlightColorActive {
	border-color: var(--MI_THEME-accent);
	background: var(--MI_THEME-accentedBg);
	color: var(--MI_THEME-accent);
}

.spotlightSwatch {
	width: 16px;
	height: 16px;
	border-radius: 50%;
	flex-shrink: 0;
	border: 1.5px solid rgba(128, 128, 128, 0.45);
	box-sizing: border-box;
}

.spotlightColorLabel {
	font-size: 0.72em;
	font-weight: 700;
	line-height: 1.2;
	white-space: nowrap;
}

.spotlightDynamicLabel {
	font-size: 0.76em;
	font-weight: 700;
	line-height: 1.2;
	white-space: nowrap;
}

.notes {
	display: flex;
	flex-direction: column;
	gap: 4px;
	font-size: 0.8em;
	opacity: 0.78;
}

.warnText {
	color: var(--MI_THEME-warn);
	opacity: 1;
}

.previewPageLink {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	margin-top: 2px;
	color: var(--MI_THEME-accent);
	font-weight: 600;
}

.pickerSection {
	display: flex;
	flex-direction: column;
	gap: 10px;
	min-width: 0;
}

.categoryTabs {
	display: flex;
	flex-wrap: wrap;
	gap: 6px;
}

.catTab {
	font-size: 0.78em;
	font-weight: 600;
	padding: 4px 9px;
	border-radius: 999px;
	background: var(--MI_THEME-panel);
	border: 1px solid var(--MI_THEME-divider);
}

.catTabActive {
	background: var(--MI_THEME-accentedBg);
	border-color: var(--MI_THEME-accent);
	color: var(--MI_THEME-accent);
}

.effectGrid {
	display: flex;
	flex-direction: column;
	gap: 6px;
	max-height: 390px;
	overflow-y: auto;
	padding-right: 4px;
}

.effectChip {
	display: flex;
	align-items: center;
	gap: 8px;
	padding: 8px 10px;
	border-radius: 10px;
	border: 1px solid var(--MI_THEME-divider);
	background: var(--MI_THEME-panel);
	text-align: left;
	width: 100%;
	box-sizing: border-box;
}

.effectChipActive {
	border-color: var(--MI_THEME-accent);
	background: var(--MI_THEME-accentedBg);
}

.seasonalChip {
	border-color: rgba(245, 158, 11, 0.55);
	background: linear-gradient(135deg, rgba(250, 204, 21, 0.14), rgba(244, 114, 182, 0.08));
}

.seasonalExpiredChip {
	border-color: var(--MI_THEME-warn);
	border-style: dashed;
}

.seasonalTeaserChip {
	opacity: 0.62;
	border-style: dashed;
	cursor: not-allowed;
}

.chipNameRow {
	display: flex;
	align-items: center;
	gap: 6px;
	min-width: 0;
}

.seasonalBadge {
	font-size: 0.68em;
	font-weight: 700;
	padding: 1px 6px;
	border-radius: 999px;
	background: rgba(245, 158, 11, 0.22);
	color: #f59e0b;
	white-space: nowrap;
	flex-shrink: 0;
}

.seasonalExpiredBadge {
	font-size: 0.68em;
	font-weight: 700;
	padding: 1px 6px;
	border-radius: 999px;
	background: rgba(239, 68, 68, 0.18);
	color: var(--MI_THEME-warn);
	white-space: nowrap;
	flex-shrink: 0;
}

.chipIcon {
	width: 24px;
	height: 24px;
	display: grid;
	place-items: center;
	flex-shrink: 0;
	font-size: 1.05em;
}

.chipText {
	display: flex;
	flex-direction: column;
	min-width: 0;
}

.chipName {
	font-size: 0.86em;
	font-weight: 700;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.chipDesc {
	font-size: 0.75em;
	opacity: 0.72;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.footer {
	padding: 12px 16px;
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
}

.footerRight {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
}
</style>
