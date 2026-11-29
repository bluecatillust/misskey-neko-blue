<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<div :class="$style.wrapper">
	<div class="_gaps" :class="$style.root">
		<div class="_gaps_s">
			<div :class="$style.icon">
				<i class="ti ti-mail-check"></i>
			</div>
			<div :class="$style.title">{{ i18n.ts._inactiveLoginProtection.title }}</div>
			<div :class="$style.description">
				{{ i18n.tsx._inactiveLoginProtection.description({ email: maskedEmail }) }}
			</div>
		</div>

		<form class="_gaps_s" @submit.prevent="onSubmit">
			<MkInput
				v-model="code"
				type="text"
				pattern="^[0-9０-９\s\-]{6,}$"
				autocomplete="one-time-code"
				required
				autofocus
				:spellcheck="false"
				inputmode="numeric"
			>
				<template #label>{{ i18n.ts._inactiveLoginProtection.codeLabel }}</template>
				<template #prefix><i class="ti ti-123"></i></template>
				<template #caption>
					<div>{{ i18n.tsx._inactiveLoginProtection.expiresCaption({ minutes: expiresInMinutes }) }}</div>
					<div><button class="_textButton" type="button" @click="emit('back')">{{ i18n.ts._inactiveLoginProtection.backToPassword }}</button></div>
				</template>
			</MkInput>

			<MkButton type="submit" large primary rounded style="margin: 0 auto;">{{ i18n.ts.continue }} <i class="ti ti-arrow-right"></i></MkButton>
		</form>
	</div>
</div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { i18n } from '@/i18n.js';
import MkButton from '@/components/MkButton.vue';
import MkInput from '@/components/MkInput.vue';

defineProps<{
	maskedEmail: string;
	expiresInMinutes: number;
}>();

const emit = defineEmits<{
	(ev: 'submitted', code: string): void;
	(ev: 'back'): void;
}>();

const code = ref('');

function onSubmit(): void {
	emit('submitted', code.value);
}

defineExpose({
	clear: () => {
		code.value = '';
	},
});
</script>

<style lang="scss" module>
.wrapper {
	display: flex;
	align-items: center;
	width: 100%;
	min-height: 336px;

	> .root {
		width: 100%;
	}
}

.icon {
	margin: 0 auto;
	background-color: var(--MI_THEME-accentedBg);
	color: var(--MI_THEME-accent);
	text-align: center;
	height: 64px;
	width: 64px;
	font-size: 24px;
	line-height: 64px;
	border-radius: 50%;
}

.title {
	text-align: center;
	font-size: 1.1em;
	font-weight: bold;
}

.description {
	text-align: center;
	font-size: 0.9em;
	opacity: 0.85;
}
</style>
