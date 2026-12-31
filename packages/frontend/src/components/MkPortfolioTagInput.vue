<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<div :class="$style.root">
	<div :class="[$style.inputBox, { [$style.compact]: compact }]">
		<span v-for="tag in modelValue" :key="tag" :class="$style.chip">
			#{{ tag }}
			<button
				type="button"
				class="_button"
				:class="$style.chipRemove"
				:disabled="disabled"
				@click="removeTag(tag)"
			>
				<i class="ti ti-x"></i>
			</button>
		</span>
		<input
			v-model="draft"
			type="text"
			:class="$style.input"
			:placeholder="placeholder ?? i18n.ts._portfolio.tagsPlaceholder"
			:disabled="disabled || modelValue.length >= maxTags"
			@keydown="onKeydown"
			@blur="commitDraft"
		/>
	</div>
	<div v-if="uniqueRecentTags.length > 0" :class="$style.recentRow">
		<span :class="$style.recentLabel">{{ i18n.ts._portfolio.recentTagsLabel }}:</span>
		<button
			v-for="tag in uniqueRecentTags"
			:key="tag"
			type="button"
			class="_button"
			:class="[$style.recentChip, { [$style.recentChipActive]: hasTag(tag) }]"
			:disabled="disabled"
			@click="toggleRecentTag(tag)"
		>
			<i :class="hasTag(tag) ? 'ti ti-check' : 'ti ti-plus'"></i>
			<span>{{ tag }}</span>
		</button>
	</div>
</div>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue';
import { i18n } from '@/i18n.js';
import { PORTFOLIO_MAX_TAGS, PORTFOLIO_RECENT_TAGS_LIMIT, normalizePortfolioTag, normalizePortfolioTags } from '@/utility/portfolio.js';

const props = withDefaults(defineProps<{
	modelValue: string[];
	recentTags?: string[];
	placeholder?: string;
	disabled?: boolean;
	compact?: boolean;
	maxTags?: number;
}>(), {
	recentTags: () => [],
	disabled: false,
	compact: false,
	maxTags: PORTFOLIO_MAX_TAGS,
});

const emit = defineEmits<{
	(ev: 'update:modelValue', value: string[]): void;
}>();

const draft = ref('');
const hasDraft = computed(() => draft.value.trim().length > 0);
const uniqueRecentTags = computed(() => normalizePortfolioTags(props.recentTags).slice(0, PORTFOLIO_RECENT_TAGS_LIMIT));

function hasTag(tag: string): boolean {
	const key = tag.toLowerCase();
	return props.modelValue.some(t => t.toLowerCase() === key);
}

function addRaw(raw: string): string[] {
	const parts = raw.split(/[,、]/);
	const next = normalizePortfolioTags([...props.modelValue, ...parts]).slice(0, props.maxTags);
	if (next.length !== props.modelValue.length || next.some((t, i) => t !== props.modelValue[i])) {
		emit('update:modelValue', next);
	}
	return next;
}

function commitDraft(): void {
	if (draft.value.trim() === '') return;
	addRaw(draft.value);
	draft.value = '';
}

function flushTags(): string[] {
	if (draft.value.trim() === '') return [...props.modelValue];
	const next = addRaw(draft.value);
	draft.value = '';
	return next;
}

function onKeydown(ev: KeyboardEvent): void {
	if (ev.isComposing) return;
	if (ev.key === 'Enter' || ev.key === ',') {
		ev.preventDefault();
		commitDraft();
	} else if (ev.key === 'Backspace' && draft.value === '' && props.modelValue.length > 0) {
		emit('update:modelValue', props.modelValue.slice(0, -1));
	}
}

function removeTag(tag: string): void {
	const key = tag.toLowerCase();
	emit('update:modelValue', props.modelValue.filter(t => t.toLowerCase() !== key));
}

function toggleRecentTag(tag: string): void {
	const normalized = normalizePortfolioTag(tag);
	if (normalized == null) return;
	if (hasTag(normalized)) {
		removeTag(normalized);
	} else {
		addRaw(normalized);
	}
}

defineExpose({
	flushTags,
	hasDraft,
});
</script>

<style lang="scss" module>
.root {
	display: flex;
	flex-direction: column;
	gap: 6px;
}

.inputBox {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 6px;
	padding: 6px 10px;
	border-radius: var(--MI-radius-sm);
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);

	&.compact {
		padding: 4px 8px;
		gap: 4px;
	}

	&:focus-within {
		border-color: var(--MI_THEME-accent);
	}
}

.chip {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	padding: 2px 8px;
	border-radius: 999px;
	font-size: 0.85em;
	background: var(--MI_THEME-accentedBg);
	color: var(--MI_THEME-accent);
	max-width: 100%;
	word-break: break-all;
}

.chipRemove {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	padding: 0 2px;
	font-size: 0.9em;
	opacity: 0.75;

	&:hover {
		opacity: 1;
	}
}

.input {
	flex: 1 1 120px;
	min-width: 100px;
	border: none;
	outline: none;
	background: transparent;
	color: var(--MI_THEME-fg);
	font-size: 0.9em;
	padding: 2px 0;
}

.recentRow {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 6px;
	font-size: 0.82em;
}

.recentLabel {
	color: var(--MI_THEME-fg);
	opacity: 0.7;
}

.recentChip {
	display: inline-flex;
	align-items: center;
	gap: 3px;
	padding: 2px 8px;
	border-radius: 999px;
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-panel);
	color: var(--MI_THEME-fg);

	&:hover {
		border-color: var(--MI_THEME-accent);
	}

	&.recentChipActive {
		background: var(--MI_THEME-accentedBg);
		border-color: var(--MI_THEME-accent);
		color: var(--MI_THEME-accent);
	}
}
</style>
