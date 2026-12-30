<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<Teleport to="body">
	<div v-if="shouldShowEffect" :class="$style.effectLayer" :style="{ zIndex: effectZIndex }" aria-hidden="true">
		<MkMediaEffectOverlay
			ref="effectOverlay"
			:effect="NEW_YEAR_MEDIA_EFFECT"
			mode="lightbox"
			:active="shouldShowEffect"
			:pausedFade="isClosing"
			:burstTrigger="burstTrigger"
		/>
	</div>
</Teleport>
<MkModal ref="modal" preferType="dialog" :zPriority="'middle'" @click="closeModal()" @esc="closeModal()" @closed="onClosed()">
	<div :class="$style.root">
		<div :class="$style.title"><MkSparkle>{{ i18n.ts._newYearGreeting.title }}</MkSparkle></div>
		<div :class="$style.year">🎍 {{ year }} 🎍</div>
		<div :class="$style.subtitle">{{ subtitle }}</div>
		<MkButton :class="$style.gotIt" primary full @click="closeModal()">{{ i18n.ts.gotIt }}</MkButton>
	</div>
</MkModal>
</template>

<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue';
import type { MediaEffectConfig } from '@/utility/media-effect.js';
import MkModal from '@/components/MkModal.vue';
import MkButton from '@/components/MkButton.vue';
import MkSparkle from '@/components/MkSparkle.vue';
import MkMediaEffectOverlay from '@/components/MkMediaEffectOverlay.vue';
import { i18n } from '@/i18n.js';
import { instance } from '@/instance.js';
import * as os from '@/os.js';
import { prefer } from '@/preferences.js';
import { shouldPlayNewYearGreetingEffect } from '@/utility/new-year-greeting.js';
import { acquireSeasonalEffectPause } from '@/utility/seasonal-effect-controller.js';

const NEW_YEAR_MEDIA_EFFECT: MediaEffectConfig = {
	kind: 'seasonal-limited',
	seasonalId: 'new-year',
	intensity: 'vivid',
};

defineProps<{
	year: number;
}>();

const emit = defineEmits<{
	(ev: 'closed'): void;
}>();

const modal = useTemplateRef('modal');
const effectOverlay = useTemplateRef('effectOverlay');

const prefersReducedMotion = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
	? window.matchMedia('(prefers-reduced-motion: reduce)').matches
	: false;

const shouldShowEffect = computed(() => shouldPlayNewYearGreetingEffect({
	animationEnabled: prefer.s.animation,
	prefersReducedMotion,
}));

const effectZIndex = os.claimZIndex('high');
const isClosing = ref(false);
const burstTrigger = ref(0);

let releaseSeasonalPause: (() => void) | null = null;

const subtitle = computed(() => {
	const instanceName = instance.name?.trim();
	if (instanceName) {
		return i18n.tsx._newYearGreeting.subtitleWithInstance({ instance: instanceName });
	}
	return i18n.ts._newYearGreeting.subtitleGeneric;
});

function handleResize() {
	effectOverlay.value?.resize();
}

function closeModal() {
	if (isClosing.value) return;
	isClosing.value = true;
	modal.value?.close();
}

function releasePause() {
	if (releaseSeasonalPause != null) {
		releaseSeasonalPause();
		releaseSeasonalPause = null;
	}
}

function onClosed() {
	releasePause();
	emit('closed');
}

onMounted(() => {
	if (shouldShowEffect.value) {
		releaseSeasonalPause = acquireSeasonalEffectPause();
		burstTrigger.value += 1;
	}
	window.addEventListener('resize', handleResize, { passive: true });
});

onBeforeUnmount(() => {
	window.removeEventListener('resize', handleResize);
	releasePause();
});
</script>

<style lang="scss" module>
.effectLayer {
	position: fixed;
	inset: 0;
	pointer-events: none;
	overflow: hidden;
}

.root {
	margin: auto;
	position: relative;
	padding: 32px;
	min-width: 320px;
	max-width: 480px;
	box-sizing: border-box;
	text-align: center;
	background: var(--MI_THEME-panel);
	border-radius: var(--MI-radius);
}

.title {
	font-weight: bold;
	font-size: 1.15em;
}

.year {
	margin: 0.75em 0 0.5em;
	font-size: 1.35em;
	font-weight: bold;
	letter-spacing: 0.08em;
}

.subtitle {
	margin: 0 0 1.25em;
	font-size: 0.95em;
	opacity: 0.85;
}

.gotIt {
	margin: 8px 0 0 0;
}
</style>
