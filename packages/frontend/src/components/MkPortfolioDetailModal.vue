<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<MkModal
	ref="modal"
	:preferType="'dialog'"
	:zPriority="'high'"
	:transparentBg="false"
	@click="close"
	@esc="close"
	@closed="emit('closed')"
>
	<div v-if="currentItem" :class="$style.dialog" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd">
		<!-- Left: Framed Gallery Stage -->
		<div :class="$style.stage">
			<button
				v-if="localItems.length > 1"
				type="button"
				class="_button"
				:class="[$style.navBtn, $style.navPrev]"
				:aria-label="i18n.ts._portfolio.previousItem"
				@click.stop="navigate(-1)"
			>
				<i class="ti ti-chevron-left"></i>
			</button>

			<div :class="$style.stageViewport">
				<div :class="$style.mediaWrapper">
					<video
						v-if="currentItem.file.type.startsWith('video/')"
						:key="currentItem.file.id"
						:src="currentItem.file.url"
						:poster="currentItem.file.thumbnailUrl ?? undefined"
						:class="$style.media"
						controls
						playsinline
						preload="metadata"
					></video>
					<img
						v-else
						:key="currentItem.file.id"
						:src="resolvedImageUrl"
						:alt="currentItem.file.comment || currentItem.file.name"
						:class="$style.media"
					/>
					<MkMediaEffectOverlay
						v-if="mediaEffect != null"
						:class="$style.effectOverlay"
						:effect="mediaEffect"
						mode="modal"
						:active="!prefer.s.disableShowingAnimatedImages"
					/>
				</div>
			</div>

			<button
				v-if="localItems.length > 1"
				type="button"
				class="_button"
				:class="[$style.navBtn, $style.navNext]"
				:aria-label="i18n.ts._portfolio.nextItem"
				@click.stop="navigate(1)"
			>
				<i class="ti ti-chevron-right"></i>
			</button>

			<div v-if="localItems.length > 1" :class="$style.stageCounter">
				{{ currentIndex + 1 }} / {{ localItems.length }}
			</div>

			<button
				type="button"
				class="_button"
				:class="$style.mobileCloseBtn"
				@click="close"
			>
				<i class="ti ti-x"></i>
			</button>
		</div>

		<!-- Right: Info & Controls Sidebar -->
		<aside :class="$style.sidebar">
			<header :class="$style.sidebarHeader">
				<div :class="$style.authorInfo">
					<MkAvatar :user="user" :class="$style.avatar"/>
					<div :class="$style.authorText">
						<div :class="$style.authorName"><MkUserName :user="user"/></div>
						<div :class="$style.dateText">
							<MkTime :time="currentItem.sortDate" mode="detail"/>
						</div>
					</div>
				</div>
				<button type="button" class="_button" :class="$style.closeBtn" @click="close">
					<i class="ti ti-x"></i>
				</button>
			</header>

			<div :class="$style.sidebarBody">
				<div v-if="currentItem.note?.cw" :class="$style.cwBanner">
					<i class="ti ti-eye-exclamation"></i>
					<span>CW: {{ currentItem.note.cw }}</span>
				</div>

				<div v-if="currentItem.note?.text" :class="$style.noteText">
					<Mfm :text="currentItem.note.text" :author="currentItem.note.user" :i="$i" :nyaize="'respect'" :emojiUrls="currentItem.note.emojis"/>
				</div>
				<div v-else-if="currentItem.file.comment" :class="$style.noteText">
					{{ currentItem.file.comment }}
				</div>
				<div v-else-if="!currentItem.note" :class="$style.mutedText">
					{{ i18n.ts._portfolio.noLinkedNoteCaption }}
				</div>

				<!-- Same-note sibling files -->
				<div v-if="siblingItems.length > 1" :class="$style.section">
					<div :class="$style.sectionLabel">{{ i18n.ts._portfolio.sameNoteFiles }}</div>
					<div :class="$style.siblings">
						<button
							v-for="sib in siblingItems"
							:key="sib.id"
							type="button"
							class="_button"
							:class="[$style.siblingThumb, { [$style.siblingActive]: sib.id === currentItem.id }]"
							@click="selectItemById(sib.id)"
						>
							<img :src="sib.file.thumbnailUrl ?? sib.file.url" :alt="sib.file.name"/>
						</button>
					</div>
				</div>

				<!-- Tags -->
				<div :class="$style.section">
					<div :class="$style.sectionLabel">{{ i18n.ts.tags }}</div>
					<div v-if="currentItem.tags.length > 0" :class="$style.tagList">
						<span v-for="tag in currentItem.tags" :key="tag" :class="$style.tagChip">
							<button type="button" class="_button" :class="$style.tagSelectBtn" @click="onClickTag(tag)">
								#{{ tag }}
							</button>
							<button
								v-if="isOwner"
								type="button"
								class="_button"
								:class="$style.tagDeleteBtn"
								:disabled="saving"
								@click="removeTag(tag)"
							>
								<i class="ti ti-x"></i>
							</button>
						</span>
					</div>
					<div v-else :class="$style.mutedText">-</div>

					<div v-if="isOwner" :class="$style.tagEditor">
						<MkPortfolioTagInput
							ref="tagInput"
							v-model="draftAddTags"
							:recentTags="localRecentTags"
							compact
							:disabled="saving"
						/>
						<MkButton
							v-if="draftAddTags.length > 0 || tagInput?.hasDraft"
							primary
							small
							:disabled="saving"
							@click="commitAddTags"
						>
							{{ i18n.ts.add }}
						</MkButton>
					</div>
				</div>

				<!-- Direct Reactions (when linked to a Note) -->
				<div v-if="currentItem.note" :class="$style.section">
					<div :class="$style.sectionHeader">
						<span :class="$style.sectionLabel">{{ i18n.ts.reaction }}</span>
						<button
							v-if="$i"
							ref="reactBtnEl"
							type="button"
							class="_button"
							:class="$style.reactBtn"
							@click="openReactionPicker"
						>
							<i class="ti ti-plus"></i>
							<span>{{ i18n.ts._portfolio.addReaction }}</span>
						</button>
					</div>
					<MkReactionsViewer
						:noteId="currentItem.note.id"
						:reactions="currentItem.note.reactions"
						:reactionEmojis="currentItem.note.reactionEmojis"
						:myReaction="currentItem.note.myReaction"
						:myReactions="currentItem.note.myReactions"
						:allowsMultipleReactions="allowsMultipleReactionsOnNote(currentItem.note.user.host)"
					/>
				</div>

				<!-- Owner quick actions -->
				<div v-if="isOwner" :class="$style.ownerActions">
					<MkButton small :disabled="saving" @click="togglePin">
						<i :class="currentItem.isPinned ? 'ti ti-pinned-off' : 'ti ti-pin'"></i>
						{{ currentItem.isPinned ? i18n.ts._portfolio.unpinItem : i18n.ts._portfolio.pinItem }}
					</MkButton>
					<MkButton small danger :disabled="saving" @click="deleteCurrentItem">
						<i class="ti ti-trash"></i>
						{{ i18n.ts._portfolio.deleteItem }}
					</MkButton>
				</div>
			</div>

			<footer :class="$style.sidebarFooter">
				<span :class="$style.counter">{{ currentIndex + 1 }} / {{ localItems.length }}</span>
				<MkA v-if="currentItem.note" :to="notePage(currentItem.note)" :class="$style.noteLink" @click="close">
					{{ i18n.ts._portfolio.openOriginalNote }} <i class="ti ti-external-link"></i>
				</MkA>
			</footer>
		</aside>
	</div>
</MkModal>
</template>

<script lang="ts" setup>
import { computed, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue';
import * as Misskey from 'misskey-js';
import { notePage } from '@@/js/note.js';
import MkModal from '@/components/MkModal.vue';
import MkButton from '@/components/MkButton.vue';
import MkReactionsViewer from '@/components/MkReactionsViewer.vue';
import MkMediaEffectOverlay from '@/components/MkMediaEffectOverlay.vue';
import MkPortfolioTagInput from '@/components/MkPortfolioTagInput.vue';
import { i18n } from '@/i18n.js';
import { $i } from '@/i.js';
import { prefer } from '@/preferences.js';
import * as os from '@/os.js';
import { misskeyApi } from '@/utility/misskey-api.js';
import { reactionPicker } from '@/utility/reaction-picker.js';
import { allowsMultipleReactionsOnNote } from '@/utility/note-reaction-limit.js';
import { getDriveFileMediaEffect } from '@/utility/media-effect.js';
import { getStaticImageUrl } from '@/utility/media-proxy.js';
import {
	PORTFOLIO_RECENT_TAGS_LIMIT,
	getPortfolioImageSrc,
	mergeRecentPortfolioTags,
	normalizePortfolioTags,
	type PortfolioItem,
} from '@/utility/portfolio.js';

const props = defineProps<{
	user: Misskey.entities.UserDetailed;
	items: PortfolioItem[];
	initialItemId: string;
	isOwner: boolean;
	recentTags: string[];
}>();

const emit = defineEmits<{
	(ev: 'closed'): void;
	(ev: 'selectTag', tag: string): void;
	(ev: 'itemUpdated', item: PortfolioItem): void;
	(ev: 'itemDeleted', itemId: string): void;
}>();

const modal = useTemplateRef('modal');
const reactBtnEl = useTemplateRef('reactBtnEl');
const tagInput = useTemplateRef('tagInput');

const localItems = ref<PortfolioItem[]>([...props.items]);
const localRecentTags = ref<string[]>(normalizePortfolioTags(props.recentTags).slice(0, PORTFOLIO_RECENT_TAGS_LIMIT));
const currentId = ref(props.initialItemId);
const draftAddTags = ref<string[]>([]);
const saving = ref(false);

watch(() => props.items, (next) => {
	localItems.value = [...next];
});

watch(() => props.recentTags, (next) => {
	localRecentTags.value = normalizePortfolioTags(next).slice(0, PORTFOLIO_RECENT_TAGS_LIMIT);
});

const currentIndex = computed(() => {
	const idx = localItems.value.findIndex(item => item.id === currentId.value);
	return idx >= 0 ? idx : 0;
});

const currentItem = computed<PortfolioItem | null>(() => localItems.value[currentIndex.value] ?? null);

const siblingItems = computed(() => {
	const noteId = currentItem.value?.noteId;
	if (!noteId) return [];
	return localItems.value.filter(item => item.noteId === noteId);
});

const mediaEffect = computed(() => currentItem.value ? getDriveFileMediaEffect(currentItem.value.file) : null);

const resolvedImageUrl = computed(() => {
	if (!currentItem.value) return '';
	return getPortfolioImageSrc(currentItem.value.file, {
		raw: true,
		loadRawImages: prefer.s.loadRawImages,
		disableShowingAnimatedImages: prefer.s.disableShowingAnimatedImages,
		resolveStaticImageUrl: getStaticImageUrl,
	});
});

watch(currentId, () => {
	draftAddTags.value = [];
});

function close(): void {
	modal.value?.close();
}

function selectItemById(id: string): void {
	currentId.value = id;
}

function applyLocalUpdate(updated: PortfolioItem): void {
	localItems.value = localItems.value.map(item => item.id === updated.id ? updated : item);
	emit('itemUpdated', updated);
}

function navigate(delta: number): void {
	if (localItems.value.length <= 1) return;
	const nextIndex = (currentIndex.value + delta + localItems.value.length) % localItems.value.length;
	currentId.value = localItems.value[nextIndex].id;
}

function onClickTag(tag: string): void {
	emit('selectTag', tag);
	close();
}

async function commitAddTags(): Promise<void> {
	if (!currentItem.value || saving.value) return;
	const tagsToAdd = tagInput.value ? tagInput.value.flushTags() : [...draftAddTags.value];
	if (tagsToAdd.length === 0) return;
	saving.value = true;
	try {
		const res = await misskeyApi('i/portfolio/update-items', {
			itemIds: [currentItem.value.id],
			addTags: tagsToAdd,
		});
		if (res.items[0]) {
			applyLocalUpdate(res.items[0]);
		}
		localRecentTags.value = mergeRecentPortfolioTags(localRecentTags.value, tagsToAdd, PORTFOLIO_RECENT_TAGS_LIMIT);
		draftAddTags.value = [];
	} catch (err: any) {
		os.alert({ type: 'error', text: err?.message ?? String(err) });
	} finally {
		saving.value = false;
	}
}

async function removeTag(tag: string): Promise<void> {
	if (!currentItem.value || saving.value) return;
	saving.value = true;
	try {
		const res = await misskeyApi('i/portfolio/update-items', {
			itemIds: [currentItem.value.id],
			removeTags: [tag],
		});
		if (res.items[0]) {
			applyLocalUpdate(res.items[0]);
		}
	} catch (err: any) {
		os.alert({ type: 'error', text: err?.message ?? String(err) });
	} finally {
		saving.value = false;
	}
}

async function togglePin(): Promise<void> {
	if (!currentItem.value || saving.value) return;
	saving.value = true;
	try {
		const res = await misskeyApi('i/portfolio/update-items', {
			itemIds: [currentItem.value.id],
			isPinned: !currentItem.value.isPinned,
		});
		if (res.items[0]) {
			applyLocalUpdate(res.items[0]);
		}
	} catch (err: any) {
		const msg = err?.code === 'PORTFOLIO_PINNED_LIMIT_EXCEEDED'
			? i18n.ts._portfolio.pinnedLimitError
			: (err?.message ?? String(err));
		os.alert({ type: 'error', text: msg });
	} finally {
		saving.value = false;
	}
}

async function deleteCurrentItem(): Promise<void> {
	if (!currentItem.value || saving.value) return;
	const targetId = currentItem.value.id;
	const { canceled } = await os.confirm({
		type: 'warning',
		text: i18n.ts._portfolio.deleteSingleConfirm,
	});
	if (canceled) return;

	saving.value = true;
	try {
		await misskeyApi('i/portfolio/delete-items', {
			itemIds: [targetId],
		});
		emit('itemDeleted', targetId);
		close();
	} catch (err: any) {
		os.alert({ type: 'error', text: err?.message ?? String(err) });
	} finally {
		saving.value = false;
	}
}

function openReactionPicker(): void {
	const note = currentItem.value?.note;
	if (!note || !$i) return;
	reactionPicker.show(reactBtnEl.value ?? null, note, async (reaction) => {
		const target = currentItem.value;
		if (!target?.note) return;
		const existing = target.note.myReactions ?? (target.note.myReaction ? [target.note.myReaction] : []);
		const already = existing.includes(reaction);
		try {
			if (already) {
				await misskeyApi('notes/reactions/delete', { noteId: target.note.id, reaction });
			} else {
				await misskeyApi('notes/reactions/create', { noteId: target.note.id, reaction });
			}
			const refreshed = await misskeyApi('notes/show', { noteId: target.note.id });
			const reactionCount = Object.values(refreshed.reactions).reduce((acc, n) => acc + n, 0);
			applyLocalUpdate({
				...target,
				note: refreshed,
				reactionCount,
			});
		} catch (err: any) {
			os.alert({ type: 'error', text: err?.message ?? String(err) });
		}
	});
}

let touchStartX: number | null = null;
function onTouchStart(ev: TouchEvent): void {
	if (ev.touches.length === 1) {
		touchStartX = ev.touches[0].clientX;
	}
}
function onTouchEnd(ev: TouchEvent): void {
	if (touchStartX == null || ev.changedTouches.length !== 1) return;
	const dx = ev.changedTouches[0].clientX - touchStartX;
	touchStartX = null;
	if (Math.abs(dx) >= 60) {
		navigate(dx > 0 ? -1 : 1);
	}
}

function onKeydown(ev: KeyboardEvent): void {
	const tagName = (ev.target as HTMLElement | null)?.tagName;
	if (tagName === 'INPUT' || tagName === 'TEXTAREA') return;
	if (ev.key === 'ArrowLeft') {
		ev.preventDefault();
		navigate(-1);
	} else if (ev.key === 'ArrowRight') {
		ev.preventDefault();
		navigate(1);
	}
}

onMounted(() => {
	window.addEventListener('keydown', onKeydown);
});
onUnmounted(() => {
	window.removeEventListener('keydown', onKeydown);
});
</script>

<style lang="scss" module>
.dialog {
	margin: auto;
	box-sizing: border-box;
	display: flex;
	width: min(1160px, calc(100vw - 64px));
	height: min(840px, calc(100vh - 64px));
	height: min(840px, calc(100dvh - 64px));
	max-width: 100%;
	max-height: 100%;
	background: var(--MI_THEME-panel);
	border-radius: 16px;
	border: solid 1px rgba(255, 255, 255, 0.08);
	overflow: hidden;
	box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55);

	@media (max-width: 820px) {
		flex-direction: column;
		width: calc(100vw - 64px);
		height: calc(100vh - 64px);
		height: calc(100dvh - 64px);
		border-radius: 14px;
	}

	@media (max-width: 500px) {
		width: calc(100vw - 32px);
		height: calc(100vh - 32px);
		height: calc(100dvh - 32px);
	}
}

.stage {
	position: relative;
	box-sizing: border-box;
	flex: 1 1 auto;
	min-width: 0;
	min-height: 0;
	background: radial-gradient(circle at 50% 45%, #1c1f29 0%, #0b0d12 100%);
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 20px;
	overflow: hidden;

	@media (max-width: 820px) {
		flex: 0 0 46%;
		height: 46%;
		min-height: 220px;
		max-height: 52%;
		width: 100%;
		padding: 10px;
	}
}

.stageViewport {
	width: 100%;
	height: 100%;
	min-width: 0;
	min-height: 0;
	display: flex;
	align-items: center;
	justify-content: center;
	container-type: size;
}

.mediaWrapper {
	position: relative;
	max-width: 100%;
	max-height: 100%;
	min-width: 0;
	min-height: 0;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	border-radius: 8px;
	overflow: hidden;
	box-shadow: 0 18px 48px rgba(0, 0, 0, 0.6);
}

.media {
	display: block;
	width: auto;
	height: auto;
	max-width: 100%;
	max-height: 100%;
	max-width: 100cqw;
	max-height: 100cqh;
	object-fit: contain;
}

.effectOverlay {
	position: absolute;
	inset: 0;
	pointer-events: none;
}

.navBtn {
	position: absolute;
	top: 50%;
	transform: translateY(-50%);
	z-index: 2;
	width: 42px;
	height: 42px;
	border-radius: 999px;
	background: rgba(15, 18, 26, 0.55);
	backdrop-filter: blur(10px);
	border: solid 1px rgba(255, 255, 255, 0.16);
	color: #fff;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 1.2em;
	transition: background 0.18s ease, transform 0.18s ease;

	&:hover {
		background: rgba(255, 255, 255, 0.18);
		transform: translateY(-50%) scale(1.06);
	}

	@media (max-width: 820px) {
		width: 34px;
		height: 34px;
		font-size: 1.05em;
	}
}

.navPrev {
	left: 14px;

	@media (max-width: 820px) {
		left: 8px;
	}
}

.navNext {
	right: 14px;

	@media (max-width: 820px) {
		right: 8px;
	}
}

.stageCounter {
	position: absolute;
	bottom: 14px;
	left: 50%;
	transform: translateX(-50%);
	padding: 4px 12px;
	border-radius: 999px;
	background: rgba(15, 18, 26, 0.65);
	backdrop-filter: blur(10px);
	border: solid 1px rgba(255, 255, 255, 0.12);
	color: rgba(255, 255, 255, 0.9);
	font-size: 0.78em;
	letter-spacing: 0.06em;
	pointer-events: none;

	@media (max-width: 820px) {
		bottom: 8px;
		padding: 2px 10px;
		font-size: 0.74em;
	}
}

.mobileCloseBtn {
	display: none;
	position: absolute;
	top: 10px;
	right: 10px;
	z-index: 2;
	width: 34px;
	height: 34px;
	border-radius: 999px;
	background: rgba(15, 18, 26, 0.68);
	backdrop-filter: blur(8px);
	border: solid 1px rgba(255, 255, 255, 0.16);
	color: #fff;
	align-items: center;
	justify-content: center;

	@media (max-width: 820px) {
		display: flex;
	}
}

.sidebar {
	width: 356px;
	flex-shrink: 0;
	display: flex;
	flex-direction: column;
	border-left: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-panel);

	@media (max-width: 820px) {
		width: 100%;
		border-left: none;
		border-top: solid 1px var(--MI_THEME-divider);
		flex: 1 1 0%;
		min-height: 0;
	}
}

.sidebarHeader {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 14px 16px;
	border-bottom: solid 1px var(--MI_THEME-divider);
}

.authorInfo {
	display: flex;
	align-items: center;
	gap: 10px;
	min-width: 0;
}

.avatar {
	width: 38px;
	height: 38px;
	flex-shrink: 0;
}

.authorText {
	min-width: 0;
}

.authorName {
	font-weight: 700;
	font-size: 0.95em;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.dateText {
	font-size: 0.78em;
	opacity: 0.68;
}

.closeBtn {
	width: 32px;
	height: 32px;
	border-radius: 999px;
	display: flex;
	align-items: center;
	justify-content: center;

	&:hover {
		background: var(--MI_THEME-X5);
	}

	@media (max-width: 820px) {
		display: none;
	}
}

.sidebarBody {
	flex: 1 1 auto;
	overflow-y: auto;
	padding: 16px;
	display: flex;
	flex-direction: column;
	gap: 16px;
}

.cwBanner {
	display: flex;
	align-items: center;
	gap: 6px;
	padding: 8px 12px;
	border-radius: 10px;
	background: var(--MI_THEME-X4);
	color: var(--MI_THEME-warn);
	font-size: 0.85em;
	font-weight: 600;
}

.noteText {
	font-size: 0.92em;
	line-height: 1.65;
	word-break: break-word;
	white-space: pre-wrap;
}

.mutedText {
	font-size: 0.84em;
	opacity: 0.65;
}

.section {
	display: flex;
	flex-direction: column;
	gap: 8px;
	padding-top: 12px;
	border-top: solid 1px var(--MI_THEME-divider);
}

.sectionHeader {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
}

.sectionLabel {
	font-size: 0.78em;
	font-weight: 700;
	letter-spacing: 0.06em;
	text-transform: uppercase;
	opacity: 0.68;
}

.siblings {
	display: flex;
	flex-wrap: wrap;
	gap: 6px;
}

.siblingThumb {
	width: 50px;
	height: 50px;
	border-radius: 8px;
	overflow: hidden;
	border: solid 2px transparent;
	padding: 0;
	transition: transform 0.15s ease, border-color 0.15s ease;

	> img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}

	&:hover {
		transform: translateY(-1px);
	}

	&.siblingActive {
		border-color: var(--MI_THEME-accent);
	}
}

.tagList {
	display: flex;
	flex-wrap: wrap;
	gap: 6px;
}

.tagChip {
	display: inline-flex;
	align-items: center;
	gap: 3px;
	padding: 4px 10px;
	border-radius: 999px;
	background: var(--MI_THEME-accentedBg);
	font-size: 0.84em;
}

.tagSelectBtn {
	padding: 0;
	color: var(--MI_THEME-accent);
	font-weight: 600;

	&:hover {
		text-decoration: underline;
	}
}

.tagDeleteBtn {
	padding: 0 2px;
	opacity: 0.65;

	&:hover {
		opacity: 1;
		color: var(--MI_THEME-error);
	}
}

.tagEditor {
	display: flex;
	flex-direction: column;
	gap: 6px;
	margin-top: 4px;
}

.reactBtn {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	padding: 4px 10px;
	border-radius: 999px;
	background: var(--MI_THEME-X4);
	font-size: 0.8em;
	font-weight: 600;

	&:hover {
		background: var(--MI_THEME-X5);
	}
}

.ownerActions {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
	padding-top: 12px;
	border-top: solid 1px var(--MI_THEME-divider);
}

.sidebarFooter {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 12px 16px;
	border-top: solid 1px var(--MI_THEME-divider);
	font-size: 0.84em;
}

.counter {
	opacity: 0.68;
	font-variant-numeric: tabular-nums;
}

.noteLink {
	color: var(--MI_THEME-link);
	font-weight: 600;
	display: inline-flex;
	align-items: center;
	gap: 4px;
}
</style>
