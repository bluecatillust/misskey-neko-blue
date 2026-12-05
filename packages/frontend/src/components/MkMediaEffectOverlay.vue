<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<canvas
	ref="canvasEl"
	:class="[$style.canvas, { [$style.pausedFade]: pausedFade }]"
	aria-hidden="true"
></canvas>
</template>

<script lang="ts" setup>
import { onBeforeUnmount, useTemplateRef, watch } from 'vue';
import type { MediaEffectConfig } from '@/utility/media-effect.js';
import type { MediaEffectAttachment, MediaEffectRenderMode } from '@/utility/media-effect-renderer.js';

const props = withDefaults(defineProps<{
	effect: MediaEffectConfig | null;
	mode: MediaEffectRenderMode;
	active: boolean;
	pausedFade?: boolean;
	burstTrigger?: number;
}>(), {
	pausedFade: false,
	burstTrigger: 0,
});

const canvasEl = useTemplateRef('canvasEl');

let attachment: MediaEffectAttachment | null = null;
let loadingPromise: Promise<void> | null = null;
let disposed = false;
let pendingBurst = false;

async function ensureAttachment() {
	if (disposed || attachment != null || loadingPromise != null) return;
	const canvas = canvasEl.value;
	if (canvas == null || props.effect == null || !props.active) return;

	loadingPromise = import('@/utility/media-effect-renderer.js').then(({ attachMediaEffectCanvas }) => {
		loadingPromise = null;
		if (disposed || canvasEl.value == null) return;
		attachment = attachMediaEffectCanvas(canvasEl.value, {
			mode: props.mode,
			effect: props.effect,
			active: props.active && !props.pausedFade,
		});
		if (pendingBurst && props.active && !props.pausedFade) {
			pendingBurst = false;
			attachment.triggerBurst();
		}
	}).catch((err) => {
		loadingPromise = null;
		console.error('Failed to load media effect renderer:', err);
	});
	await loadingPromise;
}

watch([canvasEl, () => props.effect, () => props.active, () => props.pausedFade], () => {
	const shouldRun = props.effect != null && props.active && !props.pausedFade;
	if (attachment == null) {
		if (shouldRun) {
			void ensureAttachment();
		}
		return;
	}
	attachment.setEffect(props.effect);
	attachment.setActive(shouldRun);
}, { immediate: true, deep: true });

watch(() => props.burstTrigger, (val, oldVal) => {
	if (val == null || val === 0 || val === oldVal) return;
	if (attachment != null && props.active && !props.pausedFade) {
		attachment.resize();
		attachment.triggerBurst();
	} else {
		pendingBurst = true;
		if (props.effect != null && props.active && !props.pausedFade) {
			void ensureAttachment();
		}
	}
});

function resize() {
	attachment?.resize();
}

function triggerBurst() {
	if (attachment != null && props.active && !props.pausedFade) {
		attachment.resize();
		attachment.triggerBurst();
	} else {
		pendingBurst = true;
	}
}

onBeforeUnmount(() => {
	disposed = true;
	attachment?.dispose();
	attachment = null;
});

defineExpose({
	resize,
	triggerBurst,
});
</script>

<style lang="scss" module>
.canvas {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
	pointer-events: none;
	opacity: 1;
	transition: opacity 220ms ease;
}

.pausedFade {
	opacity: 0;
}
</style>
