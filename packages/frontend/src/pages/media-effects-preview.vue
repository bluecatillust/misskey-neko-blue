<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<PageWithHeader>
	<div class="_spacer" style="--MI_SPACER-w: 1120px;">
		<div class="_gaps_m">
			<MkInfo>
				<div>{{ i18n.ts._mediaEffect.previewPageDescription }}</div>
				<div style="margin-top: 4px; opacity: 0.85;">{{ i18n.ts._mediaEffect.federationNote }}</div>
			</MkInfo>

			<MkInfo v-if="prefer.s.disableShowingAnimatedImages" warn>
				{{ i18n.ts._mediaEffect.animatedImagesDisabledNote }}
			</MkInfo>

			<div :class="$style.layout">
				<!-- Controls Sidebar -->
				<div :class="$style.sidebar">
					<div class="_panel" :class="$style.card">
						<div :class="$style.cardTitle">
							<span>{{ i18n.ts._mediaEffect.intensity }}</span>
						</div>
						<div :class="$style.segmented">
							<button
								v-for="level in MEDIA_EFFECT_INTENSITIES"
								:key="level"
								type="button"
								class="_button"
								:class="[$style.segmentedBtn, { [$style.segmentedActive]: intensity === level }]"
								@click="intensity = level"
							>
								{{ MEDIA_EFFECT_INTENSITY_LABELS[level] }}
							</button>
						</div>

						<div :class="$style.toggleRow">
							<button
								type="button"
								class="_button"
								:class="[$style.pillBtn, { [$style.pillBtnActive]: previewAnimate }]"
								@click="previewAnimate = !previewAnimate"
							>
								<i class="ti" :class="previewAnimate ? 'ti-player-play' : 'ti-player-pause'"></i>
								タイムライン再生: {{ previewAnimate ? 'ON' : 'OFF' }}
							</button>
						</div>

						<div v-if="selectedKind === 'pink-spotlight'" :class="$style.flashOptionsBox">
							<div :class="$style.flashOptionsLabel">{{ i18n.ts._mediaEffect.spotlightColor }}</div>
							<div :class="$style.spotlightColorGrid">
								<button
									v-for="clr in MEDIA_EFFECT_SPOTLIGHT_SINGLE_COLORS"
									:key="clr"
									type="button"
									class="_button"
									:class="[$style.spotlightColorChip, { [$style.spotlightColorActive]: spotlightColor === clr }]"
									@click="spotlightColor = clr"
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
									:class="[$style.spotlightDynamicChip, { [$style.spotlightColorActive]: spotlightColor === clr }]"
									@click="spotlightColor = clr"
								>
									<span :class="$style.spotlightSwatch" :style="{ background: MEDIA_EFFECT_SPOTLIGHT_COLOR_SWATCHES[clr] }"></span>
									<span :class="$style.spotlightDynamicLabel">{{ MEDIA_EFFECT_SPOTLIGHT_COLOR_LABELS[clr] }}</span>
								</button>
							</div>
						</div>

						<div v-if="selectedKind === 'flash-text'" :class="$style.flashOptionsBox">
							<div :class="$style.flashOptionsLabel">{{ i18n.ts._mediaEffect.flashTextLabel }}</div>
							<input
								v-model="flashText"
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

							<div :class="$style.flashOptionsLabel">{{ i18n.ts._mediaEffect.flashTextStyle }}</div>
							<div :class="$style.styleGrid">
								<button
									v-for="st in MEDIA_EFFECT_TEXT_STYLES"
									:key="st"
									type="button"
									class="_button"
									:class="[$style.styleBtn, { [$style.segmentedActive]: flashTextStyle === st }]"
									@click="flashTextStyle = st"
								>
									{{ MEDIA_EFFECT_TEXT_STYLE_ICONS[st] }} {{ MEDIA_EFFECT_TEXT_STYLE_LABELS[st] }}
								</button>
							</div>

							<div :class="$style.flashOptionsLabel">{{ i18n.ts._mediaEffect.flashTextSpeed }}</div>
							<div :class="$style.segmented">
								<button
									v-for="spd in MEDIA_EFFECT_TEXT_SPEEDS"
									:key="spd"
									type="button"
									class="_button"
									:class="[$style.segmentedBtn, { [$style.segmentedActive]: flashTextSpeed === spd }]"
									@click="flashTextSpeed = spd"
								>
									{{ MEDIA_EFFECT_TEXT_SPEED_LABELS[spd] }}
								</button>
							</div>

							<div :class="$style.flashOptionsLabel">{{ i18n.ts._mediaEffect.flashTextSize }}</div>
							<div :class="$style.segmented">
								<button
									v-for="sz in MEDIA_EFFECT_TEXT_SIZES"
									:key="sz"
									type="button"
									class="_button"
									:class="[$style.segmentedBtn, { [$style.segmentedActive]: flashTextSize === sz }]"
									@click="flashTextSize = sz"
								>
									{{ MEDIA_EFFECT_TEXT_SIZE_LABELS[sz] }}
								</button>
							</div>
						</div>
					</div>

					<div class="_panel" :class="$style.card">
						<div :class="$style.cardTitle">
							<span>エフェクト一覧（常設18種＋期間限定）</span>
							<button
								type="button"
								class="_button"
								:class="[$style.catTab, { [$style.catTabActive]: selectedKind === null }]"
								@click="selectKind(null)"
							>
								{{ i18n.ts._mediaEffect.none }}
							</button>
						</div>
						<div :class="$style.catTabs">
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

						<div :class="$style.effectList">
							<button
								v-if="showSeasonalSlot && seasonalState.active != null"
								type="button"
								class="_button"
								:class="[$style.effectItem, $style.seasonalItem, { [$style.effectItemActive]: selectedKind === 'seasonal-limited' && selectedSeasonalId === seasonalState.active.id }]"
								@click="selectSeasonal(seasonalState.active.id)"
							>
								<span :class="$style.effectItemLeft">
									<span :class="$style.effectIcon">{{ seasonalState.active.icon }}</span>
									<span :class="$style.effectText">
										<span :class="$style.effectNameRow">
											<span :class="$style.effectName">{{ seasonalState.active.label }}</span>
											<span :class="$style.seasonalBadge">{{ i18n.ts._mediaEffect.seasonalLimitedBadge }} {{ formatSeasonalDateRange(seasonalState.active) }}</span>
										</span>
										<span :class="$style.effectDesc">{{ seasonalState.active.description }}</span>
									</span>
								</span>
								<span :class="[$style.scopeTag, $style.scopeFull]">全体</span>
							</button>
							<button
								v-else-if="showSeasonalSlot"
								type="button"
								class="_button"
								:class="[$style.effectItem, $style.seasonalTeaserItem]"
								disabled
							>
								<span :class="$style.effectItemLeft">
									<span :class="$style.effectIcon">{{ seasonalState.next.icon }}</span>
									<span :class="$style.effectText">
										<span :class="$style.effectName">{{ i18n.ts._mediaEffect.seasonalOffSeasonTitle }}</span>
										<span :class="$style.effectDesc">{{ i18n.ts._mediaEffect.seasonalOffSeasonNextPrefix }} {{ formatSeasonalDateRange(seasonalState.next) }} {{ seasonalState.next.icon }} {{ seasonalState.next.label }}</span>
									</span>
								</span>
							</button>
							<button
								v-for="ef in filteredEffects"
								:key="ef.id"
								type="button"
								class="_button"
								:class="[$style.effectItem, { [$style.effectItemActive]: selectedKind === ef.id }]"
								@click="selectKind(ef.id)"
							>
								<span :class="$style.effectItemLeft">
									<span :class="$style.effectIcon">{{ ef.icon }}</span>
									<span :class="$style.effectText">
										<span :class="$style.effectName">{{ ef.label }}</span>
										<span :class="$style.effectDesc">{{ ef.description }}</span>
									</span>
								</span>
								<span :class="[$style.scopeTag, ef.scope === 'fullscreen' ? $style.scopeFull : $style.scopeFrame]">
									{{ ef.scope === 'fullscreen' ? '全体' : '枠内' }}
								</span>
							</button>
						</div>
					</div>

					<div class="_panel" :class="$style.card">
						<div :class="$style.cardTitle"><span>お手元の画像・動画で試す</span></div>
						<div
							:class="[$style.dropzone, { [$style.dropzoneActive]: dragOver }]"
							role="button"
							tabindex="0"
							@click="openFilePicker"
							@keydown.enter.space.prevent="openFilePicker"
							@dragover.prevent="dragOver = true"
							@dragleave="dragOver = false"
							@drop.prevent="onDropFile"
						>
							<div :class="$style.dropIcon"><i class="ti ti-upload"></i></div>
							<div :class="$style.dropTitle">画像・動画をドロップまたは選択</div>
							<div :class="$style.dropHint">ブラウザ内のみで処理（アップロードされません）</div>
							<input ref="fileInputEl" type="file" accept="image/*,video/*" hidden @change="onFileSelected"/>
						</div>

						<div :class="$style.sampleLabel">サンプル背景切替:</div>
						<div :class="$style.sampleGrid">
							<button
								v-for="sample in samples"
								:key="sample.id"
								type="button"
								class="_button"
								:class="[$style.sampleThumb, { [$style.sampleThumbActive]: customImageUrl == null && selectedSampleId === sample.id }]"
								:title="sample.label"
								@click="selectSample(sample.id)"
							>
								<img :src="sample.src" :alt="sample.label"/>
							</button>
						</div>
					</div>
				</div>

				<!-- Preview Timeline -->
				<div :class="$style.feed">
					<!-- 1. Main Single Image -->
					<div class="_panel" :class="$style.noteCard">
						<div :class="$style.noteHeader">
							<div>
								<div :class="$style.noteTitle">1枚投稿プレビュー（クリックで拡大表示・開幕バースト）</div>
								<div :class="$style.noteSub">{{ currentStatusLabel }}</div>
							</div>
							<button type="button" class="_button" :class="$style.catTab" @click="toggleQuickBg">
								{{ selectedSampleId === 'light-art' ? '背景: 白背景 → 夜空' : '背景: 夜空 → 白背景' }}
							</button>
						</div>
						<div :class="[$style.mediaSlot, $style.singleSlot]" @click="openLightboxFor('main')">
							<img :src="mainImageUrl" alt="" :class="$style.mediaContent"/>
							<MkMediaEffectOverlay
								v-if="currentEffect != null"
								:class="$style.overlay"
								:effect="currentEffect"
								mode="timeline"
								:active="previewAnimate"
							/>
							<div v-if="currentEffect != null" :class="$style.indicators">
								<div v-tooltip="formatMediaEffectTooltip(currentEffect)" :class="$style.indicator" :title="formatMediaEffectTooltip(currentEffect)">
									<i class="ti ti-sparkles"></i>
								</div>
							</div>
						</div>
					</div>

					<!-- 2. Dark vs White Contrast Comparison -->
					<div class="_panel" :class="$style.noteCard">
						<div :class="$style.noteHeader">
							<div>
								<div :class="$style.noteTitle">明暗同時比較（夜空 vs 白背景イラスト）</div>
								<div :class="$style.noteSub">2層描画により、暗い背景でも白い背景でも映えるか比較できます</div>
							</div>
						</div>
						<div :class="$style.grid2">
							<div :class="$style.mediaSlot" @click="openLightboxFor('cmpDark')">
								<img :src="sampleUrl('night')" alt="" :class="$style.mediaContent"/>
								<MkMediaEffectOverlay
									v-if="currentEffect != null"
									:class="$style.overlay"
									:effect="currentEffect"
									mode="timeline"
									:active="previewAnimate"
								/>
								<div v-if="currentEffect != null" :class="$style.indicators">
									<div v-tooltip="formatMediaEffectTooltip(currentEffect)" :class="$style.indicator"><i class="ti ti-sparkles"></i></div>
								</div>
							</div>
							<div :class="$style.mediaSlot" @click="openLightboxFor('cmpLight')">
								<img :src="sampleUrl('light-art')" alt="" :class="$style.mediaContent"/>
								<MkMediaEffectOverlay
									v-if="currentEffect != null"
									:class="$style.overlay"
									:effect="currentEffect"
									mode="timeline"
									:active="previewAnimate"
								/>
								<div v-if="currentEffect != null" :class="$style.indicators">
									<div v-tooltip="formatMediaEffectTooltip(currentEffect)" :class="$style.indicator"><i class="ti ti-sparkles"></i></div>
								</div>
							</div>
						</div>
					</div>

					<!-- 3. 4-Image Grid Simultaneous Test -->
					<div class="_panel" :class="$style.noteCard">
						<div :class="$style.noteHeader">
							<div>
								<div :class="$style.noteTitle">4枚グリッド同時再生テスト</div>
								<div :class="$style.noteSub">画像ごとに別エフェクトを設定したときの同時表示と負荷確認</div>
							</div>
							<button type="button" class="_button" :class="$style.catTab" @click="syncGridToCurrent">
								4枚すべて選択中に統一
							</button>
						</div>
						<div :class="$style.grid4">
							<div
								v-for="(item, idx) in gridItems"
								:key="item.id"
								:class="$style.mediaSlot"
								@click="openLightboxForGrid(idx)"
							>
								<img :src="item.src" alt="" :class="$style.mediaContent"/>
								<MkMediaEffectOverlay
									v-if="item.effect != null"
									:class="$style.overlay"
									:effect="item.effect"
									mode="timeline"
									:active="previewAnimate"
								/>
								<div v-if="item.effect != null" :class="$style.indicators">
									<div v-tooltip="formatMediaEffectTooltip(item.effect)" :class="$style.indicator"><i class="ti ti-sparkles"></i></div>
								</div>
							</div>
						</div>
					</div>

					<!-- 4. Video Preview -->
					<div class="_panel" :class="$style.noteCard">
						<div :class="$style.noteHeader">
							<div>
								<div :class="$style.noteTitle">動画サムネイル＆拡大再生プレビュー</div>
								<div :class="$style.noteSub">{{ customVideoName ? `ローカル動画: ${customVideoName}` : 'お手元の MP4 / WebM をドロップすると動画再生で試せます' }}</div>
							</div>
						</div>
						<div :class="[$style.mediaSlot, $style.singleSlot]" @click="openLightboxFor('video')">
							<video
								v-if="customVideoUrl != null"
								:src="customVideoUrl"
								:class="$style.mediaContent"
								preload="metadata"
								muted
								playsinline
							></video>
							<img v-else :src="sampleUrl('night')" alt="" :class="$style.mediaContent"/>
							<MkMediaEffectOverlay
								v-if="currentEffect != null"
								:class="$style.overlay"
								:effect="currentEffect"
								mode="timeline"
								:active="previewAnimate"
							/>
							<div :class="$style.playIconWrapper">
								<div :class="$style.playIcon"><i class="ti ti-player-play"></i></div>
							</div>
							<div v-if="currentEffect != null" :class="$style.indicators">
								<div v-tooltip="formatMediaEffectTooltip(currentEffect)" :class="$style.indicator"><i class="ti ti-sparkles"></i></div>
							</div>
						</div>
					</div>

					<!-- 5. Sensitive (NSFW) Reveal Check -->
					<div class="_panel" :class="$style.noteCard">
						<div :class="$style.noteHeader">
							<div>
								<div :class="$style.noteTitle">センシティブ連動テスト</div>
								<div :class="$style.noteSub">非表示中は停止し、クリックで解除したタイミングからエフェクト開始</div>
							</div>
							<button v-if="nsfwRevealed" type="button" class="_button" :class="$style.catTab" @click="nsfwRevealed = false">
								再度隠す
							</button>
						</div>
						<div :class="[$style.mediaSlot, $style.singleSlot, $style.sensitiveBorder]" @click="onNsfwClick">
							<img :src="sampleUrl('sunset')" alt="" :class="$style.mediaContent"/>
							<MkMediaEffectOverlay
								v-if="nsfwRevealed && currentEffect != null"
								:class="$style.overlay"
								:effect="currentEffect"
								mode="timeline"
								:active="previewAnimate"
							/>
							<div v-if="!nsfwRevealed" :class="$style.nsfwCover">
								<i class="ti ti-eye-exclamation" style="font-size: 1.5em;"></i>
								<strong>{{ i18n.ts.sensitive }}</strong>
								<span>{{ i18n.ts.clickToShow }}</span>
							</div>
							<div v-else-if="currentEffect != null" :class="$style.indicators">
								<div v-tooltip="formatMediaEffectTooltip(currentEffect)" :class="$style.indicator"><i class="ti ti-sparkles"></i></div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</PageWithHeader>
</template>

<script lang="ts" setup>
import { computed, onBeforeUnmount, ref, useTemplateRef } from 'vue';
import type { Content } from '@/components/MkLightbox.item.vue';
import MkInfo from '@/components/MkInfo.vue';
import MkMediaEffectOverlay from '@/components/MkMediaEffectOverlay.vue';
import * as os from '@/os.js';
import { i18n } from '@/i18n.js';
import { prefer } from '@/preferences.js';
import { definePage } from '@/page.js';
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
	formatMediaEffectTooltip,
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

definePage(() => ({
	title: i18n.ts._mediaEffect.previewPageTitle,
	icon: 'ti ti-sparkles',
}));

type SampleTheme = 'night' | 'sky' | 'sunset' | 'light-art';

function drawSampleCat(
	ctx: CanvasRenderingContext2D,
	cx: number,
	cy: number,
	scale: number,
	bodyColor: string,
	eyeColor: string,
): void {
	ctx.save();
	ctx.translate(cx, cy);
	ctx.scale(scale, scale);
	ctx.fillStyle = bodyColor;
	ctx.beginPath();
	ctx.ellipse(0, 20, 56, 72, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.beginPath();
	ctx.arc(0, -68, 48, 0, Math.PI * 2);
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(-42, -88); ctx.lineTo(-28, -138); ctx.lineTo(-6, -104); ctx.closePath();
	ctx.moveTo(42, -88); ctx.lineTo(28, -138); ctx.lineTo(6, -104); ctx.closePath();
	ctx.fill();
	ctx.strokeStyle = bodyColor;
	ctx.lineWidth = 14;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(42, 65);
	ctx.bezierCurveTo(105, 55, 118, -5, 86, -24);
	ctx.stroke();
	ctx.fillStyle = eyeColor;
	ctx.beginPath();
	ctx.ellipse(-18, -70, 7, 9, 0, 0, Math.PI * 2);
	ctx.ellipse(18, -70, 7, 9, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function createSampleArtwork(theme: SampleTheme): string {
	if (typeof window === 'undefined' || window.document == null) return '';
	const canvas = window.document.createElement('canvas');
	canvas.width = 960;
	canvas.height = 600;
	const ctx = canvas.getContext('2d');
	if (ctx == null) return '';

	if (theme === 'night') {
		const g = ctx.createLinearGradient(0, 0, 0, 600);
		g.addColorStop(0, '#09122b');
		g.addColorStop(0.55, '#192a5e');
		g.addColorStop(1, '#2d1b4e');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, 960, 600);
		const moon = ctx.createRadialGradient(730, 145, 16, 730, 145, 180);
		moon.addColorStop(0, 'rgba(255, 250, 220, 0.95)');
		moon.addColorStop(0.22, 'rgba(210, 232, 255, 0.45)');
		moon.addColorStop(1, 'rgba(100, 160, 255, 0)');
		ctx.fillStyle = moon;
		ctx.fillRect(500, 0, 460, 360);
		ctx.fillStyle = '#0d1020';
		ctx.beginPath();
		ctx.moveTo(0, 470);
		ctx.quadraticCurveTo(320, 405, 620, 455);
		ctx.quadraticCurveTo(800, 485, 960, 440);
		ctx.lineTo(960, 600);
		ctx.lineTo(0, 600);
		ctx.fill();
		drawSampleCat(ctx, 480, 435, 1.15, '#131930', '#58c4ff');
	} else if (theme === 'sky') {
		const g = ctx.createLinearGradient(0, 0, 0, 600);
		g.addColorStop(0, '#38bdf8');
		g.addColorStop(0.58, '#bae6fd');
		g.addColorStop(1, '#fef3c7');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, 960, 600);
		ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
		for (const [x, y, r] of [[180, 180, 65], [240, 165, 80], [310, 185, 58], [670, 220, 74], [740, 200, 92], [820, 225, 64]]) {
			ctx.beginPath();
			ctx.arc(x, y, r, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.fillStyle = '#4ade80';
		ctx.beginPath();
		ctx.moveTo(0, 470);
		ctx.quadraticCurveTo(300, 385, 650, 470);
		ctx.quadraticCurveTo(830, 510, 960, 450);
		ctx.lineTo(960, 600);
		ctx.lineTo(0, 600);
		ctx.fill();
		drawSampleCat(ctx, 480, 445, 1.1, '#1e3a5f', '#ffffff');
	} else if (theme === 'sunset') {
		const g = ctx.createLinearGradient(0, 0, 0, 600);
		g.addColorStop(0, '#3b1d5e');
		g.addColorStop(0.45, '#e11d48');
		g.addColorStop(0.78, '#fb923c');
		g.addColorStop(1, '#fde047');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, 960, 600);
		const sun = ctx.createRadialGradient(480, 410, 25, 480, 410, 220);
		sun.addColorStop(0, '#fffbeb');
		sun.addColorStop(0.35, 'rgba(254, 215, 170, 0.75)');
		sun.addColorStop(1, 'rgba(251, 146, 60, 0)');
		ctx.fillStyle = sun;
		ctx.fillRect(200, 160, 560, 420);
		ctx.fillStyle = '#2e1042';
		ctx.fillRect(0, 455, 960, 145);
		ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
		for (let i = 0; i < 12; i++) {
			const w = 190 - i * 11;
			ctx.fillRect(480 - w / 2 + Math.sin(i * 2) * 14, 466 + i * 10, w, 4);
		}
	} else {
		ctx.fillStyle = '#ffffff';
		ctx.fillRect(0, 0, 960, 600);
		const g = ctx.createRadialGradient(480, 300, 40, 480, 300, 460);
		g.addColorStop(0, '#ffffff');
		g.addColorStop(1, '#f4f7fc');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, 960, 600);
		ctx.fillStyle = 'rgba(56, 163, 241, 0.08)';
		ctx.beginPath();
		ctx.arc(480, 300, 210, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.arc(480, 300, 226, 0, Math.PI * 2);
		ctx.stroke();
		drawSampleCat(ctx, 480, 355, 1.3, '#334155', '#38bdf8');
	}

	return canvas.toDataURL('image/png');
}

const samples: { id: SampleTheme; label: string; src: string }[] = [
	{ id: 'night', label: '夜空', src: createSampleArtwork('night') },
	{ id: 'sky', label: '青空', src: createSampleArtwork('sky') },
	{ id: 'sunset', label: '夕景', src: createSampleArtwork('sunset') },
	{ id: 'light-art', label: '白背景', src: createSampleArtwork('light-art') },
];

function sampleUrl(id: SampleTheme): string {
	return samples.find((s) => s.id === id)?.src ?? '';
}

const fileInputEl = useTemplateRef('fileInputEl');
const seasonalState = resolveSeasonalLimitedMediaEffectState();
const selectedKind = ref<MediaEffectKind | null>('sparkle');
const selectedSeasonalId = ref<MediaEffectSeasonalId | null>(seasonalState.active?.id ?? null);
const intensity = ref<MediaEffectIntensity>('normal');
const spotlightColor = ref<MediaEffectSpotlightColor>('pink');
const flashText = ref<string>('かわいい 尊い すき');
const flashTextStyle = ref<MediaEffectTextStyle>('pop');
const flashTextSpeed = ref<MediaEffectTextSpeed>('normal');
const flashTextSize = ref<MediaEffectTextSize>('normal');
const activeCategory = ref<'all' | MediaEffectCategory>('all');
const previewAnimate = ref(!prefer.s.disableShowingAnimatedImages);
const selectedSampleId = ref<SampleTheme>('night');
const customImageUrl = ref<string | null>(null);
const customVideoUrl = ref<string | null>(null);
const customVideoName = ref<string | null>(null);
const dragOver = ref(false);
const nsfwRevealed = ref(false);

const showSeasonalSlot = computed(() => activeCategory.value === 'all' || activeCategory.value === 'neko');

const gridKinds = ref<(MediaEffectKind | null)[]>([
	'white-splash',
	'pink-spotlight',
	'flash-text',
	'neko-blue',
]);

function buildEffectConfig(kind: MediaEffectKind | null): MediaEffectConfig | null {
	if (kind == null) return null;
	if (kind === 'seasonal-limited') {
		if (selectedSeasonalId.value == null) return null;
		return normalizeMediaEffect({
			kind,
			intensity: intensity.value,
			seasonalId: selectedSeasonalId.value,
		});
	}
	if (kind === 'pink-spotlight') {
		return normalizeMediaEffect({
			kind,
			intensity: intensity.value,
			spotlightColor: spotlightColor.value,
		});
	}
	if (kind === 'flash-text') {
		return normalizeMediaEffect({
			kind,
			intensity: intensity.value,
			text: flashText.value,
			textStyle: flashTextStyle.value,
			textSpeed: flashTextSpeed.value,
			textSize: flashTextSize.value,
		});
	}
	return {
		kind,
		intensity: intensity.value,
	};
}

const currentEffect = computed<MediaEffectConfig | null>(() => buildEffectConfig(selectedKind.value));

function applyFlashPreset(text: string, style: MediaEffectTextStyle) {
	flashText.value = text;
	flashTextStyle.value = style;
}

const filteredEffects = computed(() => (
	activeCategory.value === 'all'
		? MEDIA_EFFECT_PERMANENT_LIST
		: MEDIA_EFFECT_PERMANENT_LIST.filter((item) => item.category === activeCategory.value)
));

const mainImageUrl = computed(() => customImageUrl.value ?? sampleUrl(selectedSampleId.value));

const currentStatusLabel = computed(() => {
	if (currentEffect.value == null) return `${i18n.ts._mediaEffect.title}: ${i18n.ts._mediaEffect.none}`;
	const meta = getMediaEffectMeta(currentEffect.value.kind);
	const icon = currentEffect.value.kind === 'seasonal-limited' && currentEffect.value.seasonalId != null
		? getMediaEffectSeasonalMeta(currentEffect.value.seasonalId).icon
		: meta.icon;
	const scopeText = meta.scope === 'fullscreen'
		? i18n.ts._mediaEffect.scopeFullscreen
		: i18n.ts._mediaEffect.scopeFrame;
	return `${icon} ${formatMediaEffectSummary(currentEffect.value)} / ${scopeText}`;
});

const gridItems = computed(() => {
	const srcs = [sampleUrl('night'), sampleUrl('light-art'), sampleUrl('sky'), sampleUrl('sunset')];
	return gridKinds.value.map((kind, i) => ({
		id: `grid-${i}`,
		src: srcs[i],
		effect: buildEffectConfig(kind),
	}));
});

function selectKind(kind: MediaEffectKind | null) {
	selectedKind.value = kind;
}

function selectSeasonal(seasonalId: MediaEffectSeasonalId) {
	selectedSeasonalId.value = seasonalId;
	selectedKind.value = 'seasonal-limited';
}

function selectSample(id: SampleTheme) {
	if (customImageUrl.value != null) {
		URL.revokeObjectURL(customImageUrl.value);
		customImageUrl.value = null;
	}
	selectedSampleId.value = id;
}

function toggleQuickBg() {
	selectSample(selectedSampleId.value === 'light-art' ? 'night' : 'light-art');
}

function syncGridToCurrent() {
	gridKinds.value = [selectedKind.value, selectedKind.value, selectedKind.value, selectedKind.value];
}

function openFilePicker() {
	fileInputEl.value?.click();
}

function applyDroppedFile(file: File | null | undefined) {
	if (file == null) return;
	const url = URL.createObjectURL(file);
	if (file.type.startsWith('video/')) {
		if (customVideoUrl.value != null) URL.revokeObjectURL(customVideoUrl.value);
		customVideoUrl.value = url;
		customVideoName.value = file.name;
		void openLightboxFor('video');
	} else if (file.type.startsWith('image/')) {
		if (customImageUrl.value != null) URL.revokeObjectURL(customImageUrl.value);
		customImageUrl.value = url;
	} else {
		URL.revokeObjectURL(url);
	}
}

function onFileSelected(ev: Event) {
	const input = ev.target as HTMLInputElement;
	applyDroppedFile(input.files?.[0]);
	input.value = '';
}

function onDropFile(ev: DragEvent) {
	dragOver.value = false;
	applyDroppedFile(ev.dataTransfer?.files?.[0]);
}

function onNsfwClick() {
	if (!nsfwRevealed.value) {
		nsfwRevealed.value = true;
		return;
	}
	void openLightboxFor('nsfw');
}

async function openLightboxContents(contents: Content[], defaultIndex = 0) {
	const { dispose } = await os.popupAsyncWithDialog(import('@/components/MkLightbox.vue').then(x => x.default), {
		defaultIndex,
		contents,
		initiallyRevealedContentIds: contents.map((c) => c.id),
	}, {
		closed: () => dispose(),
	});
}

async function openLightboxFor(target: 'main' | 'cmpDark' | 'cmpLight' | 'video' | 'nsfw') {
	if (target === 'video') {
		const isRealVideo = customVideoUrl.value != null;
		await openLightboxContents([{
			id: 'preview-video',
			type: isRealVideo ? 'video' : 'image',
			url: customVideoUrl.value ?? sampleUrl('night'),
			thumbnailUrl: isRealVideo ? null : sampleUrl('night'),
			width: 960,
			height: 600,
			filename: customVideoName.value ?? 'sample-video-preview.png',
			mediaEffect: currentEffect.value,
		}]);
		return;
	}

	const url = target === 'main'
		? mainImageUrl.value
		: target === 'cmpDark'
			? sampleUrl('night')
			: target === 'cmpLight'
				? sampleUrl('light-art')
				: sampleUrl('sunset');

	await openLightboxContents([{
		id: `preview-${target}`,
		type: 'image',
		url,
		thumbnailUrl: url,
		width: 960,
		height: 600,
		filename: `${target}-preview.png`,
		mediaEffect: currentEffect.value,
	}]);
}

async function openLightboxForGrid(index: number) {
	const contents: Content[] = gridItems.value.map((item, i) => ({
		id: item.id,
		type: 'image',
		url: item.src,
		thumbnailUrl: item.src,
		width: 960,
		height: 600,
		filename: `grid-${i + 1}.png`,
		mediaEffect: item.effect,
	}));
	await openLightboxContents(contents, index);
}

onBeforeUnmount(() => {
	if (customImageUrl.value != null) {
		URL.revokeObjectURL(customImageUrl.value);
	}
	if (customVideoUrl.value != null) {
		URL.revokeObjectURL(customVideoUrl.value);
	}
});
</script>

<style lang="scss" module>
.layout {
	display: grid;
	grid-template-columns: 320px minmax(0, 1fr);
	gap: 16px;
	align-items: start;
}

@media (max-width: 860px) {
	.layout {
		grid-template-columns: minmax(0, 1fr);
	}
}

.sidebar {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.card {
	padding: 14px;
	border-radius: var(--MI-radius);
}

.cardTitle {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	font-size: 0.9em;
	font-weight: 700;
	margin-bottom: 10px;
}

.segmented {
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 4px;
	padding: 4px;
	border-radius: 10px;
	background: var(--MI_THEME-bg);
}

.segmentedBtn {
	padding: 6px 4px;
	border-radius: 7px;
	font-size: 0.85em;
	font-weight: 600;
	text-align: center;
}

.segmentedActive {
	background: var(--MI_THEME-accent);
	color: var(--MI_THEME-fgOnAccent);
}

.toggleRow {
	margin-top: 10px;
}

.pillBtn {
	width: 100%;
	padding: 7px 10px;
	border-radius: 999px;
	font-size: 0.82em;
	font-weight: 700;
	border: 1px solid var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	display: inline-flex;
	align-items: center;
	justify-content: center;
	gap: 6px;
}

.pillBtnActive {
	border-color: var(--MI_THEME-accent);
	background: var(--MI_THEME-accentedBg);
	color: var(--MI_THEME-accent);
}

.catTabs {
	display: flex;
	flex-wrap: wrap;
	gap: 5px;
	margin-bottom: 10px;
}

.catTab {
	font-size: 0.78em;
	font-weight: 600;
	padding: 4px 9px;
	border-radius: 999px;
	border: 1px solid var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
}

.catTabActive {
	border-color: var(--MI_THEME-accent);
	background: var(--MI_THEME-accentedBg);
	color: var(--MI_THEME-accent);
}

.effectList {
	display: flex;
	flex-direction: column;
	gap: 6px;
	max-height: 420px;
	overflow-y: auto;
	padding-right: 4px;
}

.effectItem {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	width: 100%;
	text-align: left;
	padding: 8px 10px;
	border-radius: 10px;
	border: 1px solid var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	box-sizing: border-box;
}

.effectItemActive {
	border-color: var(--MI_THEME-accent);
	background: var(--MI_THEME-accentedBg);
}

.seasonalItem {
	border-color: rgba(245, 158, 11, 0.55);
	background: linear-gradient(135deg, rgba(250, 204, 21, 0.14), rgba(244, 114, 182, 0.08));
}

.seasonalTeaserItem {
	opacity: 0.62;
	border-style: dashed;
	cursor: not-allowed;
}

.effectNameRow {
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

.effectItemLeft {
	display: flex;
	align-items: center;
	gap: 8px;
	min-width: 0;
}

.effectIcon {
	width: 24px;
	height: 24px;
	display: grid;
	place-items: center;
	flex-shrink: 0;
}

.effectText {
	display: flex;
	flex-direction: column;
	min-width: 0;
}

.effectName {
	font-size: 0.85em;
	font-weight: 700;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.effectDesc {
	font-size: 0.74em;
	opacity: 0.72;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.scopeTag {
	font-size: 0.72em;
	font-weight: 700;
	padding: 2px 6px;
	border-radius: 6px;
	flex-shrink: 0;
}

.scopeFull {
	background: var(--MI_THEME-accentedBg);
	color: var(--MI_THEME-accent);
}

.scopeFrame {
	background: rgba(168, 85, 247, 0.18);
	color: #c084fc;
}

.dropzone {
	border: 2px dashed var(--MI_THEME-divider);
	border-radius: 10px;
	padding: 14px 10px;
	text-align: center;
	cursor: pointer;
	background: var(--MI_THEME-bg);
}

.dropzoneActive {
	border-color: var(--MI_THEME-accent);
	background: var(--MI_THEME-accentedBg);
}

.dropIcon {
	font-size: 1.4em;
	margin-bottom: 4px;
}

.dropTitle {
	font-size: 0.85em;
	font-weight: 700;
}

.dropHint {
	font-size: 0.76em;
	opacity: 0.72;
	margin-top: 2px;
}

.sampleLabel {
	font-size: 0.78em;
	opacity: 0.75;
	margin-top: 10px;
	margin-bottom: 6px;
}

.sampleGrid {
	display: grid;
	grid-template-columns: repeat(4, 1fr);
	gap: 6px;
}

.sampleThumb {
	padding: 0;
	border-radius: 8px;
	overflow: hidden;
	aspect-ratio: 4 / 3;
	border: 2px solid transparent;

	> img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
}

.sampleThumbActive {
	border-color: var(--MI_THEME-accent);
}

.feed {
	display: flex;
	flex-direction: column;
	gap: 14px;
	min-width: 0;
}

.noteCard {
	padding: 14px;
	border-radius: var(--MI-radius);
}

.noteHeader {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	margin-bottom: 10px;
}

.noteTitle {
	font-size: 0.92em;
	font-weight: 700;
}

.noteSub {
	font-size: 0.78em;
	opacity: 0.75;
}

.mediaSlot {
	position: relative;
	border-radius: 8px;
	overflow: hidden;
	background: #0d1017;
	cursor: zoom-in;
}

.singleSlot {
	aspect-ratio: 16 / 10;
	max-height: 380px;
	width: 100%;
}

.grid2 {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 8px;
	aspect-ratio: 16 / 9;
}

.grid4 {
	display: grid;
	grid-template-columns: 1fr 1fr;
	grid-template-rows: 1fr 1fr;
	gap: 8px;
	aspect-ratio: 16 / 9;
}

.mediaContent {
	display: block;
	width: 100%;
	height: 100%;
	object-fit: cover;
}

.overlay {
	z-index: 1;
}

.indicators {
	display: inline-flex;
	position: absolute;
	top: 10px;
	left: 10px;
	opacity: 0.5;
	gap: 6px;
	z-index: 2;
}

.indicator {
	background-color: black;
	border-radius: 6px;
	color: hsl(from var(--MI_THEME-accent) h s calc(l + 10));
	display: inline-block;
	font-weight: bold;
	font-size: 0.8em;
	padding: 2px 5px;
}

.playIconWrapper {
	position: absolute;
	inset: 0;
	display: grid;
	place-items: center;
	pointer-events: none;
	z-index: 2;
}

.playIcon {
	display: grid;
	place-items: center;
	width: 50px;
	height: 50px;
	border-radius: 100%;
	font-size: 120%;
	background: var(--MI_THEME-accent);
	color: var(--MI_THEME-fgOnAccent);
}

.sensitiveBorder::after {
	content: "";
	position: absolute;
	inset: 0;
	pointer-events: none;
	border-radius: inherit;
	box-shadow: inset 0 0 0 4px var(--MI_THEME-warn);
	z-index: 4;
}

.nsfwCover {
	position: absolute;
	inset: 0;
	z-index: 3;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 4px;
	background: rgba(0, 0, 0, 0.72);
	backdrop-filter: blur(18px);
	color: #fff;
	font-size: 0.85em;
}

.flashOptionsBox {
	margin-top: 10px;
	padding: 10px;
	border-radius: 10px;
	background: var(--MI_THEME-bg);
	border: 1px solid var(--MI_THEME-divider);
	display: flex;
	flex-direction: column;
	gap: 6px;
}

.flashOptionsLabel {
	font-size: 0.78em;
	font-weight: 700;
	opacity: 0.78;
}

.textInput {
	width: 100%;
	box-sizing: border-box;
	padding: 7px 10px;
	border-radius: 8px;
	border: 1px solid var(--MI_THEME-divider);
	background: var(--MI_THEME-panel);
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
	font-size: 0.72em;
	font-weight: 600;
	padding: 3px 7px;
	border-radius: 999px;
	border: 1px solid var(--MI_THEME-divider);
	background: var(--MI_THEME-panel);
}

.styleGrid {
	display: grid;
	grid-template-columns: repeat(2, 1fr);
	gap: 4px;
}

.styleBtn {
	padding: 5px 6px;
	border-radius: 7px;
	font-size: 0.78em;
	font-weight: 700;
	text-align: center;
	border: 1px solid var(--MI_THEME-divider);
	background: var(--MI_THEME-panel);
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
	background: var(--MI_THEME-panel);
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
	background: var(--MI_THEME-panel);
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
</style>
