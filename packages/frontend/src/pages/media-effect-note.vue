<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<PageWithHeader>
	<div class="_spacer" style="--MI_SPACER-w: 960px;">
		<MkLoading v-if="loading"/>

		<div v-else-if="signinRequired" class="_panel" :class="$style.statusCard">
			<i class="ti ti-lock" :class="$style.statusIcon" aria-hidden="true"></i>
			<div :class="$style.statusText">{{ signinRequiredMessage }}</div>
			<div :class="$style.statusActions">
				<MkButton primary @click="onSigninClick">
					<i class="ti ti-login"></i> {{ i18n.ts.login }}
				</MkButton>
				<MkButton type="routerLink" to="/">
					{{ i18n.ts.home }}
				</MkButton>
			</div>
		</div>

		<div v-else-if="loadError || appearNote == null || currentFile == null" class="_panel" :class="$style.statusCard">
			<i class="ti ti-alert-circle" :class="$style.statusIcon" aria-hidden="true"></i>
			<div :class="$style.statusText">{{ i18n.ts._mediaEffect.viewerNotFound }}</div>
			<div :class="$style.statusActions">
				<MkButton primary @click="fetchNote()">
					<i class="ti ti-refresh"></i> {{ i18n.ts.retry }}
				</MkButton>
				<MkButton type="routerLink" to="/">
					{{ i18n.ts.home }}
				</MkButton>
			</div>
		</div>

		<div v-else class="_gaps_m">
			<MkInfo v-if="prefer.s.disableShowingAnimatedImages && currentEffect != null" warn>
				{{ i18n.ts._mediaEffect.animatedImagesDisabledNote }}
			</MkInfo>

			<div
				:class="[$style.theaterStage, stageTheme === 'light' ? $style.stageLight : $style.stageDark, { [$style.swipeableStage]: mediaFiles.length > 1 }]"
				@touchstart="onStageTouchStart"
				@touchmove="onStageTouchMove"
				@touchend="onStageTouchEnd"
				@touchcancel="onStageTouchCancel"
			>
				<div :class="$style.stageToolbar" data-swipe-ignore="true">
					<span v-if="mediaFiles.length > 1" :class="$style.counterPill">
						{{ activeIndex + 1 }} / {{ mediaFiles.length }}
					</span>
					<button
						v-if="prefer.s.disableShowingAnimatedImages && currentEffect != null && !isCurrentFileHidden && isCwOpen"
						type="button"
						class="_button"
						:class="[$style.toolbarBtn, { [$style.toolbarBtnActive]: manualEffectOverride }]"
						:title="manualEffectOverride ? i18n.ts._mediaEffect.effectOn : i18n.ts._mediaEffect.effectOff"
						@click="toggleManualEffect"
					>
						<i class="ti ti-sparkles"></i>
					</button>
					<button
						type="button"
						class="_button"
						:class="$style.toolbarBtn"
						@click="toggleStageTheme"
					>
						<i class="ti" :class="stageTheme === 'dark' ? 'ti-sun' : 'ti-moon'"></i>
						<span>{{ stageTheme === 'dark' ? i18n.ts._mediaEffect.stageThemeLight : i18n.ts._mediaEffect.stageThemeDark }}</span>
					</button>
				</div>

				<div
					v-if="!isCwOpen"
					:class="[$style.gateCover, { [$style.swipeDragging]: isSwipeDragging }]"
					:style="swipeTrackStyle"
				>
					<i class="ti ti-eye-off" :class="$style.gateIcon" aria-hidden="true"></i>
					<div v-if="appearNote.cw" :class="$style.gateCwText">
						<Mfm
							:text="appearNote.cw"
							:author="appearNote.user"
							:nyaize="'respect'"
							:emojiUrls="appearNote.emojis"
						/>
					</div>
					<div data-swipe-ignore="true">
						<MkCwButton
							v-model="cwRevealed"
							:text="appearNote.text"
							:renote="appearNote.renote"
							:files="appearNote.files"
							:poll="appearNote.poll"
						/>
					</div>
				</div>

				<div
					v-else-if="isCurrentFileHidden"
					:class="[$style.gateCover, { [$style.swipeDragging]: isSwipeDragging }]"
					:style="swipeTrackStyle"
				>
					<button
						type="button"
						class="_button"
						:class="$style.sensitiveBtn"
						@click="onRevealCurrentFile"
					>
						<i class="ti ti-eye-exclamation" :class="$style.gateIcon" aria-hidden="true"></i>
						<strong v-if="currentFile.isSensitive">{{ i18n.ts.sensitive }}</strong>
						<span>{{ i18n.ts.clickToShow }}</span>
					</button>
				</div>

				<div
					v-else
					:class="[$style.stageViewport, { [$style.swipeDragging]: isSwipeDragging }]"
					:style="swipeTrackStyle"
				>
					<div :class="$style.mediaFrame">
						<img
							v-if="currentFile.type.startsWith('image/')"
							:key="currentFile.id"
							:src="currentImageSrc"
							:alt="currentFile.comment ?? ''"
							:class="$style.stageMedia"
							@load="onMediaResized"
							@click="onStageImageClick"
						/>
						<video
							v-else-if="currentFile.type.startsWith('video/')"
							:key="currentFile.id"
							:src="currentFile.url"
							:class="$style.stageMedia"
							controls
							playsinline
							loop
							preload="metadata"
							@loadedmetadata="onMediaResized"
						></video>
						<MkMediaEffectOverlay
							v-if="currentEffect != null && currentEffectScope === 'frame'"
							ref="frameOverlayEl"
							:class="$style.frameOverlay"
							:effect="currentEffect"
							mode="lightbox"
							:active="shouldRunEffect"
							:burstTrigger="burstTrigger"
						/>
					</div>
				</div>

				<MkMediaEffectOverlay
					v-if="isCwOpen && !isCurrentFileHidden && currentEffect != null && currentEffectScope === 'fullscreen'"
					ref="fullscreenOverlayEl"
					:class="$style.fullscreenOverlay"
					:effect="currentEffect"
					mode="lightbox"
					:active="shouldRunEffect"
					:burstTrigger="burstTrigger"
				/>

				<template v-if="mediaFiles.length > 1">
					<button
						type="button"
						class="_button"
						:class="[$style.navBtn, $style.navPrev]"
						:aria-label="i18n.ts._mediaEffect.previousMedia"
						data-swipe-ignore="true"
						@click="stepSlide(-1)"
					>
						<i class="ti ti-chevron-left"></i>
					</button>
					<button
						type="button"
						class="_button"
						:class="[$style.navBtn, $style.navNext]"
						:aria-label="i18n.ts._mediaEffect.nextMedia"
						data-swipe-ignore="true"
						@click="stepSlide(1)"
					>
						<i class="ti ti-chevron-right"></i>
					</button>
				</template>
			</div>

			<div v-if="mediaFiles.length > 1" :class="$style.thumbStrip">
				<button
					v-for="(file, idx) in mediaFiles"
					:key="file.id"
					type="button"
					class="_button"
					:class="[$style.thumbBtn, { [$style.thumbActive]: idx === activeIndex }]"
					@click="selectSlide(idx)"
				>
					<div v-if="!isCwOpen || isFileHidden(file)" :class="$style.thumbPlaceholder">
						<i class="ti" :class="file.isSensitive ? 'ti-eye-exclamation' : 'ti-eye-off'"></i>
					</div>
					<img
						v-else-if="file.type.startsWith('image/')"
						:src="getThumbImageSrc(file)"
						:alt="file.comment ?? ''"
						:class="$style.thumbImg"
					/>
					<template v-else>
						<img
							v-if="file.thumbnailUrl"
							:src="file.thumbnailUrl"
							:alt="file.comment ?? ''"
							:class="$style.thumbImg"
						/>
						<div v-else :class="$style.thumbPlaceholder">
							<i class="ti ti-movie"></i>
						</div>
						<span :class="$style.thumbVideoBadge"><i class="ti ti-player-play"></i></span>
					</template>
					<span v-if="getDriveFileMediaEffect(file) != null" :class="$style.thumbSparkleBadge">
						<i class="ti ti-sparkles"></i>
					</span>
				</button>
			</div>

			<article class="_panel" :class="$style.noteCard">
				<header :class="$style.authorRow">
					<MkAvatar :user="appearNote.user" :class="$style.avatar" link preview/>
					<div :class="$style.authorMeta">
						<MkA :to="userPage(appearNote.user)" :class="$style.authorNameLink">
							<MkUserName :user="appearNote.user" :nowrap="false"/>
						</MkA>
						<div :class="$style.authorSub">
							<MkAcct :user="appearNote.user"/>
							<span>·</span>
							<MkTime :time="appearNote.createdAt" mode="detail"/>
						</div>
					</div>
				</header>

				<div v-if="appearNote.cw != null" :class="$style.cwBlock">
					<Mfm
						v-if="appearNote.cw !== ''"
						:text="appearNote.cw"
						:author="appearNote.user"
						:nyaize="'respect'"
						:emojiUrls="appearNote.emojis"
					/>
					<MkCwButton
						v-model="cwRevealed"
						:text="appearNote.text"
						:renote="appearNote.renote"
						:files="appearNote.files"
						:poll="appearNote.poll"
					/>
				</div>

				<div v-if="isCwOpen && appearNote.text" :class="$style.noteText">
					<Mfm
						:text="appearNote.text"
						:author="appearNote.user"
						:nyaize="'respect'"
						:emojiUrls="appearNote.emojis"
						class="_selectable"
					/>
				</div>

				<footer :class="$style.noteFooter">
					<MkButton primary type="routerLink" :to="notePage(appearNote)">
						<i class="ti ti-note"></i> {{ i18n.ts._mediaEffect.openOriginalNote }}
					</MkButton>
				</footer>
			</article>
		</div>
	</div>
</PageWithHeader>
</template>

<script lang="ts" setup>
import { computed, nextTick, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, useTemplateRef, watch } from 'vue';
import type * as Misskey from 'misskey-js';
import { userPage } from '@@/js/user.js';
import { notePage } from '@@/js/note.js';
import { definePage } from '@/page.js';
import { i18n } from '@/i18n.js';
import { $i } from '@/i.js';
import { prefer } from '@/preferences.js';
import { useRouter } from '@/router.js';
import { misskeyApi } from '@/utility/misskey-api.js';
import { getAppearNote } from '@/utility/get-appear-note.js';
import { pleaseLogin } from '@/utility/please-login.js';
import { getStaticImageUrl } from '@/utility/media-proxy.js';
import { canRevealFile, shouldHideFileByDefault } from '@/utility/sensitive-file.js';
import { acquireSeasonalEffectPause } from '@/utility/seasonal-effect-controller.js';
import {
	clampMediaEffectSwipeOffset,
	getDriveFileMediaEffect,
	getMediaEffectMeta,
	isMediaEffectSupportedMime,
	resolveMediaEffectSwipeAxis,
	resolveMediaEffectSwipeDelta,
	selectInitialMediaEffectFileIndex,
} from '@/utility/media-effect.js';
import MkButton from '@/components/MkButton.vue';
import MkCwButton from '@/components/MkCwButton.vue';
import MkInfo from '@/components/MkInfo.vue';
import MkMediaEffectOverlay from '@/components/MkMediaEffectOverlay.vue';

const props = defineProps<{
	noteId: string;
}>();

const router = useRouter();

const loading = ref(true);
const loadError = ref(false);
const signinRequired = ref(false);
const signinRequiredMessage = ref(i18n.ts._mediaEffect.viewerSigninRequired);
const note = ref<Misskey.entities.Note | null>(null);
const activeIndex = ref(0);
const cwRevealed = ref(false);
const revealedMap = ref<Record<string, boolean>>({});
const stageTheme = ref<'dark' | 'light'>('dark');
const manualEffectOverride = ref(false);
const burstTrigger = ref(0);
const swipeOffsetX = ref(0);
const isSwipeDragging = ref(false);
const isPageActive = ref(true);

const frameOverlayEl = useTemplateRef<InstanceType<typeof MkMediaEffectOverlay>>('frameOverlayEl');
const fullscreenOverlayEl = useTemplateRef<InstanceType<typeof MkMediaEffectOverlay>>('fullscreenOverlayEl');

let fetchSeq = 0;
let releaseSeasonalPause: (() => void) | null = null;
let keydownBound = false;
let touchTracking = false;
let touchStartX = 0;
let touchStartY = 0;
let touchLastX = 0;
let touchStartTime = 0;
let touchAxis: 'x' | 'y' | null = null;
let lastSwipeAt = 0;

const appearNote = computed<Misskey.entities.Note | null>(() => {
	if (note.value == null) return null;
	return getAppearNote(note.value) ?? note.value;
});

const mediaFiles = computed<Misskey.entities.DriveFile[]>(() => {
	if (appearNote.value == null) return [];
	return (appearNote.value.files ?? []).filter((file) => isMediaEffectSupportedMime(file.type));
});

const currentFile = computed<Misskey.entities.DriveFile | null>(() => {
	if (mediaFiles.value.length === 0) return null;
	return mediaFiles.value[activeIndex.value] ?? mediaFiles.value[0] ?? null;
});

const isCwOpen = computed(() => appearNote.value?.cw == null || cwRevealed.value);

function isFileHidden(file: Misskey.entities.DriveFile): boolean {
	return revealedMap.value[file.id] !== true;
}

const isCurrentFileHidden = computed(() => {
	if (currentFile.value == null) return true;
	return isFileHidden(currentFile.value);
});

const currentEffect = computed(() => getDriveFileMediaEffect(currentFile.value));

const currentEffectScope = computed<'frame' | 'fullscreen'>(() => {
	if (currentEffect.value == null) return 'frame';
	return getMediaEffectMeta(currentEffect.value.kind).scope;
});

const shouldRunEffect = computed(() => {
	if (!isPageActive.value || !isCwOpen.value || isCurrentFileHidden.value || currentEffect.value == null) return false;
	if (prefer.s.disableShowingAnimatedImages && !manualEffectOverride.value) return false;
	return true;
});

const currentImageSrc = computed(() => {
	const file = currentFile.value;
	if (file == null || isCurrentFileHidden.value) return '';
	if (prefer.s.disableShowingAnimatedImages) {
		return getStaticImageUrl(file.url);
	}
	return file.url;
});

const swipeTrackStyle = computed(() => {
	if (swipeOffsetX.value === 0) return undefined;
	return {
		transform: `translate3d(${swipeOffsetX.value}px, 0, 0)`,
	};
});

function getThumbImageSrc(file: Misskey.entities.DriveFile): string {
	if (prefer.s.disableShowingAnimatedImages) {
		return getStaticImageUrl(file.url);
	}
	return file.thumbnailUrl ?? file.url;
}

function triggerBurst() {
	if (shouldRunEffect.value) {
		burstTrigger.value += 1;
	}
}

function isRecentSwipe(): boolean {
	return Date.now() - lastSwipeAt < 320;
}

function onStageImageClick() {
	if (isRecentSwipe()) return;
	triggerBurst();
}

function resetSwipeState() {
	touchAxis = null;
	isSwipeDragging.value = false;
	swipeOffsetX.value = 0;
}

function onStageTouchStart(ev: TouchEvent) {
	if (mediaFiles.value.length <= 1 || ev.touches.length !== 1) {
		touchTracking = false;
		resetSwipeState();
		return;
	}
	const touch = ev.touches[0];
	if (touch == null) return;
	const target = ev.target instanceof HTMLElement ? ev.target : null;
	if (target != null) {
		if (target.closest('a, input, textarea, [data-swipe-ignore="true"]') != null) {
			touchTracking = false;
			resetSwipeState();
			return;
		}
		// Keep native video seek bar / controls area responsive
		if (target.tagName === 'VIDEO') {
			const rect = target.getBoundingClientRect();
			if (touch.clientY >= rect.bottom - 56) {
				touchTracking = false;
				resetSwipeState();
				return;
			}
		}
	}
	touchTracking = true;
	touchStartX = touch.clientX;
	touchStartY = touch.clientY;
	touchLastX = touch.clientX;
	touchStartTime = Date.now();
	touchAxis = null;
	isSwipeDragging.value = false;
	swipeOffsetX.value = 0;
}

function onStageTouchMove(ev: TouchEvent) {
	if (!touchTracking) return;
	if (ev.touches.length !== 1) {
		touchTracking = false;
		resetSwipeState();
		return;
	}
	const touch = ev.touches[0];
	if (touch == null) return;
	const dx = touch.clientX - touchStartX;
	const dy = touch.clientY - touchStartY;
	if (touchAxis == null) {
		const resolvedAxis = resolveMediaEffectSwipeAxis(dx, dy);
		if (resolvedAxis == null) return;
		touchAxis = resolvedAxis;
		if (touchAxis === 'y') {
			touchTracking = false;
			resetSwipeState();
			return;
		}
	}
	if (touchAxis === 'x') {
		if (ev.cancelable) {
			ev.preventDefault();
		}
		touchLastX = touch.clientX;
		isSwipeDragging.value = true;
		swipeOffsetX.value = clampMediaEffectSwipeOffset(dx);
	}
}

function onStageTouchEnd() {
	if (!touchTracking) {
		resetSwipeState();
		return;
	}
	const wasHorizontal = touchAxis === 'x';
	const dx = touchLastX - touchStartX;
	const elapsedMs = Date.now() - touchStartTime;
	touchTracking = false;
	resetSwipeState();

	if (wasHorizontal) {
		lastSwipeAt = Date.now();
		const delta = resolveMediaEffectSwipeDelta(dx, elapsedMs);
		if (delta !== 0) {
			stepSlide(delta);
		}
	}
}

function onStageTouchCancel() {
	touchTracking = false;
	resetSwipeState();
}

function onMediaResized() {
	nextTick(() => {
		frameOverlayEl.value?.resize();
		fullscreenOverlayEl.value?.resize();
	});
}

function toggleStageTheme() {
	stageTheme.value = stageTheme.value === 'dark' ? 'light' : 'dark';
}

function toggleManualEffect() {
	manualEffectOverride.value = !manualEffectOverride.value;
	if (manualEffectOverride.value) {
		burstTrigger.value += 1;
	}
}

function selectSlide(idx: number) {
	if (mediaFiles.value.length === 0) return;
	const clamped = ((idx % mediaFiles.value.length) + mediaFiles.value.length) % mediaFiles.value.length;
	resetSwipeState();
	activeIndex.value = clamped;
	burstTrigger.value += 1;
	onMediaResized();
}

function stepSlide(delta: number) {
	selectSlide(activeIndex.value + delta);
}

async function onRevealCurrentFile() {
	if (isRecentSwipe()) return;
	const file = currentFile.value;
	if (file == null) return;
	if ($i != null && !(await canRevealFile(file))) {
		return;
	}
	revealedMap.value = {
		...revealedMap.value,
		[file.id]: true,
	};
	burstTrigger.value += 1;
	onMediaResized();
}

function onSigninClick() {
	void pleaseLogin({
		path: `/fx/${encodeURIComponent(props.noteId)}`,
		message: signinRequiredMessage.value,
	});
}

async function fetchNote() {
	const seq = ++fetchSeq;
	touchTracking = false;
	resetSwipeState();
	loading.value = true;
	loadError.value = false;
	signinRequired.value = false;
	note.value = null;
	manualEffectOverride.value = false;

	try {
		const res = await misskeyApi('notes/show', {
			noteId: props.noteId,
		});
		if (seq !== fetchSeq) return;

		const resolved = getAppearNote(res) ?? res;
		const displayableFiles = (resolved.files ?? []).filter((file) => isMediaEffectSupportedMime(file.type));
		const initialIdx = selectInitialMediaEffectFileIndex(displayableFiles);
		if (initialIdx === -1) {
			router.replace('/notes/:noteId/:initialTab?', {
				params: {
					noteId: props.noteId,
				},
			});
			return;
		}

		const nextRevealed: Record<string, boolean> = {};
		for (const file of displayableFiles) {
			nextRevealed[file.id] = !shouldHideFileByDefault(file);
		}

		note.value = res;
		revealedMap.value = nextRevealed;
		cwRevealed.value = resolved.cw == null;
		activeIndex.value = initialIdx;
		loading.value = false;
		burstTrigger.value += 1;
		onMediaResized();
	} catch (err: unknown) {
		if (seq !== fetchSeq) return;
		loading.value = false;
		const errId = err != null && typeof err === 'object' && 'id' in err && typeof (err as { id?: unknown }).id === 'string'
			? (err as { id: string }).id
			: null;
		if (errId != null && ['fbcc002d-37d9-4944-a6b0-d9e29f2d33ab', '145f88d2-b03d-4087-8143-a78928883c4b'].includes(errId)) {
			signinRequired.value = true;
			signinRequiredMessage.value = errId === 'fbcc002d-37d9-4944-a6b0-d9e29f2d33ab'
				? i18n.ts.thisContentsAreMarkedAsSigninRequiredByAuthor
				: i18n.ts._mediaEffect.viewerSigninRequired;
			return;
		}
		loadError.value = true;
	}
}

function onKeydown(ev: KeyboardEvent) {
	if (mediaFiles.value.length <= 1) return;
	const target = ev.target as HTMLElement | null;
	if (target != null && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
		return;
	}
	if (ev.key === 'ArrowLeft') {
		ev.preventDefault();
		stepSlide(-1);
	} else if (ev.key === 'ArrowRight') {
		ev.preventDefault();
		stepSlide(1);
	}
}

watch(shouldRunEffect, (active) => {
	if (active) {
		if (releaseSeasonalPause == null) {
			releaseSeasonalPause = acquireSeasonalEffectPause();
		}
	} else {
		releaseSeasonalPause?.();
		releaseSeasonalPause = null;
	}
}, { immediate: true });

watch(cwRevealed, (isOpen) => {
	if (isOpen) {
		burstTrigger.value += 1;
		onMediaResized();
	}
});

watch(() => props.noteId, () => {
	void fetchNote();
}, { immediate: true });

function bindKeydown() {
	if (keydownBound) return;
	window.addEventListener('keydown', onKeydown);
	keydownBound = true;
}

function unbindKeydown() {
	if (!keydownBound) return;
	window.removeEventListener('keydown', onKeydown);
	keydownBound = false;
}

onMounted(() => {
	bindKeydown();
});

onActivated(() => {
	isPageActive.value = true;
	bindKeydown();
	onMediaResized();
});

onDeactivated(() => {
	isPageActive.value = false;
	unbindKeydown();
});

onBeforeUnmount(() => {
	isPageActive.value = false;
	unbindKeydown();
	releaseSeasonalPause?.();
	releaseSeasonalPause = null;
});

definePage(() => ({
	title: appearNote.value
		? `${appearNote.value.user.name ?? appearNote.value.user.username} | ${i18n.ts._mediaEffect.viewerPageTitle}`
		: i18n.ts._mediaEffect.viewerPageTitle,
	icon: 'ti ti-sparkles',
}));
</script>

<style lang="scss" module>
.statusCard {
	padding: 36px 24px;
	display: flex;
	flex-direction: column;
	align-items: center;
	text-align: center;
	gap: 16px;
}

.statusIcon {
	font-size: 2.2rem;
	opacity: 0.7;
}

.statusText {
	font-size: 0.95rem;
	line-height: 1.6;
}

.statusActions {
	display: flex;
	flex-wrap: wrap;
	justify-content: center;
	gap: 10px;
}

.theaterStage {
	position: relative;
	display: flex;
	align-items: center;
	justify-content: center;
	min-height: min(62vh, 560px);
	padding: 52px 18px 24px;
	border-radius: var(--MI-radius-lg, 14px);
	overflow: hidden;
	transition: background-color 200ms ease, color 200ms ease;
	box-shadow: 0 8px 30px rgba(0, 0, 0, 0.22);
}

.swipeableStage {
	touch-action: pan-y;
}

.stageDark {
	background: radial-gradient(circle at 50% 42%, #1a2133 0%, #0b0e16 78%);
	color: #f3f6fb;
}

.stageLight {
	background: radial-gradient(circle at 50% 42%, #ffffff 0%, #edf1f7 82%);
	color: #1c2430;
}

.stageToolbar {
	position: absolute;
	top: 12px;
	right: 12px;
	z-index: 4;
	display: flex;
	align-items: center;
	gap: 8px;
}

.counterPill {
	font-size: 0.8rem;
	font-weight: 700;
	padding: 5px 10px;
	border-radius: 999px;
	background: rgba(15, 20, 32, 0.68);
	color: #fff;
	backdrop-filter: blur(6px);
}

.toolbarBtn {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	padding: 5px 12px;
	border-radius: 999px;
	font-size: 0.8rem;
	font-weight: 600;
	background: rgba(15, 20, 32, 0.68);
	color: #fff;
	backdrop-filter: blur(6px);
	transition: background-color 150ms ease, transform 150ms ease;

	&:hover {
		background: rgba(15, 20, 32, 0.86);
	}
}

.toolbarBtnActive {
	background: var(--MI_THEME-accent);
	color: var(--MI_THEME-fgOnAccent);

	&:hover {
		background: var(--MI_THEME-accent);
	}
}

.stageViewport {
	position: relative;
	z-index: 1;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 100%;
	height: 100%;
	transition: transform 180ms ease-out;
}

.mediaFrame {
	position: relative;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	max-width: 100%;
	max-height: 100%;
	border-radius: 10px;
	overflow: hidden;
	box-shadow: 0 6px 24px rgba(0, 0, 0, 0.28);
}

.stageMedia {
	display: block;
	max-width: 100%;
	max-height: min(68vh, 640px);
	width: auto;
	height: auto;
	object-fit: contain;
	cursor: pointer;
}

.frameOverlay {
	z-index: 2;
}

.fullscreenOverlay {
	z-index: 2;
}

.gateCover {
	position: relative;
	z-index: 3;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	text-align: center;
	gap: 12px;
	padding: 28px 24px;
	max-width: 440px;
	border-radius: 12px;
	background: rgba(15, 20, 32, 0.72);
	color: #fff;
	backdrop-filter: blur(8px);
	transition: transform 180ms ease-out;
}

.swipeDragging {
	transition: none;
}

.gateIcon {
	font-size: 2rem;
	color: var(--MI_THEME-warn);
}

.gateCwText {
	font-size: 0.95rem;
	line-height: 1.5;
	word-break: break-word;
}

.sensitiveBtn {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 8px;
	padding: 12px 20px;
	color: inherit;
}

.navBtn {
	position: absolute;
	top: 50%;
	transform: translateY(-50%);
	z-index: 4;
	width: 40px;
	height: 40px;
	border-radius: 999px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 1.25rem;
	background: rgba(15, 20, 32, 0.68);
	color: #fff;
	backdrop-filter: blur(6px);
	transition: background-color 150ms ease, transform 150ms ease;

	&:hover {
		background: rgba(15, 20, 32, 0.9);
	}
}

.navPrev {
	left: 12px;
}

.navNext {
	right: 12px;
}

.thumbStrip {
	display: flex;
	align-items: center;
	justify-content: center;
	flex-wrap: wrap;
	gap: 10px;
}

.thumbBtn {
	position: relative;
	width: 72px;
	height: 56px;
	border-radius: 8px;
	overflow: hidden;
	border: 2px solid transparent;
	background: var(--MI_THEME-panel);
	opacity: 0.72;
	transition: opacity 150ms ease, border-color 150ms ease, transform 150ms ease;

	&:hover {
		opacity: 0.95;
	}
}

.thumbActive {
	opacity: 1;
	border-color: var(--MI_THEME-accent);
	transform: translateY(-1px);
}

.thumbImg {
	width: 100%;
	height: 100%;
	object-fit: cover;
	display: block;
}

.thumbPlaceholder {
	width: 100%;
	height: 100%;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 1.15rem;
	background: rgba(20, 24, 36, 0.85);
	color: #d6deeb;
}

.thumbVideoBadge {
	position: absolute;
	left: 4px;
	bottom: 4px;
	width: 18px;
	height: 18px;
	border-radius: 999px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 0.65rem;
	background: rgba(0, 0, 0, 0.72);
	color: #fff;
}

.thumbSparkleBadge {
	position: absolute;
	right: 4px;
	top: 4px;
	width: 18px;
	height: 18px;
	border-radius: 999px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 0.68rem;
	background: rgba(15, 20, 32, 0.78);
	color: #ffd86b;
}

.noteCard {
	padding: 18px 20px;
	display: flex;
	flex-direction: column;
	gap: 14px;
}

.authorRow {
	display: flex;
	align-items: center;
	gap: 12px;
}

.avatar {
	width: 44px;
	height: 44px;
	flex-shrink: 0;
}

.authorMeta {
	min-width: 0;
	flex: 1;
}

.authorNameLink {
	font-weight: 700;
	font-size: 0.98rem;
	display: inline-block;
	max-width: 100%;
}

.authorSub {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 6px;
	font-size: 0.82rem;
	opacity: 0.72;
	margin-top: 2px;
}

.cwBlock {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px;
	font-size: 0.94rem;
}

.noteText {
	font-size: 0.96rem;
	line-height: 1.65;
	word-break: break-word;
}

.noteFooter {
	display: flex;
	justify-content: flex-end;
	padding-top: 4px;
}

@media (max-width: 600px) {
	.theaterStage {
		min-height: 320px;
		padding: 48px 10px 16px;
	}

	.stageMedia {
		max-height: 60vh;
	}

	.navBtn {
		width: 34px;
		height: 34px;
		font-size: 1.05rem;
	}

	.thumbBtn {
		width: 60px;
		height: 48px;
	}

	.noteCard {
		padding: 14px 16px;
	}
}
</style>
