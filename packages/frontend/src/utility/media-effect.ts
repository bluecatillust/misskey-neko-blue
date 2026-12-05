/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import type * as Misskey from 'misskey-js';

export const MEDIA_EFFECT_KINDS = [
	'sparkle',
	'magic-aura',
	'hologram',
	'fireworks',
	'confetti',
	'heart-shower',
	'sakura-storm',
	'crystal-snow',
	'rain-ripples',
	'ember-flame',
	'shooting-stars',
	'speed-lines',
	'cyber-neon',
	'lightning',
	'neko-blue',
] as const;

export type MediaEffectKind = typeof MEDIA_EFFECT_KINDS[number];

export const MEDIA_EFFECT_INTENSITIES = [
	'subtle',
	'normal',
	'vivid',
] as const;

export type MediaEffectIntensity = typeof MEDIA_EFFECT_INTENSITIES[number];

export const MEDIA_EFFECT_CATEGORIES = [
	'light',
	'celebration',
	'nature',
	'comic',
	'neko',
] as const;

export type MediaEffectCategory = typeof MEDIA_EFFECT_CATEGORIES[number];

export type MediaEffectScope = 'frame' | 'fullscreen';

export type MediaEffectConfig = {
	kind: MediaEffectKind;
	intensity: MediaEffectIntensity;
};

export type MediaEffectMeta = {
	readonly id: MediaEffectKind;
	readonly category: MediaEffectCategory;
	readonly icon: string;
	readonly scope: MediaEffectScope;
	readonly label: string;
	readonly description: string;
};

export const MEDIA_EFFECT_CATEGORY_LABELS: Readonly<Record<MediaEffectCategory, string>> = {
	light: '光・キラキラ',
	celebration: 'お祝い',
	nature: '情景・自然',
	comic: 'コミック',
	neko: 'neko.blue',
};

export const MEDIA_EFFECT_INTENSITY_LABELS: Readonly<Record<MediaEffectIntensity, string>> = {
	subtle: '控えめ',
	normal: '標準',
	vivid: '派手',
};

export const MEDIA_EFFECT_LIST: readonly MediaEffectMeta[] = [
	{ id: 'sparkle', category: 'light', icon: '✨', scope: 'fullscreen', label: 'スパークル星屑', description: '強い十字光芒と多色の星屑が舞う万能演出' },
	{ id: 'magic-aura', category: 'light', icon: '🪄', scope: 'fullscreen', label: '魔法の粒子', description: '螺旋状に昇る発光粒子と淡い魔法オーラ' },
	{ id: 'hologram', category: 'light', icon: '🌈', scope: 'frame', label: 'ホログラム光沢', description: 'トレカのように斜めに走る虹色プリズム反射' },

	{ id: 'fireworks', category: 'celebration', icon: '🎆', scope: 'fullscreen', label: '大輪花火', description: '打ち上げ＆多層に咲く鮮やかなメイン花火' },
	{ id: 'confetti', category: 'celebration', icon: '🎉', scope: 'fullscreen', label: 'クラッカー紙吹雪', description: '左右から弾け飛ぶ3D回転リボン＆紙吹雪' },
	{ id: 'heart-shower', category: 'celebration', icon: '💖', scope: 'fullscreen', label: 'ハートシャワー', description: '発光パステルハートと星がふわっと湧き上がる' },

	{ id: 'sakura-storm', category: 'nature', icon: '🌸', scope: 'fullscreen', label: '華やかな桜吹雪', description: '手前ボケ含む3層奥行きの桜吹雪＆ピンク光' },
	{ id: 'crystal-snow', category: 'nature', icon: '❄️', scope: 'fullscreen', label: '輝く雪＆ボケ光', description: '繊細な結晶と幻想的な玉ボケ・冷たい光彩' },
	{ id: 'rain-ripples', category: 'nature', icon: '🌧️', scope: 'frame', label: '雨＋水滴・波紋', description: '斜めの雨筋・ガラス水滴・下辺の波紋と飛沫' },
	{ id: 'ember-flame', category: 'nature', icon: '🔥', scope: 'fullscreen', label: '炎の火の粉', description: '熱気で揺らぐ赤橙グローと舞い上がる火の粉' },
	{ id: 'shooting-stars', category: 'nature', icon: '🌠', scope: 'fullscreen', label: '星空・流れ星', description: '瞬く星空と鮮やかな尾を引く流れ星' },

	{ id: 'speed-lines', category: 'comic', icon: '💥', scope: 'frame', label: '集中線・スピード線', description: '中央を抜いて周囲から脈打つ漫画風集中線' },
	{ id: 'cyber-neon', category: 'comic', icon: '⚡', scope: 'frame', label: 'サイバー・ネオン', description: 'ネオン枠・デジタル粒子・走査パルス演出' },
	{ id: 'lightning', category: 'comic', icon: '🌩️', scope: 'frame', label: '雷撃・サンダー', description: '縁を走る分岐稲妻アークと青白い電撃火花' },

	{ id: 'neko-blue', category: 'neko', icon: '🐾', scope: 'fullscreen', label: 'neko.blue アクア肉球', description: '澄んだ青い光・水泡・光る肉球の独自演出' },
];

const MEDIA_EFFECT_MAP = new Map<MediaEffectKind, MediaEffectMeta>(
	MEDIA_EFFECT_LIST.map((item) => [item.id, item]),
);

const VALID_KINDS = new Set<string>(MEDIA_EFFECT_KINDS);
const VALID_INTENSITIES = new Set<string>(MEDIA_EFFECT_INTENSITIES);

export function isMediaEffectSupportedMime(type: string | null | undefined): boolean {
	if (typeof type !== 'string') return false;
	return type.startsWith('image/') || type.startsWith('video/');
}

export function isMediaEffectSupportedFile(file: Pick<Misskey.entities.DriveFile, 'type'> | null | undefined): boolean {
	if (file == null) return false;
	return isMediaEffectSupportedMime(file.type);
}

export function canEditDriveFileMediaEffect(
	file: Pick<Misskey.entities.DriveFile, 'type' | 'userId' | 'user'> | null | undefined,
	meId: string | null | undefined,
	options?: { allowMissingUserId?: boolean },
): boolean {
	if (file == null || meId == null) return false;
	if (!isMediaEffectSupportedMime(file.type)) return false;
	if (file.user != null && file.user.host != null) return false;
	if (file.userId == null) {
		return options?.allowMissingUserId === true;
	}
	return file.userId === meId;
}

export function normalizeMediaEffect(value: unknown): MediaEffectConfig | null {
	if (value == null || typeof value !== 'object') return null;
	const raw = value as { kind?: unknown; intensity?: unknown };
	if (typeof raw.kind !== 'string' || !VALID_KINDS.has(raw.kind)) return null;
	const intensity: MediaEffectIntensity = typeof raw.intensity === 'string' && VALID_INTENSITIES.has(raw.intensity)
		? raw.intensity as MediaEffectIntensity
		: 'normal';
	return {
		kind: raw.kind as MediaEffectKind,
		intensity,
	};
}

export function getDriveFileMediaEffect(
	file: Pick<Misskey.entities.DriveFile, 'type' | 'properties'> | null | undefined,
): MediaEffectConfig | null {
	if (file == null || !isMediaEffectSupportedMime(file.type)) return null;
	return normalizeMediaEffect(file.properties?.mediaEffect);
}

export function getMediaEffectMeta(kind: MediaEffectKind): MediaEffectMeta {
	return MEDIA_EFFECT_MAP.get(kind)!;
}

export function formatMediaEffectSummary(effect: MediaEffectConfig | null | undefined): string {
	if (effect == null) return 'なし';
	const meta = MEDIA_EFFECT_MAP.get(effect.kind);
	if (meta == null) return 'なし';
	return `${meta.label}（${MEDIA_EFFECT_INTENSITY_LABELS[effect.intensity]}）`;
}

export function formatMediaEffectTooltip(effect: MediaEffectConfig | null | undefined): string {
	if (effect == null) return '';
	return `エフェクト: ${formatMediaEffectSummary(effect)}`;
}
