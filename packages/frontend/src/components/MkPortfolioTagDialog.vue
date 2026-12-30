<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<MkModalWindow
	ref="dialog"
	:width="460"
	:height="320"
	:withOkButton="true"
	@ok="ok"
	@close="cancel"
	@esc="cancel"
	@closed="emit('closed')"
>
	<template #header>
		<i class="ti ti-tags" style="margin-right: 6px;"></i>
		{{ title }}
	</template>

	<div :class="$style.body">
		<div v-if="caption" :class="$style.caption">{{ caption }}</div>
		<MkPortfolioTagInput
			v-model="tags"
			:recentTags="recentTags"
		/>
	</div>
</MkModalWindow>
</template>

<script lang="ts" setup>
import { ref, useTemplateRef } from 'vue';
import MkModalWindow from '@/components/MkModalWindow.vue';
import MkPortfolioTagInput from '@/components/MkPortfolioTagInput.vue';
import { i18n } from '@/i18n.js';
import { normalizePortfolioTags } from '@/utility/portfolio.js';

const props = withDefaults(defineProps<{
	title: string;
	caption?: string;
	initialTags?: string[];
	recentTags?: string[];
	confirmText?: string;
}>(), {
	initialTags: () => [],
	recentTags: () => [],
});

const emit = defineEmits<{
	(ev: 'done', tags: string[]): void;
	(ev: 'closed'): void;
}>();

const dialog = useTemplateRef('dialog');
const tags = ref<string[]>(normalizePortfolioTags(props.initialTags));

function ok(): void {
	emit('done', normalizePortfolioTags(tags.value));
	dialog.value?.close();
}

function cancel(): void {
	dialog.value?.close();
}
</script>

<style lang="scss" module>
.body {
	padding: 16px;
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.caption {
	font-size: 0.9em;
	opacity: 0.8;
	line-height: 1.5;
}
</style>
