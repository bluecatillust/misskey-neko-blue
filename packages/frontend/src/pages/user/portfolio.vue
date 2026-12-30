<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<div class="_spacer" style="--MI_SPACER-w: 1180px;">
	<div :class="$style.root">
		<!-- Disabled state -->
		<div v-if="!isPortfolioEnabled" class="_panel" :class="$style.disabledPanel">
			<template v-if="isOwner">
				<div :class="$style.disabledIcon"><i class="ti ti-layout-grid"></i></div>
				<h2 :class="$style.disabledTitle">{{ i18n.ts._portfolio.disabledOwnerTitle }}</h2>
				<p :class="$style.disabledDesc">{{ i18n.ts._portfolio.disabledOwnerDescription }}</p>
				<div :class="$style.disabledActions">
					<MkButton primary rounded :disabled="enabling" @click="enablePortfolio(false)">
						{{ i18n.ts._portfolio.enableNow }}
					</MkButton>
					<MkButton rounded :disabled="enabling" @click="enablePortfolio(true)">
						{{ i18n.ts._portfolio.enableAndImport }}
					</MkButton>
				</div>
			</template>
			<template v-else>
				<p :class="$style.disabledDesc">{{ i18n.ts._portfolio.disabledVisitor }}</p>
			</template>
		</div>

		<!-- Active Portfolio -->
		<template v-else>
			<div class="_panel" :class="$style.controlsPanel">
				<div :class="$style.controlsRow">
					<div :class="$style.controlsLeft">
						<select v-model="sort" :class="$style.select">
							<option value="newest">{{ i18n.ts._portfolio.sortNewest }}</option>
							<option value="oldest">{{ i18n.ts._portfolio.sortOldest }}</option>
							<option value="reactions">{{ i18n.ts._portfolio.sortReactions }}</option>
						</select>

						<div :class="$style.segmented">
							<button
								type="button"
								class="_button"
								:class="[$style.segBtn, { [$style.segActive]: layout === 'masonry' }]"
								@click="layout = 'masonry'"
							>
								<i class="ti ti-layout-collage"></i> {{ i18n.ts._portfolio.layoutMasonry }}
							</button>
							<button
								type="button"
								class="_button"
								:class="[$style.segBtn, { [$style.segActive]: layout === 'square' }]"
								@click="layout = 'square'"
							>
								<i class="ti ti-layout-grid"></i> {{ i18n.ts._portfolio.layoutSquare }}
							</button>
						</div>

						<label :class="$style.toggleLabel">
							<input v-model="revealAllSensitive" type="checkbox"/>
							<span>{{ i18n.ts._portfolio.revealAllSensitive }}</span>
						</label>

						<label v-if="isOwner" :class="$style.toggleLabel">
							<input v-model="showHidden" type="checkbox"/>
							<span>{{ i18n.ts._portfolio.showHiddenItems }}</span>
						</label>
					</div>

					<div :class="$style.controlsRight">
						<MkButton small @click="copyShareUrl">
							<i class="ti ti-link"></i> {{ i18n.ts._portfolio.copyShareUrl }}
						</MkButton>
						<MkButton v-if="isOwner" small @click="addFromDrive">
							<i class="ti ti-cloud-plus"></i> {{ i18n.ts._portfolio.addFromDrive }}
						</MkButton>
						<MkButton v-if="isOwner" small :primary="manageMode" @click="toggleManageMode">
							<i :class="manageMode ? 'ti ti-check' : 'ti ti-settings'"></i>
							{{ manageMode ? i18n.ts._portfolio.manageDone : i18n.ts._portfolio.manageMode }}
						</MkButton>
					</div>
				</div>

				<!-- Tag filter bar (multi-tag AND) -->
				<div v-if="tags.length > 0 || selectedTags.length > 0" :class="$style.tagBar">
					<button
						type="button"
						class="_button"
						:class="[$style.tagPill, { [$style.tagPillActive]: selectedTags.length === 0 }]"
						@click="clearFilterTags"
					>
						{{ i18n.ts._portfolio.allTags }} ({{ totalUnfilteredCount }})
					</button>
					<button
						v-for="t in tags"
						:key="t.tag"
						type="button"
						class="_button"
						:class="[$style.tagPill, { [$style.tagPillActive]: isTagSelected(t.tag) }]"
						@click="toggleFilterTag(t.tag)"
					>
						#{{ t.tag }} ({{ t.count }})
					</button>
				</div>
			</div>

			<MkLoading v-if="loading && items.length === 0"/>

			<template v-else>
				<!-- Pinned works -->
				<section v-if="pinnedItems.length > 0" :class="$style.section">
					<h3 :class="$style.sectionTitle">
						<i class="ti ti-pin"></i>
						<span>{{ i18n.ts._portfolio.pinnedSection }}</span>
						<span :class="$style.countBadge">{{ pinnedItems.length }}</span>
					</h3>
					<div :class="$style.squareGrid">
						<div
							v-for="item in pinnedItems"
							:key="'pin:' + item.id"
							:class="[$style.card, $style.squareCard, { [$style.cardSelected]: selectedIds.has(item.id) }]"
							@click="onCardClick(item)"
						>
							<div :class="$style.cardMedia">
								<MkImgWithBlurhash
									v-if="isMasked(item) && item.file.blurhash"
									:hash="item.file.blurhash"
									:src="null"
									:forceBlurhash="true"
									:cover="true"
									:class="$style.thumbImg"
								/>
								<img
									v-else
									:src="getCardSrc(item)"
									:alt="item.file.comment || item.file.name"
									loading="lazy"
									:class="[$style.thumbImg, { [$style.blurred]: isMasked(item) }]"
								/>
								<MkMediaEffectOverlay
									v-if="!isMasked(item) && getMediaEffect(item) != null"
									:class="$style.effectOverlay"
									:effect="getMediaEffect(item)!"
									mode="timeline"
									:active="!prefer.s.disableShowingAnimatedImages"
								/>
								<div v-if="isMasked(item)" :class="$style.maskOverlay">
									<div :class="$style.maskInner">
										<i class="ti ti-eye-exclamation"></i>
										<div :class="$style.maskTitle">{{ item.note?.cw || i18n.ts._portfolio.sensitiveLabel }}</div>
										<div :class="$style.maskSub">{{ i18n.ts._portfolio.clickToShow }}</div>
									</div>
								</div>
								<div :class="$style.topLeftBadges">
									<span :class="$style.badge"><i class="ti ti-pin"></i></span>
									<span v-if="!isMasked(item) && item.file.isSensitive" :class="$style.badge">NSFW</span>
									<span v-else-if="!isMasked(item) && item.note?.cw" :class="$style.badge">CW</span>
								</div>
								<div :class="$style.topRightBadges">
									<span v-if="item.file.type.startsWith('video/')" :class="$style.badge"><i class="ti ti-player-play"></i></span>
									<span v-if="manageMode" :class="[$style.checkboxBadge, { [$style.checkboxChecked]: selectedIds.has(item.id) }]">
										<i v-if="selectedIds.has(item.id)" class="ti ti-check"></i>
									</span>
								</div>
								<div v-if="!isMasked(item)" :class="$style.hoverFooter">
									<div v-if="item.tags.length > 0" :class="$style.hoverTags">
										<span v-for="tg in item.tags.slice(0, 3)" :key="tg" :class="$style.hoverTag">#{{ tg }}</span>
									</div>
									<div :class="$style.hoverMeta">
										<span v-if="item.noteId != null"><i class="ti ti-mood-happy"></i> {{ item.reactionCount }}</span>
										<MkTime :time="item.sortDate"/>
									</div>
								</div>
							</div>
						</div>
					</div>
				</section>

				<!-- Main Grid -->
				<section :class="$style.section">
					<h3 :class="$style.sectionTitle">
						<i class="ti ti-photo"></i>
						<span>{{ i18n.ts._portfolio.allItemsSection }}</span>
						<span :class="$style.countBadge">{{ totalCount }}</span>
					</h3>

					<div v-if="items.length === 0" class="_panel" :class="$style.emptyPanel">
						{{ selectedTags.length > 0 ? i18n.ts._portfolio.emptyFiltered : i18n.ts._portfolio.empty }}
					</div>

					<div v-else :class="layout === 'masonry' ? $style.masonryGrid : $style.squareGrid">
						<div
							v-for="item in items"
							:key="item.id"
							:class="[
								$style.card,
								layout === 'masonry' ? $style.masonryCard : $style.squareCard,
								{ [$style.cardSelected]: selectedIds.has(item.id) },
							]"
							@click="onCardClick(item)"
						>
							<div :class="$style.cardMedia" :style="layout === 'masonry' ? getAspectStyle(item) : undefined">
								<MkImgWithBlurhash
									v-if="isMasked(item) && item.file.blurhash"
									:hash="item.file.blurhash"
									:src="null"
									:forceBlurhash="true"
									:cover="true"
									:class="$style.thumbImg"
								/>
								<img
									v-else
									:src="getCardSrc(item)"
									:alt="item.file.comment || item.file.name"
									loading="lazy"
									:class="[$style.thumbImg, { [$style.blurred]: isMasked(item) }]"
								/>
								<MkMediaEffectOverlay
									v-if="!isMasked(item) && getMediaEffect(item) != null"
									:class="$style.effectOverlay"
									:effect="getMediaEffect(item)!"
									mode="timeline"
									:active="!prefer.s.disableShowingAnimatedImages"
								/>
								<div v-if="isMasked(item)" :class="$style.maskOverlay">
									<div :class="$style.maskInner">
										<i class="ti ti-eye-exclamation"></i>
										<div :class="$style.maskTitle">{{ item.note?.cw || i18n.ts._portfolio.sensitiveLabel }}</div>
										<div :class="$style.maskSub">{{ i18n.ts._portfolio.clickToShow }}</div>
									</div>
								</div>
								<div :class="$style.topLeftBadges">
									<span v-if="item.isPinned" :class="$style.badge"><i class="ti ti-pin"></i></span>
									<span v-if="item.isHidden" :class="[$style.badge, $style.hiddenBadge]">{{ i18n.ts._portfolio.hiddenBadge }}</span>
									<span v-if="!isMasked(item) && item.file.isSensitive" :class="$style.badge">NSFW</span>
									<span v-else-if="!isMasked(item) && item.note?.cw" :class="$style.badge">CW</span>
								</div>
								<div :class="$style.topRightBadges">
									<span v-if="item.file.type.startsWith('video/')" :class="$style.badge"><i class="ti ti-player-play"></i></span>
									<span v-if="manageMode" :class="[$style.checkboxBadge, { [$style.checkboxChecked]: selectedIds.has(item.id) }]">
										<i v-if="selectedIds.has(item.id)" class="ti ti-check"></i>
									</span>
								</div>
								<div v-if="!isMasked(item)" :class="$style.hoverFooter">
									<div v-if="item.tags.length > 0" :class="$style.hoverTags">
										<span v-for="tg in item.tags.slice(0, 3)" :key="tg" :class="$style.hoverTag">#{{ tg }}</span>
									</div>
									<div :class="$style.hoverMeta">
										<span v-if="item.noteId != null"><i class="ti ti-mood-happy"></i> {{ item.reactionCount }}</span>
										<MkTime :time="item.sortDate"/>
									</div>
								</div>
							</div>
						</div>
					</div>

					<div v-if="hasMore" :class="$style.loadMoreWrap">
						<MkButton rounded :disabled="loadingMore" @click="loadMore">
							{{ i18n.ts._portfolio.loadMore }}
						</MkButton>
					</div>
				</section>
			</template>

			<!-- Manage Mode Action Bar -->
			<div v-if="manageMode && isOwner" :class="$style.manageBar">
				<div :class="$style.manageBarInner">
					<div :class="$style.manageBarLeft">
						<strong>{{ i18n.tsx._portfolio.selectedCount({ count: selectedIds.size }) }}</strong>
						<MkButton small @click="selectAllLoaded">{{ i18n.ts._portfolio.selectAll }}</MkButton>
						<MkButton small @click="clearSelection">{{ i18n.ts._portfolio.clearSelection }}</MkButton>
					</div>
					<div :class="$style.manageBarRight">
						<MkButton small primary :disabled="selectedIds.size === 0 || bulkBusy" @click="openBulkTagDialog('add')">
							<i class="ti ti-tag-plus"></i> {{ i18n.ts._portfolio.bulkAddTag }}
						</MkButton>
						<MkButton small :disabled="selectedIds.size === 0 || bulkBusy" @click="openBulkTagDialog('remove')">
							<i class="ti ti-tag-off"></i> {{ i18n.ts._portfolio.bulkRemoveTag }}
						</MkButton>
						<MkButton small :disabled="selectedIds.size === 0 || bulkBusy" @click="bulkUpdate({ isPinned: true })">
							<i class="ti ti-pin"></i> {{ i18n.ts._portfolio.bulkPin }}
						</MkButton>
						<MkButton small :disabled="selectedIds.size === 0 || bulkBusy" @click="bulkUpdate({ isPinned: false })">
							<i class="ti ti-pinned-off"></i> {{ i18n.ts._portfolio.bulkUnpin }}
						</MkButton>
						<MkButton small :disabled="selectedIds.size === 0 || bulkBusy" @click="bulkUpdate({ isHidden: true })">
							<i class="ti ti-eye-off"></i> {{ i18n.ts._portfolio.bulkHide }}
						</MkButton>
						<MkButton small :disabled="selectedIds.size === 0 || bulkBusy" @click="bulkUpdate({ isHidden: false })">
							<i class="ti ti-eye"></i> {{ i18n.ts._portfolio.bulkShow }}
						</MkButton>
					</div>
				</div>
			</div>
		</template>
	</div>
</div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref, watch } from 'vue';
import * as Misskey from 'misskey-js';
import MkButton from '@/components/MkButton.vue';
import MkImgWithBlurhash from '@/components/MkImgWithBlurhash.vue';
import MkMediaEffectOverlay from '@/components/MkMediaEffectOverlay.vue';
import { i18n } from '@/i18n.js';
import { $i } from '@/i.js';
import { prefer } from '@/preferences.js';
import * as os from '@/os.js';
import { misskeyApi } from '@/utility/misskey-api.js';
import { chooseDriveFile } from '@/utility/drive.js';
import { copyToClipboard } from '@/utility/copy-to-clipboard.js';
import { updateCurrentAccount } from '@/accounts.js';
import { getDriveFileMediaEffect } from '@/utility/media-effect.js';
import { getStaticImageUrl } from '@/utility/media-proxy.js';
import {
	buildPortfolioShareUrl,
	getPortfolioImageSrc,
	isPortfolioItemMasked,
	isPortfolioMediaFile,
	parsePortfolioTagsFromSearch,
	type PortfolioItem,
	type PortfolioLayout,
	type PortfolioSort,
	type PortfolioTagSummary,
} from '@/utility/portfolio.js';

const PAGE_LIMIT = 36;

const props = defineProps<{
	user: Misskey.entities.UserDetailed;
}>();

const emit = defineEmits<{
	(ev: 'refreshUser'): void;
}>();

const isOwner = computed(() => $i != null && $i.id === props.user.id && props.user.host == null);
const localPortfolioEnabled = ref<boolean | null>(null);
const isPortfolioEnabled = computed(() => localPortfolioEnabled.value ?? Boolean(props.user.portfolioEnabled));

const sort = ref<PortfolioSort>('newest');
const layout = ref<PortfolioLayout>('masonry');
const revealAllSensitive = ref(false);
const showHidden = ref(false);
const manageMode = ref(false);

const selectedTags = ref<string[]>(parsePortfolioTagsFromSearch(window.location.search));
const tags = ref<PortfolioTagSummary[]>([]);
const recentTags = ref<string[]>([]);
const pinnedItems = ref<PortfolioItem[]>([]);
const items = ref<PortfolioItem[]>([]);
const totalCount = ref(0);
const totalUnfilteredCount = ref(0);

const revealedIds = ref<Set<string>>(new Set());
const selectedIds = ref<Set<string>>(new Set());

const loading = ref(false);
const loadingMore = ref(false);
const enabling = ref(false);
const bulkBusy = ref(false);

const hasMore = computed(() => items.value.length < totalCount.value);

function isTagSelected(tag: string): boolean {
	const key = tag.toLowerCase();
	return selectedTags.value.some(t => t.toLowerCase() === key);
}

function isMasked(item: PortfolioItem): boolean {
	return isPortfolioItemMasked(item, revealAllSensitive.value, revealedIds.value, item.id);
}

function getCardSrc(item: PortfolioItem): string {
	if (item.file.type.startsWith('video/')) {
		return item.file.thumbnailUrl ?? item.file.url;
	}
	return getPortfolioImageSrc(item.file, {
		loadRawImages: prefer.s.loadRawImages,
		disableShowingAnimatedImages: prefer.s.disableShowingAnimatedImages,
		resolveStaticImageUrl: getStaticImageUrl,
	});
}

function getMediaEffect(item: PortfolioItem) {
	return getDriveFileMediaEffect(item.file);
}

function getAspectStyle(item: PortfolioItem): Record<string, string> | undefined {
	const w = item.file.properties?.width;
	const h = item.file.properties?.height;
	if (w && h && w > 0 && h > 0) {
		const clampedRatio = Math.min(Math.max(w / h, 0.5), 2.2);
		return { aspectRatio: `${clampedRatio}` };
	}
	return { aspectRatio: '1 / 1' };
}

function syncUrlWithTags(): void {
	if (!window.location.pathname.endsWith('/portfolio')) return;
	const nextUrl = buildPortfolioShareUrl(window.location.origin, props.user.username, selectedTags.value);
	const parsed = new URL(nextUrl);
	window.history.replaceState(window.history.state, '', `${parsed.pathname}${parsed.search}`);
}

async function fetchRecentTags(): Promise<void> {
	if (!isOwner.value) return;
	try {
		recentTags.value = await misskeyApi('i/portfolio/recent-tags', { limit: 5 });
	} catch {
		// ignore
	}
}

async function fetchAll(reset = true): Promise<void> {
	if (!isPortfolioEnabled.value) return;
	if (reset) {
		loading.value = true;
	} else {
		loadingMore.value = true;
	}

	const includeHiddenFlag = isOwner.value && (showHidden.value || manageMode.value);

	try {
		if (reset) {
			const [mainRes, pinnedRes, tagRes] = await Promise.all([
				misskeyApi('users/portfolio/items', {
					userId: props.user.id,
					tags: selectedTags.value.length > 0 ? selectedTags.value : undefined,
					sort: sort.value,
					includeHidden: includeHiddenFlag,
					limit: PAGE_LIMIT,
					offset: 0,
				}),
				misskeyApi('users/portfolio/items', {
					userId: props.user.id,
					tags: selectedTags.value.length > 0 ? selectedTags.value : undefined,
					pinnedOnly: true,
					includeHidden: false,
					limit: 8,
					offset: 0,
				}),
				misskeyApi('users/portfolio/tags', {
					userId: props.user.id,
					includeHidden: includeHiddenFlag,
				}),
			]);

			items.value = mainRes.items;
			totalCount.value = mainRes.totalCount;
			pinnedItems.value = pinnedRes.items;
			tags.value = tagRes;
			if (selectedTags.value.length === 0) {
				totalUnfilteredCount.value = mainRes.totalCount;
			}
		} else {
			const moreRes = await misskeyApi('users/portfolio/items', {
				userId: props.user.id,
				tags: selectedTags.value.length > 0 ? selectedTags.value : undefined,
				sort: sort.value,
				includeHidden: includeHiddenFlag,
				limit: PAGE_LIMIT,
				offset: items.value.length,
			});
			const existingIds = new Set(items.value.map(i => i.id));
			items.value = [...items.value, ...moreRes.items.filter(i => !existingIds.has(i.id))];
			totalCount.value = moreRes.totalCount;
		}
	} finally {
		loading.value = false;
		loadingMore.value = false;
	}
}

async function loadMore(): Promise<void> {
	if (!hasMore.value || loadingMore.value) return;
	await fetchAll(false);
}

function toggleFilterTag(tag: string): void {
	const key = tag.toLowerCase();
	if (isTagSelected(tag)) {
		selectedTags.value = selectedTags.value.filter(t => t.toLowerCase() !== key);
	} else {
		selectedTags.value = [...selectedTags.value, tag];
	}
	syncUrlWithTags();
	void fetchAll(true);
}

function clearFilterTags(): void {
	if (selectedTags.value.length === 0) return;
	selectedTags.value = [];
	syncUrlWithTags();
	void fetchAll(true);
}

function toggleManageMode(): void {
	manageMode.value = !manageMode.value;
	if (!manageMode.value) {
		selectedIds.value = new Set();
	}
	void fetchAll(true);
}

function selectAllLoaded(): void {
	selectedIds.value = new Set(items.value.map(i => i.id));
}

function clearSelection(): void {
	selectedIds.value = new Set();
}

function copyShareUrl(): void {
	const shareUrl = buildPortfolioShareUrl(window.location.origin, props.user.username, selectedTags.value);
	copyToClipboard(shareUrl);
	os.success();
}

function onCardClick(item: PortfolioItem): void {
	if (manageMode.value && isOwner.value) {
		const next = new Set(selectedIds.value);
		if (next.has(item.id)) next.delete(item.id);
		else next.add(item.id);
		selectedIds.value = next;
		return;
	}

	if (isMasked(item)) {
		const next = new Set(revealedIds.value);
		next.add(item.id);
		revealedIds.value = next;
		return;
	}

	void openDetailModal(item);
}

async function openDetailModal(item: PortfolioItem): Promise<void> {
	const modalItems = items.value.some(i => i.id === item.id)
		? items.value
		: [item, ...items.value];

	const { dispose } = await os.popupAsyncWithDialog(
		import('@/components/MkPortfolioDetailModal.vue').then(x => x.default),
		{
			user: props.user,
			items: modalItems,
			initialItemId: item.id,
			isOwner: isOwner.value,
			recentTags: recentTags.value,
		},
		{
			selectTag: (tag: string) => {
				selectedTags.value = [tag];
				syncUrlWithTags();
				void fetchAll(true);
			},
			itemUpdated: (updated: PortfolioItem) => {
				items.value = items.value.map(i => i.id === updated.id ? updated : i);
				pinnedItems.value = pinnedItems.value.map(i => i.id === updated.id ? updated : i);
				void fetchRecentTags();
				void fetchAll(true);
			},
			closed: () => dispose(),
		},
	);
}

async function addFromDrive(): Promise<void> {
	if (!isOwner.value) return;
	const chosen = await chooseDriveFile({ multiple: true });
	const mediaFiles = chosen.filter(f => isPortfolioMediaFile(f));
	if (mediaFiles.length === 0) {
		if (chosen.length > 0) {
			os.alert({ type: 'warning', text: i18n.ts._portfolio.addFromDriveNoMedia });
		}
		return;
	}

	await fetchRecentTags();
	const { dispose } = await os.popupAsyncWithDialog(
		import('@/components/MkPortfolioTagDialog.vue').then(x => x.default),
		{
			title: i18n.ts._portfolio.addFromDriveDialogTitle,
			caption: i18n.ts._portfolio.addFromDriveDialogCaption,
			recentTags: recentTags.value,
		},
		{
			done: async (tagsToAdd: string[]) => {
				try {
					const res = await os.apiWithDialog('i/portfolio/add-files', {
						fileIds: mediaFiles.map(f => f.id),
						tags: tagsToAdd.length > 0 ? tagsToAdd : undefined,
					});
					os.alert({
						type: 'info',
						text: i18n.tsx._portfolio.addFromDriveResult({ added: res.added, updated: res.updated }),
					});
					await Promise.all([fetchRecentTags(), fetchAll(true)]);
				} catch {
					// apiWithDialog handles error
				}
			},
			closed: () => dispose(),
		},
	);
}

async function openBulkTagDialog(mode: 'add' | 'remove'): Promise<void> {
	if (selectedIds.value.size === 0) return;
	await fetchRecentTags();
	const { dispose } = await os.popupAsyncWithDialog(
		import('@/components/MkPortfolioTagDialog.vue').then(x => x.default),
		{
			title: mode === 'add' ? i18n.ts._portfolio.bulkAddTag : i18n.ts._portfolio.bulkRemoveTag,
			recentTags: recentTags.value,
		},
		{
			done: async (chosenTags: string[]) => {
				if (chosenTags.length === 0) return;
				await bulkUpdate(mode === 'add' ? { addTags: chosenTags } : { removeTags: chosenTags });
			},
			closed: () => dispose(),
		},
	);
}

async function bulkUpdate(patch: {
	isHidden?: boolean;
	isPinned?: boolean;
	addTags?: string[];
	removeTags?: string[];
}): Promise<void> {
	if (selectedIds.value.size === 0 || bulkBusy.value) return;
	bulkBusy.value = true;
	try {
		await misskeyApi('i/portfolio/update-items', {
			itemIds: Array.from(selectedIds.value),
			...patch,
		});
		os.success();
		await Promise.all([fetchRecentTags(), fetchAll(true)]);
	} catch (err: any) {
		const msg = err?.code === 'PORTFOLIO_PINNED_LIMIT_EXCEEDED'
			? i18n.ts._portfolio.pinnedLimitError
			: (err?.message ?? String(err));
		os.alert({ type: 'error', text: msg });
	} finally {
		bulkBusy.value = false;
	}
}

async function enablePortfolio(withImport: boolean): Promise<void> {
	if (!isOwner.value || enabling.value) return;
	enabling.value = true;
	try {
		const updatedMe = await os.apiWithDialog('i/update', {
			portfolioEnabled: true,
		});
		updateCurrentAccount({
			portfolioEnabled: updatedMe.portfolioEnabled,
		});
		localPortfolioEnabled.value = true;

		if (withImport) {
			const res = await os.apiWithDialog('i/portfolio/import', {
				limit: 500,
			});
			os.alert({
				type: 'info',
				text: i18n.tsx._portfolio.importResult({
					imported: res.imported,
					skipped: res.skippedExisting,
					scanned: res.scannedNotes,
				}),
			});
		}

		emit('refreshUser');
		await Promise.all([fetchRecentTags(), fetchAll(true)]);
	} finally {
		enabling.value = false;
	}
}

watch([sort, showHidden], () => {
	void fetchAll(true);
});

watch(() => props.user.id, () => {
	localPortfolioEnabled.value = null;
	revealedIds.value = new Set();
	selectedIds.value = new Set();
	manageMode.value = false;
	selectedTags.value = parsePortfolioTagsFromSearch(window.location.search);
	void Promise.all([fetchRecentTags(), fetchAll(true)]);
});

onMounted(() => {
	void Promise.all([fetchRecentTags(), fetchAll(true)]);
});
</script>

<style lang="scss" module>
.root {
	display: flex;
	flex-direction: column;
	gap: 16px;
	padding-bottom: 72px;
}

.disabledPanel {
	padding: 36px 20px;
	text-align: center;
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 12px;
}

.disabledIcon {
	font-size: 2.2em;
	color: var(--MI_THEME-accent);
}

.disabledTitle {
	margin: 0;
	font-size: 1.15em;
}

.disabledDesc {
	margin: 0;
	max-width: 520px;
	font-size: 0.92em;
	line-height: 1.6;
	opacity: 0.8;
}

.disabledActions {
	display: flex;
	flex-wrap: wrap;
	justify-content: center;
	gap: 10px;
	margin-top: 4px;
}

.controlsPanel {
	padding: 12px;
	display: flex;
	flex-direction: column;
	gap: 10px;
}

.controlsRow {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 10px;
}

.controlsLeft,
.controlsRight {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px;
}

.select {
	padding: 6px 10px;
	border-radius: var(--MI-radius-sm);
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	color: var(--MI_THEME-fg);
	font-size: 0.88em;
}

.segmented {
	display: inline-flex;
	padding: 2px;
	border-radius: var(--MI-radius-sm);
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
}

.segBtn {
	padding: 4px 10px;
	border-radius: calc(var(--MI-radius-sm) - 2px);
	font-size: 0.85em;
	display: inline-flex;
	align-items: center;
	gap: 4px;

	&.segActive {
		background: var(--MI_THEME-accent);
		color: var(--MI_THEME-fgOnAccent);
	}
}

.toggleLabel {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	padding: 5px 10px;
	border-radius: var(--MI-radius-sm);
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	font-size: 0.85em;
	cursor: pointer;
	user-select: none;
}

.tagBar {
	display: flex;
	flex-wrap: nowrap;
	overflow-x: auto;
	gap: 6px;
	padding-top: 8px;
	border-top: solid 1px var(--MI_THEME-divider);
}

.tagPill {
	padding: 4px 11px;
	border-radius: 999px;
	font-size: 0.84em;
	white-space: nowrap;
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);

	&:hover {
		border-color: var(--MI_THEME-accent);
	}

	&.tagPillActive {
		background: var(--MI_THEME-accent);
		border-color: var(--MI_THEME-accent);
		color: var(--MI_THEME-fgOnAccent);
	}
}

.section {
	display: flex;
	flex-direction: column;
	gap: 10px;
}

.sectionTitle {
	margin: 0;
	font-size: 0.92em;
	display: flex;
	align-items: center;
	gap: 6px;
	opacity: 0.85;
}

.countBadge {
	padding: 1px 7px;
	border-radius: 999px;
	font-size: 0.85em;
	background: var(--MI_THEME-panel);
	border: solid 1px var(--MI_THEME-divider);
}

.emptyPanel {
	padding: 36px 16px;
	text-align: center;
	font-size: 0.92em;
	opacity: 0.75;
}

.masonryGrid {
	column-count: 2;
	column-gap: 12px;

	@media (min-width: 640px) {
		column-count: 3;
	}

	@media (min-width: 1000px) {
		column-count: 4;
	}
}

.squareGrid {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
	gap: 12px;

	@media (min-width: 640px) {
		grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
	}
}

.card {
	position: relative;
	border-radius: var(--MI-radius-sm);
	overflow: clip;
	background: var(--MI_THEME-panel);
	border: solid 1px var(--MI_THEME-divider);
	cursor: pointer;

	&.masonryCard {
		break-inside: avoid;
		margin-bottom: 12px;
	}

	&.squareCard .cardMedia {
		aspect-ratio: 1 / 1;
	}

	&.cardSelected {
		border-color: var(--MI_THEME-accent);
		box-shadow: 0 0 0 2px var(--MI_THEME-accent);
	}

	&:hover .hoverFooter {
		opacity: 1;
	}
}

.cardMedia {
	position: relative;
	width: 100%;
	overflow: hidden;
	background: var(--MI_THEME-bg);
}

.thumbImg {
	width: 100%;
	height: 100%;
	object-fit: cover;
	display: block;

	&.blurred {
		filter: blur(18px);
		transform: scale(1.12);
	}
}

.effectOverlay {
	position: absolute;
	inset: 0;
	pointer-events: none;
}

.maskOverlay {
	position: absolute;
	inset: 0;
	background: rgba(0, 0, 0, 0.52);
	backdrop-filter: blur(6px);
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 10px;
	text-align: center;
	color: #fff;
}

.maskInner {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 4px;
}

.maskTitle {
	font-size: 0.85em;
	font-weight: 700;
	word-break: break-word;
}

.maskSub {
	font-size: 0.78em;
	opacity: 0.85;
}

.topLeftBadges {
	position: absolute;
	top: 8px;
	left: 8px;
	display: flex;
	flex-wrap: wrap;
	gap: 4px;
	z-index: 2;
}

.topRightBadges {
	position: absolute;
	top: 8px;
	right: 8px;
	display: flex;
	align-items: center;
	gap: 4px;
	z-index: 2;
}

.badge {
	padding: 2px 6px;
	border-radius: 6px;
	background: rgba(0, 0, 0, 0.65);
	color: #fff;
	font-size: 0.75em;
	font-weight: 600;
	display: inline-flex;
	align-items: center;
	gap: 2px;
}

.hiddenBadge {
	color: #fcd34d;
}

.checkboxBadge {
	width: 22px;
	height: 22px;
	border-radius: 6px;
	border: solid 2px #fff;
	background: rgba(0, 0, 0, 0.5);
	color: #fff;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	font-size: 0.8em;

	&.checkboxChecked {
		background: var(--MI_THEME-accent);
		border-color: var(--MI_THEME-accent);
		color: var(--MI_THEME-fgOnAccent);
	}
}

.hoverFooter {
	position: absolute;
	left: 0;
	right: 0;
	bottom: 0;
	padding: 20px 10px 8px;
	background: linear-gradient(to top, rgba(0, 0, 0, 0.82), rgba(0, 0, 0, 0));
	color: #fff;
	font-size: 0.78em;
	opacity: 0;
	transition: opacity 0.16s ease;
	display: flex;
	flex-direction: column;
	gap: 4px;
	z-index: 1;
}

.hoverTags {
	display: flex;
	flex-wrap: wrap;
	gap: 4px;
}

.hoverTag {
	padding: 1px 6px;
	border-radius: 999px;
	background: rgba(255, 255, 255, 0.22);
}

.hoverMeta {
	display: flex;
	align-items: center;
	justify-content: space-between;
	opacity: 0.9;
}

.loadMoreWrap {
	display: flex;
	justify-content: center;
	padding-top: 8px;
}

.manageBar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 2000;
	background: var(--MI_THEME-panel);
	border-top: solid 1px var(--MI_THEME-divider);
	padding: 10px 16px;
	box-shadow: 0 -4px 18px rgba(0, 0, 0, 0.18);
}

.manageBarInner {
	max-width: 1180px;
	margin: 0 auto;
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 10px;
	font-size: 0.88em;
}

.manageBarLeft,
.manageBarRight {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 6px;
}
</style>
