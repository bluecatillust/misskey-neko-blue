<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<div class="_spacer" style="--MI_SPACER-w: 1240px;">
	<div :class="$style.root">
		<!-- Disabled state -->
		<div v-if="!isPortfolioEnabled" :class="$style.disabledCard">
			<template v-if="isOwner">
				<div :class="$style.disabledEyebrow">PORTFOLIO</div>
				<div :class="$style.disabledIcon"><i class="ti ti-layout-collage"></i></div>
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
			<!-- Portfolio Hero Header -->
			<header :class="$style.hero">
				<div
					v-if="user.bannerUrl"
					:class="$style.heroBg"
					:style="{ backgroundImage: `url(${user.bannerUrl})` }"
				></div>
				<div :class="$style.heroShade"></div>
				<div :class="$style.heroInner">
					<div :class="$style.heroIdentity">
						<div :class="$style.heroEyebrow">PORTFOLIO</div>
						<div :class="$style.heroTitleRow">
							<h2 :class="$style.heroTitle"><MkUserName :user="user"/></h2>
							<div :class="$style.heroStats">
								<span :class="$style.statPill">{{ i18n.tsx._portfolio.worksCountLabel({ count: totalUnfilteredCount }) }}</span>
								<span v-if="tags.length > 0" :class="$style.statPill">{{ i18n.tsx._portfolio.tagsCountLabel({ count: tags.length }) }}</span>
							</div>
						</div>
					</div>
					<div :class="$style.heroActions">
						<button type="button" class="_button" :class="$style.actionPill" @click="copyShareUrl">
							<i class="ti ti-share"></i>
							<span>{{ i18n.ts._portfolio.copyShareUrl }}</span>
						</button>
						<button v-if="isOwner" type="button" class="_button" :class="$style.actionPill" @click="addFromDrive">
							<i class="ti ti-cloud-upload"></i>
							<span>{{ i18n.ts._portfolio.addFromDrive }}</span>
						</button>
						<button
							v-if="isOwner"
							type="button"
							class="_button"
							:class="[$style.actionPill, { [$style.actionPillAccent]: manageMode }]"
							@click="toggleManageMode"
						>
							<i :class="manageMode ? 'ti ti-check' : 'ti ti-adjustments'"></i>
							<span>{{ manageMode ? i18n.ts._portfolio.manageDone : i18n.ts._portfolio.manageMode }}</span>
						</button>
					</div>
				</div>
			</header>

			<!-- Minimal Gallery Toolbar -->
			<div :class="$style.toolbar">
				<div :class="$style.toolbarRow">
					<div :class="$style.toolbarGroup">
						<!-- Sort pill segment -->
						<div :class="$style.pillSegment" role="group">
							<button
								type="button"
								class="_button"
								:class="[$style.pillSegBtn, { [$style.pillSegActive]: sort === 'newest' }]"
								@click="sort = 'newest'"
							>
								{{ i18n.ts._portfolio.sortNewest }}
							</button>
							<button
								type="button"
								class="_button"
								:class="[$style.pillSegBtn, { [$style.pillSegActive]: sort === 'oldest' }]"
								@click="sort = 'oldest'"
							>
								{{ i18n.ts._portfolio.sortOldest }}
							</button>
							<button
								type="button"
								class="_button"
								:class="[$style.pillSegBtn, { [$style.pillSegActive]: sort === 'reactions' }]"
								@click="sort = 'reactions'"
							>
								{{ i18n.ts._portfolio.sortReactions }}
							</button>
						</div>

						<!-- Layout pill segment (5 designer modes) -->
						<div :class="[$style.pillSegment, $style.layoutSegment]" role="group">
							<button
								v-for="opt in layoutOptions"
								:key="opt.key"
								type="button"
								class="_button"
								:class="[$style.pillSegBtn, $style.layoutBtn, { [$style.pillSegActive]: layout === opt.key }]"
								:title="opt.label"
								@click="layout = opt.key"
							>
								<i :class="opt.icon"></i>
								<span :class="$style.layoutBtnLabel">{{ opt.label }}</span>
							</button>
						</div>
					</div>

					<!-- Sensitive/CW one-click toggle pill -->
					<button
						type="button"
						class="_button"
						:class="[$style.sensitivePill, { [$style.sensitivePillActive]: revealAllSensitive }]"
						@click="revealAllSensitive = !revealAllSensitive"
					>
						<i :class="revealAllSensitive ? 'ti ti-eye' : 'ti ti-eye-off'"></i>
						<span>{{ i18n.ts._portfolio.revealAllSensitive }}</span>
					</button>
				</div>

				<!-- Tag filter bar (single-select by default + optional multi-select toggle; wraps on PC with expand/collapse, horizontal swipe on mobile) -->
				<div v-if="tags.length > 0 || selectedTags.length > 0 || untaggedOnly" :class="$style.tagSection">
					<div :class="$style.tagBarRow">
						<div
							ref="tagBarEl"
							:class="[$style.tagBar, { [$style.tagBarCollapsed]: !tagsExpanded }]"
						>
							<button
								type="button"
								class="_button"
								:class="[$style.tagPill, { [$style.tagPillActive]: !untaggedOnly && selectedTags.length === 0 }]"
								@click="clearFilterTags"
							>
								<span>{{ i18n.ts._portfolio.allTags }}</span>
								<span :class="$style.tagCount">{{ totalUnfilteredCount }}</span>
							</button>
							<button
								v-if="untaggedCount > 0"
								type="button"
								class="_button"
								:data-active="untaggedOnly ? 'true' : undefined"
								:class="[$style.tagPill, { [$style.tagPillActive]: untaggedOnly }]"
								@click="toggleUntaggedFilter"
							>
								<i class="ti ti-tag-off"></i>
								<span>{{ i18n.ts._portfolio.untaggedFilter }}</span>
								<span :class="$style.tagCount">{{ untaggedCount }}</span>
							</button>
							<button
								v-for="t in tags"
								:key="t.tag"
								type="button"
								class="_button"
								:data-active="!untaggedOnly && isTagSelected(t.tag) ? 'true' : undefined"
								:class="[$style.tagPill, { [$style.tagPillActive]: !untaggedOnly && isTagSelected(t.tag) }]"
								@click="toggleFilterTag(t.tag)"
							>
								<span>#{{ t.tag }}</span>
								<span :class="$style.tagCount">{{ t.count }}</span>
							</button>
						</div>

						<button
							type="button"
							class="_button"
							:class="[$style.multiSelectToggle, { [$style.multiSelectToggleActive]: multiSelectTags }]"
							:aria-pressed="multiSelectTags"
							@click="toggleMultiSelectTags"
						>
							<i :class="multiSelectTags ? 'ti ti-checkbox' : 'ti ti-square'"></i>
							<span>{{ i18n.ts._portfolio.multiSelectTags }}</span>
						</button>
					</div>

					<button
						v-if="tagsOverflowing || tagsExpanded"
						type="button"
						class="_button"
						:class="$style.tagExpandBtn"
						@click="tagsExpanded = !tagsExpanded"
					>
						<i :class="tagsExpanded ? 'ti ti-chevron-up' : 'ti ti-chevron-down'"></i>
						<span>{{ tagsExpanded ? i18n.ts._portfolio.collapseTags : i18n.ts._portfolio.showMoreTags }}</span>
					</button>
				</div>
			</div>

			<MkLoading v-if="loading && items.length === 0"/>

			<template v-else>
				<!-- Featured / Pinned Showcase -->
				<section v-if="pinnedItems.length > 0" :class="$style.section">
					<div :class="$style.sectionHeading">
						<span :class="$style.sectionEyebrow">FEATURED</span>
						<h3 :class="$style.sectionTitle">{{ i18n.ts._portfolio.pinnedSection }}</h3>
						<span :class="$style.sectionLine"></span>
						<span :class="$style.countBadge">{{ pinnedItems.length }}</span>
					</div>
					<div :class="$style.featuredGrid">
						<div
							v-for="item in pinnedItems"
							:key="'pin:' + item.id"
							:class="[$style.card, $style.featuredCard, { [$style.cardSelected]: selectedIds.has(item.id) }]"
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
										<span :class="$style.maskIconCircle"><i class="ti ti-eye-exclamation"></i></span>
										<div :class="$style.maskTitle">{{ item.note?.cw || i18n.ts._portfolio.sensitiveLabel }}</div>
										<div :class="$style.maskSub">{{ i18n.ts._portfolio.clickToShow }}</div>
									</div>
								</div>
								<div :class="$style.topLeftBadges">
									<span :class="[$style.glassBadge, $style.pinBadge]"><i class="ti ti-pin"></i></span>
									<span
										v-if="!isMasked(item) && item.file.isSensitive"
										:class="[$style.glassBadge, $style.sensitiveBadge]"
										:title="i18n.ts._portfolio.sensitiveLabel"
									><i class="ti ti-eye-exclamation"></i></span>
									<span v-else-if="!isMasked(item) && item.note?.cw" :class="$style.glassBadge">CW</span>
								</div>
								<div :class="$style.topRightBadges">
									<span v-if="item.file.type.startsWith('video/')" :class="$style.glassBadge"><i class="ti ti-player-play"></i></span>
									<span v-if="manageMode" :class="[$style.checkboxBadge, { [$style.checkboxChecked]: selectedIds.has(item.id) }]">
										<i v-if="selectedIds.has(item.id)" class="ti ti-check"></i>
									</span>
								</div>
								<div v-if="!isMasked(item)" :class="$style.hoverFooter">
									<div v-if="item.tags.length > 0" :class="$style.hoverTags">
										<span v-for="tg in item.tags.slice(0, 3)" :key="tg" :class="$style.hoverTag">#{{ tg }}</span>
									</div>
									<div :class="$style.hoverMeta">
										<span v-if="item.noteId != null" :class="$style.metaItem"><i class="ti ti-mood-happy"></i> {{ item.reactionCount }}</span>
										<MkTime :time="item.sortDate"/>
									</div>
								</div>
							</div>
						</div>
					</div>
				</section>

				<!-- All Works Gallery -->
				<section :class="$style.section">
					<div :class="$style.sectionHeading">
						<span :class="$style.sectionEyebrow">WORKS</span>
						<h3 :class="$style.sectionTitle">{{ i18n.ts._portfolio.allItemsSection }}</h3>
						<span :class="$style.sectionLine"></span>
						<span :class="$style.countBadge">{{ totalCount }}</span>
					</div>

					<div v-if="items.length === 0" :class="$style.emptyCard">
						<i class="ti ti-photo" :class="$style.emptyIcon"></i>
						<div>{{ untaggedOnly ? i18n.ts._portfolio.emptyUntagged : selectedTags.length > 0 ? i18n.ts._portfolio.emptyFiltered : i18n.ts._portfolio.empty }}</div>
					</div>

					<div
						v-else
						:class="{
							[$style.masonryGrid]: layout === 'masonry',
							[$style.squareGrid]: layout === 'square',
							[$style.magazineGrid]: layout === 'magazine',
							[$style.museumGrid]: layout === 'museum',
							[$style.justifiedGrid]: layout === 'justified',
						}"
					>
						<div
							v-for="(item, idx) in items"
							:key="item.id"
							:class="[
								$style.card,
								{
									[$style.cardSelected]: selectedIds.has(item.id),
									[$style.masonryCard]: layout === 'masonry',
									[$style.squareCard]: layout === 'square',
									[$style.magazineCard]: layout === 'magazine',
									[$style.magazineHero]: layout === 'magazine' && getMagazineTileVariant(idx) === 'hero',
									[$style.magazineWide]: layout === 'magazine' && getMagazineTileVariant(idx) === 'wide',
									[$style.magazineTall]: layout === 'magazine' && getMagazineTileVariant(idx) === 'tall',
									[$style.museumCard]: layout === 'museum',
									[$style.justifiedCard]: layout === 'justified',
								},
							]"
							:style="layout === 'justified' ? getJustifiedStyle(item) : undefined"
							@click="onCardClick(item)"
						>
							<div :class="[$style.cardMedia, { [$style.museumFrame]: layout === 'museum' }]" :style="getMediaBoxStyle(item)">
								<MkImgWithBlurhash
									v-if="isMasked(item) && item.file.blurhash"
									:hash="item.file.blurhash"
									:src="null"
									:forceBlurhash="true"
									:cover="layout !== 'museum'"
									:class="[$style.thumbImg, { [$style.museumImg]: layout === 'museum' }]"
								/>
								<img
									v-else
									:src="getCardSrc(item)"
									:alt="item.file.comment || item.file.name"
									loading="lazy"
									:class="[$style.thumbImg, { [$style.museumImg]: layout === 'museum', [$style.blurred]: isMasked(item) }]"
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
										<span :class="$style.maskIconCircle"><i class="ti ti-eye-exclamation"></i></span>
										<div :class="$style.maskTitle">{{ item.note?.cw || i18n.ts._portfolio.sensitiveLabel }}</div>
										<div :class="$style.maskSub">{{ i18n.ts._portfolio.clickToShow }}</div>
									</div>
								</div>
								<div :class="$style.topLeftBadges">
									<span v-if="item.isPinned" :class="[$style.glassBadge, $style.pinBadge]"><i class="ti ti-pin"></i></span>
									<span
										v-if="!isMasked(item) && item.file.isSensitive"
										:class="[$style.glassBadge, $style.sensitiveBadge]"
										:title="i18n.ts._portfolio.sensitiveLabel"
									><i class="ti ti-eye-exclamation"></i></span>
									<span v-else-if="!isMasked(item) && item.note?.cw" :class="$style.glassBadge">CW</span>
								</div>
								<div :class="$style.topRightBadges">
									<span v-if="item.file.type.startsWith('video/')" :class="$style.glassBadge"><i class="ti ti-player-play"></i></span>
									<span v-if="manageMode" :class="[$style.checkboxBadge, { [$style.checkboxChecked]: selectedIds.has(item.id) }]">
										<i v-if="selectedIds.has(item.id)" class="ti ti-check"></i>
									</span>
								</div>
								<div v-if="!isMasked(item) && layout !== 'museum'" :class="$style.hoverFooter">
									<div v-if="item.tags.length > 0" :class="$style.hoverTags">
										<span v-for="tg in item.tags.slice(0, 3)" :key="tg" :class="$style.hoverTag">#{{ tg }}</span>
									</div>
									<div :class="$style.hoverMeta">
										<span v-if="item.noteId != null" :class="$style.metaItem"><i class="ti ti-mood-happy"></i> {{ item.reactionCount }}</span>
										<MkTime :time="item.sortDate"/>
									</div>
								</div>
							</div>

							<!-- Museum Gallery Plate Caption -->
							<div v-if="layout === 'museum'" :class="$style.museumPlate">
								<div :class="$style.museumPlateTop">
									<span :class="$style.museumNumber">No.{{ String(idx + 1).padStart(2, '0') }}</span>
									<div :class="$style.museumMeta">
										<span v-if="item.noteId != null" :class="$style.metaItem"><i class="ti ti-mood-happy"></i> {{ item.reactionCount }}</span>
										<MkTime :time="item.sortDate"/>
									</div>
								</div>
								<div v-if="item.tags.length > 0" :class="$style.museumTags">
									<span v-for="tg in item.tags.slice(0, 4)" :key="tg" :class="$style.museumTag">#{{ tg }}</span>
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

			<!-- Floating Glass Manage Dock -->
			<div v-if="manageMode && isOwner" :class="$style.manageDockWrap">
				<div :class="$style.manageDock">
					<div :class="$style.manageBarLeft">
						<span :class="$style.selectedPill">{{ i18n.tsx._portfolio.selectedCount({ count: selectedIds.size }) }}</span>
						<MkButton small rounded @click="selectAllLoaded">{{ i18n.ts._portfolio.selectAll }}</MkButton>
						<MkButton small rounded @click="clearSelection">{{ i18n.ts._portfolio.clearSelection }}</MkButton>
					</div>
					<div :class="$style.manageBarRight">
						<MkButton small rounded primary :disabled="selectedIds.size === 0 || bulkBusy" @click="openBulkTagDialog('add')">
							<i class="ti ti-tag"></i> {{ i18n.ts._portfolio.bulkAddTag }}
						</MkButton>
						<MkButton small rounded :disabled="selectedIds.size === 0 || bulkBusy" @click="openBulkTagDialog('remove')">
							<i class="ti ti-tags-off"></i> {{ i18n.ts._portfolio.bulkRemoveTag }}
						</MkButton>
						<MkButton small rounded :disabled="selectedIds.size === 0 || bulkBusy" @click="bulkUpdate({ isPinned: true })">
							<i class="ti ti-pin"></i> {{ i18n.ts._portfolio.bulkPin }}
						</MkButton>
						<MkButton small rounded :disabled="selectedIds.size === 0 || bulkBusy" @click="bulkUpdate({ isPinned: false })">
							<i class="ti ti-pinned-off"></i> {{ i18n.ts._portfolio.bulkUnpin }}
						</MkButton>
						<MkButton small rounded danger :disabled="selectedIds.size === 0 || bulkBusy" @click="bulkDelete">
							<i class="ti ti-trash"></i> {{ i18n.ts._portfolio.bulkDelete }}
						</MkButton>
					</div>
				</div>
			</div>
		</template>
	</div>
</div>
</template>

<script lang="ts" setup>
import { computed, nextTick, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue';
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
	getJustifiedItemStyle,
	getMagazineTileVariant,
	getPortfolioImageSrc,
	isPortfolioItemMasked,
	isPortfolioMediaFile,
	parsePortfolioStateFromSearch,
	togglePortfolioFilterTag,
	type PortfolioItem,
	type PortfolioLayout,
	type PortfolioSort,
	type PortfolioTagSummary,
} from '@/utility/portfolio.js';

const PAGE_LIMIT = 36;
const TAG_BAR_COLLAPSED_MAX_HEIGHT = 76;

const props = defineProps<{
	user: Misskey.entities.UserDetailed;
}>();

const emit = defineEmits<{
	(ev: 'refreshUser'): void;
}>();

const initialState = parsePortfolioStateFromSearch(window.location.search);
const tagBarEl = useTemplateRef('tagBarEl');

const isOwner = computed(() => $i != null && $i.id === props.user.id && props.user.host == null);
const localPortfolioEnabled = ref<boolean | null>(null);
const isPortfolioEnabled = computed(() => localPortfolioEnabled.value ?? Boolean(props.user.portfolioEnabled));

const sort = ref<PortfolioSort>(initialState.sort);
const layout = ref<PortfolioLayout>(initialState.layout);
const revealAllSensitive = ref(false);
const manageMode = ref(false);
const multiSelectTags = ref(initialState.tags.length > 1);
const tagsExpanded = ref(false);
const tagsOverflowing = ref(false);
let tagBarResizeObserver: ResizeObserver | null = null;

const selectedTags = ref<string[]>(initialState.tags);
const untaggedOnly = ref(initialState.untaggedOnly);
const untaggedCount = ref(0);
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

const layoutOptions = computed<{ key: PortfolioLayout; label: string; icon: string; }[]>(() => [
	{ key: 'masonry', label: i18n.ts._portfolio.layoutMasonry, icon: 'ti ti-layout-collage' },
	{ key: 'square', label: i18n.ts._portfolio.layoutSquare, icon: 'ti ti-layout-grid' },
	{ key: 'magazine', label: i18n.ts._portfolio.layoutMagazine, icon: 'ti ti-apps' },
	{ key: 'museum', label: i18n.ts._portfolio.layoutMuseum, icon: 'ti ti-photo' },
	{ key: 'justified', label: i18n.ts._portfolio.layoutJustified, icon: 'ti ti-columns' },
]);

function getJustifiedStyle(item: PortfolioItem): Record<string, string> {
	const s = getJustifiedItemStyle(item.file, 240);
	return {
		flexGrow: s.flexGrow,
		flexBasis: s.flexBasis,
	};
}

function getMediaBoxStyle(item: PortfolioItem): Record<string, string> | undefined {
	if (layout.value === 'masonry') {
		return getAspectStyle(item);
	}
	if (layout.value === 'justified') {
		const s = getJustifiedItemStyle(item.file, 240);
		return { aspectRatio: s.aspectRatio };
	}
	return undefined;
}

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
		const clampedRatio = Math.min(Math.max(w / h, 0.52), 2.1);
		return { aspectRatio: `${clampedRatio}` };
	}
	return { aspectRatio: '1 / 1' };
}

function syncUrlWithState(): void {
	if (!window.location.pathname.endsWith('/portfolio')) return;
	const nextUrl = buildPortfolioShareUrl(window.location.origin, props.user.username, selectedTags.value, {
		untaggedOnly: untaggedOnly.value,
		sort: sort.value,
		layout: layout.value,
	});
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

	try {
		if (reset) {
			const activeTags = !untaggedOnly.value && selectedTags.value.length > 0 ? selectedTags.value : undefined;
			const [mainRes, pinnedRes, tagRes] = await Promise.all([
				misskeyApi('users/portfolio/items', {
					userId: props.user.id,
					tags: activeTags,
					untaggedOnly: untaggedOnly.value || undefined,
					sort: sort.value,
					includeHidden: false,
					limit: PAGE_LIMIT,
					offset: 0,
				}),
				misskeyApi('users/portfolio/items', {
					userId: props.user.id,
					tags: activeTags,
					untaggedOnly: untaggedOnly.value || undefined,
					pinnedOnly: true,
					includeHidden: false,
					limit: 8,
					offset: 0,
				}),
				misskeyApi('users/portfolio/tags', {
					userId: props.user.id,
					includeHidden: false,
				}),
			]);

			untaggedCount.value = mainRes.untaggedCount;
			tags.value = tagRes;
			if (untaggedOnly.value && mainRes.untaggedCount === 0) {
				untaggedOnly.value = false;
				syncUrlWithState();
				await fetchAll(true);
				return;
			}

			items.value = mainRes.items;
			totalCount.value = mainRes.totalCount;
			pinnedItems.value = pinnedRes.items;
			if (!untaggedOnly.value && selectedTags.value.length === 0) {
				totalUnfilteredCount.value = mainRes.totalCount;
			}
		} else {
			const moreRes = await misskeyApi('users/portfolio/items', {
				userId: props.user.id,
				tags: !untaggedOnly.value && selectedTags.value.length > 0 ? selectedTags.value : undefined,
				untaggedOnly: untaggedOnly.value || undefined,
				sort: sort.value,
				includeHidden: false,
				limit: PAGE_LIMIT,
				offset: items.value.length,
			});
			const existingIds = new Set(items.value.map(i => i.id));
			items.value = [...items.value, ...moreRes.items.filter(i => !existingIds.has(i.id))];
			totalCount.value = moreRes.totalCount;
			untaggedCount.value = moreRes.untaggedCount;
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

function updateTagBarOverflow(autoExpandSelected = false): void {
	const el = tagBarEl.value;
	if (!el || window.innerWidth <= 640) {
		tagsOverflowing.value = false;
		return;
	}
	const overflows = el.scrollHeight > TAG_BAR_COLLAPSED_MAX_HEIGHT + 4;
	tagsOverflowing.value = overflows;
	if (!overflows) {
		tagsExpanded.value = false;
		return;
	}
	if (autoExpandSelected && !tagsExpanded.value && selectedTags.value.length > 0) {
		const activeButtons = el.querySelectorAll<HTMLElement>('[data-active="true"]');
		for (const btn of activeButtons) {
			if (btn.offsetTop + btn.offsetHeight > TAG_BAR_COLLAPSED_MAX_HEIGHT) {
				tagsExpanded.value = true;
				break;
			}
		}
	}
}

function toggleMultiSelectTags(): void {
	multiSelectTags.value = !multiSelectTags.value;
	if (!multiSelectTags.value && selectedTags.value.length > 1) {
		selectedTags.value = [selectedTags.value[0]];
		syncUrlWithState();
		void fetchAll(true);
	}
}

function toggleUntaggedFilter(): void {
	if (untaggedOnly.value) {
		untaggedOnly.value = false;
	} else {
		untaggedOnly.value = true;
		selectedTags.value = [];
	}
	syncUrlWithState();
	void fetchAll(true);
}

function toggleFilterTag(tag: string): void {
	untaggedOnly.value = false;
	selectedTags.value = togglePortfolioFilterTag(selectedTags.value, tag, multiSelectTags.value);
	syncUrlWithState();
	void fetchAll(true);
}

function clearFilterTags(): void {
	if (!untaggedOnly.value && selectedTags.value.length === 0) return;
	untaggedOnly.value = false;
	selectedTags.value = [];
	syncUrlWithState();
	void fetchAll(true);
}

function toggleManageMode(): void {
	manageMode.value = !manageMode.value;
	if (!manageMode.value) {
		selectedIds.value = new Set();
	}
}

function selectAllLoaded(): void {
	selectedIds.value = new Set(items.value.map(i => i.id));
}

function clearSelection(): void {
	selectedIds.value = new Set();
}

function copyShareUrl(): void {
	const shareUrl = buildPortfolioShareUrl(window.location.origin, props.user.username, selectedTags.value, {
		untaggedOnly: untaggedOnly.value,
		sort: sort.value,
		layout: layout.value,
		includeDefaults: true,
	});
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
				untaggedOnly.value = false;
				selectedTags.value = [tag];
				syncUrlWithState();
				void fetchAll(true);
			},
			itemUpdated: (updated: PortfolioItem) => {
				items.value = items.value.map(i => i.id === updated.id ? updated : i);
				pinnedItems.value = pinnedItems.value.map(i => i.id === updated.id ? updated : i);
				void fetchRecentTags();
				void fetchAll(true);
			},
			itemDeleted: (deletedId: string) => {
				items.value = items.value.filter(i => i.id !== deletedId);
				pinnedItems.value = pinnedItems.value.filter(i => i.id !== deletedId);
				const nextSelected = new Set(selectedIds.value);
				nextSelected.delete(deletedId);
				selectedIds.value = nextSelected;
				void fetchRecentTags();
				void fetchAll(true);
			},
			closed: () => dispose(),
		},
	);
}

async function addFromDrive(): Promise<void> {
	if (!isOwner.value) return;
	const chosen = await chooseDriveFile({
		multiple: true,
		excludePortfolio: true,
		mediaOnly: true,
	});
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

async function bulkDelete(): Promise<void> {
	if (selectedIds.value.size === 0 || bulkBusy.value) return;
	const idsToDelete = Array.from(selectedIds.value);
	const { canceled } = await os.confirm({
		type: 'warning',
		text: i18n.tsx._portfolio.deleteConfirm({ count: idsToDelete.length }),
	});
	if (canceled) return;

	bulkBusy.value = true;
	try {
		await misskeyApi('i/portfolio/delete-items', {
			itemIds: idsToDelete,
		});
		selectedIds.value = new Set();
		os.success();
		await Promise.all([fetchRecentTags(), fetchAll(true)]);
	} catch (err: any) {
		os.alert({ type: 'error', text: err?.message ?? String(err) });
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

watch(sort, () => {
	syncUrlWithState();
	void fetchAll(true);
});

watch(layout, () => {
	syncUrlWithState();
});

watch(tagBarEl, (el) => {
	tagBarResizeObserver?.disconnect();
	tagBarResizeObserver = null;
	if (el && typeof ResizeObserver !== 'undefined') {
		tagBarResizeObserver = new ResizeObserver(() => {
			updateTagBarOverflow();
		});
		tagBarResizeObserver.observe(el);
	}
	void nextTick(() => updateTagBarOverflow(true));
});

watch(tags, () => {
	void nextTick(() => updateTagBarOverflow(true));
});

watch(() => props.user.id, () => {
	localPortfolioEnabled.value = null;
	revealedIds.value = new Set();
	selectedIds.value = new Set();
	manageMode.value = false;
	tagsExpanded.value = false;
	untaggedCount.value = 0;
	const parsed = parsePortfolioStateFromSearch(window.location.search);
	selectedTags.value = parsed.tags;
	untaggedOnly.value = parsed.untaggedOnly;
	multiSelectTags.value = parsed.tags.length > 1;
	sort.value = parsed.sort;
	layout.value = parsed.layout;
	void Promise.all([fetchRecentTags(), fetchAll(true)]);
});

onMounted(() => {
	void Promise.all([fetchRecentTags(), fetchAll(true)]);
});

onUnmounted(() => {
	tagBarResizeObserver?.disconnect();
	tagBarResizeObserver = null;
});
</script>

<style lang="scss" module>
.root {
	display: flex;
	flex-direction: column;
	gap: 22px;
	padding-bottom: 92px;
}

/* ---------- Disabled Onboarding ---------- */
.disabledCard {
	padding: 48px 24px;
	border-radius: 18px;
	border: solid 1px var(--MI_THEME-divider);
	background: linear-gradient(155deg, var(--MI_THEME-panel) 0%, var(--MI_THEME-bg) 100%);
	text-align: center;
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 12px;
}

.disabledEyebrow {
	font-size: 0.72em;
	font-weight: 800;
	letter-spacing: 0.22em;
	color: var(--MI_THEME-accent);
}

.disabledIcon {
	width: 56px;
	height: 56px;
	border-radius: 16px;
	background: var(--MI_THEME-accentedBg);
	color: var(--MI_THEME-accent);
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 1.8em;
}

.disabledTitle {
	margin: 4px 0 0;
	font-size: 1.2em;
}

.disabledDesc {
	margin: 0;
	max-width: 540px;
	font-size: 0.92em;
	line-height: 1.7;
	opacity: 0.78;
}

.disabledActions {
	display: flex;
	flex-wrap: wrap;
	justify-content: center;
	gap: 10px;
	margin-top: 8px;
}

/* ---------- Hero Header ---------- */
.hero {
	position: relative;
	border-radius: 18px;
	overflow: hidden;
	border: solid 1px var(--MI_THEME-divider);
	background: linear-gradient(135deg, var(--MI_THEME-panel) 0%, var(--MI_THEME-accentedBg) 100%);
	box-shadow: 0 8px 28px rgba(0, 0, 0, 0.08);
}

.heroBg {
	position: absolute;
	inset: -16px;
	background-size: cover;
	background-position: center;
	filter: blur(22px) saturate(1.2);
	opacity: 0.32;
	pointer-events: none;
}

.heroShade {
	position: absolute;
	inset: 0;
	background: linear-gradient(115deg, var(--MI_THEME-panel) 18%, transparent 100%);
	opacity: 0.85;
	pointer-events: none;
}

.heroInner {
	position: relative;
	z-index: 1;
	padding: 22px 24px;
	display: flex;
	flex-wrap: wrap;
	align-items: flex-end;
	justify-content: space-between;
	gap: 16px;

	@media (max-width: 640px) {
		padding: 18px 16px;
	}
}

.heroIdentity {
	display: flex;
	flex-direction: column;
	gap: 6px;
	min-width: 0;
}

.heroEyebrow {
	font-size: 0.72em;
	font-weight: 800;
	letter-spacing: 0.24em;
	color: var(--MI_THEME-accent);
}

.heroTitleRow {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 12px;
}

.heroTitle {
	margin: 0;
	font-size: 1.45em;
	font-weight: 800;
	letter-spacing: -0.01em;
	line-height: 1.2;
}

.heroStats {
	display: inline-flex;
	align-items: center;
	gap: 6px;
}

.statPill {
	padding: 3px 10px;
	border-radius: 999px;
	font-size: 0.78em;
	font-weight: 700;
	background: var(--MI_THEME-bg);
	border: solid 1px var(--MI_THEME-divider);
	opacity: 0.88;
}

.heroActions {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px;
}

.actionPill {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	padding: 7px 14px;
	border-radius: 999px;
	font-size: 0.84em;
	font-weight: 600;
	background: var(--MI_THEME-panel);
	border: solid 1px var(--MI_THEME-divider);
	color: var(--MI_THEME-fg);
	transition: transform 0.16s ease, border-color 0.16s ease, background 0.16s ease;

	&:hover {
		transform: translateY(-1px);
		border-color: var(--MI_THEME-accent);
	}

	&.actionPillAccent {
		background: var(--MI_THEME-accent);
		border-color: var(--MI_THEME-accent);
		color: var(--MI_THEME-fgOnAccent);
	}
}

/* ---------- Minimal Gallery Toolbar ---------- */
.toolbar {
	display: flex;
	flex-direction: column;
	gap: 12px;
	padding: 12px 16px;
	border-radius: 16px;
	background: var(--MI_THEME-panel);
	border: solid 1px var(--MI_THEME-divider);
}

.toolbarRow {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 10px;
}

.toolbarGroup {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 10px;
}

.pillSegment {
	display: inline-flex;
	flex-wrap: wrap;
	padding: 3px;
	border-radius: 999px;
	background: var(--MI_THEME-bg);
	border: solid 1px var(--MI_THEME-divider);
}

.layoutSegment {
	border-radius: 14px;
}

.pillSegBtn {
	padding: 5px 12px;
	border-radius: 999px;
	font-size: 0.82em;
	font-weight: 600;
	color: var(--MI_THEME-fg);
	opacity: 0.72;
	display: inline-flex;
	align-items: center;
	gap: 5px;
	transition: background 0.18s ease, color 0.18s ease, opacity 0.18s ease;

	&:hover {
		opacity: 1;
	}

	&.pillSegActive {
		background: var(--MI_THEME-accent);
		color: var(--MI_THEME-fgOnAccent);
		opacity: 1;
	}
}

.layoutBtn {
	border-radius: 10px;
	padding: 5px 10px;
}

.layoutBtnLabel {
	@media (max-width: 720px) {
		display: none;
	}
}

.sensitivePill {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	padding: 6px 14px;
	border-radius: 999px;
	font-size: 0.82em;
	font-weight: 600;
	background: var(--MI_THEME-bg);
	border: solid 1px var(--MI_THEME-divider);
	color: var(--MI_THEME-fg);
	transition: background 0.18s ease, border-color 0.18s ease, color 0.18s ease;

	&:hover {
		border-color: var(--MI_THEME-accent);
	}

	&.sensitivePillActive {
		background: var(--MI_THEME-accentedBg);
		border-color: var(--MI_THEME-accent);
		color: var(--MI_THEME-accent);
	}
}

.tagSection {
	display: flex;
	flex-direction: column;
	gap: 8px;
	padding-top: 10px;
	border-top: solid 1px var(--MI_THEME-divider);
}

.tagBarRow {
	display: flex;
	align-items: flex-start;
	gap: 8px;
}

.tagBar {
	flex: 1 1 auto;
	min-width: 0;
	display: flex;
	flex-wrap: wrap;
	gap: 7px;
	overflow: hidden;

	&.tagBarCollapsed {
		max-height: 76px;
	}

	@media (max-width: 640px) {
		flex-wrap: nowrap;
		overflow-x: auto;
		overflow-y: hidden;
		scrollbar-width: none;

		&.tagBarCollapsed {
			max-height: none;
		}

		&::-webkit-scrollbar {
			display: none;
		}
	}
}

.multiSelectToggle {
	flex-shrink: 0;
	display: inline-flex;
	align-items: center;
	gap: 5px;
	padding: 5px 11px;
	border-radius: 999px;
	font-size: 0.8em;
	font-weight: 600;
	white-space: nowrap;
	border: dashed 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	color: var(--MI_THEME-fg);
	opacity: 0.8;
	transition: border-color 0.16s ease, background 0.16s ease, color 0.16s ease, opacity 0.16s ease;

	&:hover {
		opacity: 1;
		border-color: var(--MI_THEME-accent);
	}

	&.multiSelectToggleActive {
		border-style: solid;
		border-color: var(--MI_THEME-accent);
		background: var(--MI_THEME-accentedBg);
		color: var(--MI_THEME-accent);
		opacity: 1;
	}
}

.tagExpandBtn {
	align-self: flex-start;
	display: inline-flex;
	align-items: center;
	gap: 4px;
	padding: 3px 10px;
	border-radius: 999px;
	font-size: 0.78em;
	font-weight: 600;
	color: var(--MI_THEME-accent);
	background: var(--MI_THEME-accentedBg);
	transition: opacity 0.16s ease;

	&:hover {
		opacity: 0.85;
	}

	@media (max-width: 640px) {
		display: none;
	}
}

.tagPill {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	padding: 5px 13px;
	border-radius: 999px;
	font-size: 0.83em;
	font-weight: 600;
	white-space: nowrap;
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	color: var(--MI_THEME-fg);
	transition: border-color 0.16s ease, background 0.16s ease, transform 0.16s ease;

	&:hover {
		border-color: var(--MI_THEME-accent);
		transform: translateY(-1px);
	}

	&.tagPillActive {
		background: var(--MI_THEME-accent);
		border-color: var(--MI_THEME-accent);
		color: var(--MI_THEME-fgOnAccent);

		.tagCount {
			background: rgba(255, 255, 255, 0.22);
			color: inherit;
		}
	}
}

.tagCount {
	font-size: 0.84em;
	padding: 1px 6px;
	border-radius: 999px;
	background: var(--MI_THEME-X4);
	opacity: 0.85;
	font-variant-numeric: tabular-nums;
}

/* ---------- Section Headings ---------- */
.section {
	display: flex;
	flex-direction: column;
	gap: 14px;
}

.sectionHeading {
	display: flex;
	align-items: center;
	gap: 10px;
}

.sectionEyebrow {
	font-size: 0.7em;
	font-weight: 800;
	letter-spacing: 0.2em;
	color: var(--MI_THEME-accent);
}

.sectionTitle {
	margin: 0;
	font-size: 0.96em;
	font-weight: 700;
	white-space: nowrap;
}

.sectionLine {
	flex: 1 1 auto;
	height: 1px;
	background: var(--MI_THEME-divider);
}

.countBadge {
	padding: 2px 9px;
	border-radius: 999px;
	font-size: 0.78em;
	font-weight: 700;
	background: var(--MI_THEME-panel);
	border: solid 1px var(--MI_THEME-divider);
	font-variant-numeric: tabular-nums;
}

.emptyCard {
	padding: 52px 20px;
	border-radius: 16px;
	border: dashed 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-panel);
	text-align: center;
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 10px;
	font-size: 0.92em;
	opacity: 0.75;
}

.emptyIcon {
	font-size: 2em;
	opacity: 0.6;
}

/* ---------- Grids (5 Designer Modes) ---------- */
.featuredGrid {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
	gap: 14px;

	@media (max-width: 640px) {
		grid-template-columns: repeat(2, 1fr);
		gap: 10px;
	}
}

.masonryGrid {
	column-count: 2;
	column-gap: 14px;

	@media (min-width: 640px) {
		column-count: 3;
	}

	@media (min-width: 1020px) {
		column-count: 4;
	}
}

.squareGrid {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
	gap: 14px;

	@media (min-width: 640px) {
		grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
	}
}

.magazineGrid {
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	grid-auto-rows: 170px;
	grid-auto-flow: dense;
	gap: 12px;

	@media (min-width: 680px) {
		grid-template-columns: repeat(3, minmax(0, 1fr));
		grid-auto-rows: 200px;
		gap: 14px;
	}

	@media (min-width: 1020px) {
		grid-template-columns: repeat(4, minmax(0, 1fr));
		grid-auto-rows: 215px;
		gap: 16px;
	}
}

.museumGrid {
	display: grid;
	grid-template-columns: repeat(1, minmax(0, 1fr));
	gap: 20px;

	@media (min-width: 600px) {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 22px;
	}

	@media (min-width: 980px) {
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 26px;
	}
}

.justifiedGrid {
	display: flex;
	flex-wrap: wrap;
	gap: 12px;

	&::after {
		content: '';
		flex-grow: 999999;
		min-width: 120px;
	}
}

/* ---------- Artwork Cards ---------- */
.card {
	position: relative;
	border-radius: 14px;
	overflow: clip;
	background: var(--MI_THEME-panel);
	border: solid 1px var(--MI_THEME-divider);
	cursor: pointer;
	transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s ease, border-color 0.2s ease;

	&.masonryCard {
		break-inside: avoid;
		margin-bottom: 14px;
	}

	&.squareCard .cardMedia {
		aspect-ratio: 1 / 1;
	}

	&.magazineCard {
		.cardMedia {
			height: 100%;
		}
	}

	&.magazineHero {
		grid-column: span 2;
		grid-row: span 2;
	}

	&.magazineWide {
		grid-column: span 2;
	}

	&.magazineTall {
		grid-row: span 2;
	}

	&.museumCard {
		display: flex;
		flex-direction: column;
		border-radius: 16px;
		padding: 16px 16px 14px;
		background: var(--MI_THEME-panel);
		box-shadow: 0 6px 22px rgba(0, 0, 0, 0.08);
	}

	&.justifiedCard {
		min-width: 150px;
		max-width: 100%;
	}

	&.featuredCard {
		border-color: var(--MI_THEME-accent);
		box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12);

		.cardMedia {
			aspect-ratio: 4 / 3;
		}
	}

	&.cardSelected {
		border-color: var(--MI_THEME-accent);
		box-shadow: 0 0 0 3px var(--MI_THEME-accent);
	}

	&:hover {
		transform: translateY(-3px);
		box-shadow: 0 14px 30px rgba(0, 0, 0, 0.2);

		.thumbImg:not(.blurred) {
			transform: scale(1.045);
		}

		.museumImg:not(.blurred) {
			transform: scale(1.02);
		}

		.hoverFooter {
			opacity: 1;
		}
	}
}

.cardMedia {
	position: relative;
	width: 100%;
	overflow: hidden;
	background: var(--MI_THEME-bg);

	&.museumFrame {
		aspect-ratio: 4 / 3;
		border-radius: 10px;
		padding: 12px;
		box-sizing: border-box;
		border: solid 1px var(--MI_THEME-divider);
		display: flex;
		align-items: center;
		justify-content: center;
	}
}

.thumbImg {
	width: 100%;
	height: 100%;
	object-fit: cover;
	display: block;
	transition: transform 0.4s cubic-bezier(0.22, 1, 0.36, 1);

	&.museumImg {
		object-fit: contain;
		border-radius: 6px;
		filter: drop-shadow(0 6px 16px rgba(0, 0, 0, 0.18));
	}

	&.blurred {
		filter: blur(22px) saturate(1.1);
		transform: scale(1.14);
	}
}

/* ---------- Museum Caption Plate ---------- */
.museumPlate {
	display: flex;
	flex-direction: column;
	gap: 6px;
	padding-top: 12px;
	font-size: 0.8em;
}

.museumPlateTop {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
}

.museumNumber {
	font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
	font-size: 0.88em;
	font-weight: 700;
	letter-spacing: 0.12em;
	color: var(--MI_THEME-accent);
}

.museumMeta {
	display: inline-flex;
	align-items: center;
	gap: 10px;
	opacity: 0.72;
}

.museumTags {
	display: flex;
	flex-wrap: wrap;
	gap: 5px;
}

.museumTag {
	padding: 2px 8px;
	border-radius: 999px;
	background: var(--MI_THEME-bg);
	border: solid 1px var(--MI_THEME-divider);
	font-size: 0.9em;
	opacity: 0.88;
}

.effectOverlay {
	position: absolute;
	inset: 0;
	pointer-events: none;
}

.maskOverlay {
	position: absolute;
	inset: 0;
	background: rgba(10, 12, 18, 0.56);
	backdrop-filter: blur(10px);
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 12px;
	text-align: center;
	color: #fff;
}

.maskInner {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 6px;
}

.maskIconCircle {
	width: 38px;
	height: 38px;
	border-radius: 999px;
	background: rgba(255, 255, 255, 0.14);
	border: solid 1px rgba(255, 255, 255, 0.22);
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 1.15em;
}

.maskTitle {
	font-size: 0.85em;
	font-weight: 700;
	word-break: break-word;
}

.maskSub {
	font-size: 0.76em;
	opacity: 0.82;
}

.topLeftBadges {
	position: absolute;
	top: 10px;
	left: 10px;
	display: flex;
	flex-wrap: wrap;
	gap: 5px;
	z-index: 2;
}

.topRightBadges {
	position: absolute;
	top: 10px;
	right: 10px;
	display: flex;
	align-items: center;
	gap: 5px;
	z-index: 2;
}

.glassBadge {
	padding: 3px 8px;
	border-radius: 999px;
	background: rgba(12, 14, 22, 0.62);
	backdrop-filter: blur(8px);
	border: solid 1px rgba(255, 255, 255, 0.18);
	color: #fff;
	font-size: 0.72em;
	font-weight: 700;
	letter-spacing: 0.04em;
	display: inline-flex;
	align-items: center;
	gap: 3px;
}

.pinBadge {
	color: #fde68a;
}

.sensitiveBadge {
	color: var(--MI_THEME-warn);
	padding: 3px 7px;
	font-size: 0.86em;
}

.checkboxBadge {
	width: 24px;
	height: 24px;
	border-radius: 999px;
	border: solid 2px rgba(255, 255, 255, 0.9);
	background: rgba(12, 14, 22, 0.55);
	backdrop-filter: blur(6px);
	color: #fff;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	font-size: 0.82em;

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
	padding: 32px 12px 10px;
	background: linear-gradient(to top, rgba(8, 10, 16, 0.9) 0%, rgba(8, 10, 16, 0.45) 55%, rgba(8, 10, 16, 0) 100%);
	color: #fff;
	font-size: 0.78em;
	opacity: 0;
	transition: opacity 0.22s ease;
	display: flex;
	flex-direction: column;
	gap: 6px;
	z-index: 1;
}

.hoverTags {
	display: flex;
	flex-wrap: wrap;
	gap: 4px;
}

.hoverTag {
	padding: 2px 8px;
	border-radius: 999px;
	background: rgba(255, 255, 255, 0.18);
	backdrop-filter: blur(6px);
	border: solid 1px rgba(255, 255, 255, 0.14);
	font-weight: 600;
}

.hoverMeta {
	display: flex;
	align-items: center;
	justify-content: space-between;
	opacity: 0.9;
}

.metaItem {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	font-weight: 600;
}

.loadMoreWrap {
	display: flex;
	justify-content: center;
	padding-top: 10px;
}

/* ---------- Floating Glass Manage Dock ---------- */
.manageDockWrap {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 16px;
	z-index: 2000;
	padding: 0 16px;
	pointer-events: none;
}

.manageDock {
	pointer-events: auto;
	max-width: 1080px;
	margin: 0 auto;
	padding: 12px 16px;
	border-radius: 18px;
	background: var(--MI_THEME-acrylicPanel);
	backdrop-filter: var(--MI-blur, blur(18px));
	border: solid 1px var(--MI_THEME-divider);
	box-shadow: 0 14px 40px rgba(0, 0, 0, 0.3);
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

.selectedPill {
	padding: 4px 10px;
	border-radius: 999px;
	background: var(--MI_THEME-accentedBg);
	color: var(--MI_THEME-accent);
	font-weight: 700;
	font-size: 0.9em;
}
</style>
