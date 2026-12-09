/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import type * as Misskey from 'misskey-js';

export const MEDIA_EFFECT_KINDS = [
	'sparkle',
	'magic-aura',
	'hologram',
	'pink-spotlight',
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
	'white-splash',
	'flash-text',
	'neko-blue',
] as const;

export type MediaEffectKind = typeof MEDIA_EFFECT_KINDS[number];

export const MEDIA_EFFECT_INTENSITIES = [
	'subtle',
	'normal',
	'vivid',
] as const;

export type MediaEffectIntensity = typeof MEDIA_EFFECT_INTENSITIES[number];

export const MEDIA_EFFECT_TEXT_STYLES = [
	'pop',
	'comic',
	'neon',
	'horror',
] as const;

export type MediaEffectTextStyle = typeof MEDIA_EFFECT_TEXT_STYLES[number];

export const MEDIA_EFFECT_TEXT_SPEEDS = [
	'slow',
	'normal',
	'fast',
] as const;

export type MediaEffectTextSpeed = typeof MEDIA_EFFECT_TEXT_SPEEDS[number];

export const MEDIA_EFFECT_TEXT_SIZES = [
	'small',
	'normal',
	'large',
] as const;

export type MediaEffectTextSize = typeof MEDIA_EFFECT_TEXT_SIZES[number];

export const MEDIA_EFFECT_SPOTLIGHT_COLORS = [
	'pink',
	'red',
	'orange',
	'yellow',
	'lime',
	'green',
	'cyan',
	'blue',
	'purple',
	'white',
	'live',
	'random',
] as const;

export type MediaEffectSpotlightColor = typeof MEDIA_EFFECT_SPOTLIGHT_COLORS[number];

export const MEDIA_EFFECT_SPOTLIGHT_SINGLE_COLORS: readonly MediaEffectSpotlightColor[] = [
	'pink',
	'red',
	'orange',
	'yellow',
	'lime',
	'green',
	'cyan',
	'blue',
	'purple',
	'white',
];

export const MEDIA_EFFECT_SPOTLIGHT_DYNAMIC_COLORS: readonly MediaEffectSpotlightColor[] = [
	'live',
	'random',
];

export const MEDIA_EFFECT_TEXT_MAX_LENGTH = 32;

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
	spotlightColor?: MediaEffectSpotlightColor;
	text?: string;
	textStyle?: MediaEffectTextStyle;
	textSpeed?: MediaEffectTextSpeed;
	textSize?: MediaEffectTextSize;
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

export const MEDIA_EFFECT_TEXT_STYLE_LABELS: Readonly<Record<MediaEffectTextStyle, string>> = {
	pop: 'ポップ',
	comic: 'コミック',
	neon: 'ネオン',
	horror: 'ホラー',
};

export const MEDIA_EFFECT_TEXT_STYLE_ICONS: Readonly<Record<MediaEffectTextStyle, string>> = {
	pop: '🎀',
	comic: '💥',
	neon: '⚡',
	horror: '🕯️',
};

export const MEDIA_EFFECT_TEXT_SPEED_LABELS: Readonly<Record<MediaEffectTextSpeed, string>> = {
	slow: 'ゆっくり',
	normal: 'ふつう',
	fast: 'はやい',
};

export const MEDIA_EFFECT_TEXT_SIZE_LABELS: Readonly<Record<MediaEffectTextSize, string>> = {
	small: '小さめ',
	normal: 'ふつう',
	large: '大きめ',
};

export const MEDIA_EFFECT_SPOTLIGHT_COLOR_LABELS: Readonly<Record<MediaEffectSpotlightColor, string>> = {
	pink: 'ピンク',
	red: '赤',
	orange: 'オレンジ',
	yellow: '黄',
	lime: '黄緑',
	green: '緑',
	cyan: '水色',
	blue: '青',
	purple: '紫',
	white: '白',
	live: 'ライブ（マルチ）',
	random: 'ランダム切替',
};

export const MEDIA_EFFECT_SPOTLIGHT_COLOR_SUMMARY_LABELS: Readonly<Record<MediaEffectSpotlightColor, string>> = {
	pink: 'ピンク',
	red: '赤',
	orange: 'オレンジ',
	yellow: '黄',
	lime: '黄緑',
	green: '緑',
	cyan: '水色',
	blue: '青',
	purple: '紫',
	white: '白',
	live: 'ライブ',
	random: 'ランダム切替',
};

export const MEDIA_EFFECT_SPOTLIGHT_COLOR_SWATCHES: Readonly<Record<MediaEffectSpotlightColor, string>> = {
	pink: '#ec4899',
	red: '#ef4444',
	orange: '#f97316',
	yellow: '#eab308',
	lime: '#84cc16',
	green: '#10b981',
	cyan: '#0ea5e9',
	blue: '#3b82f6',
	purple: '#a855f7',
	white: '#f8fafc',
	live: 'conic-gradient(#ec4899, #f97316, #eab308, #10b981, #0ea5e9, #a855f7, #ec4899)',
	random: 'linear-gradient(135deg, #ef4444 0 33%, #facc15 33% 66%, #3b82f6 66% 100%)',
};

export const FLASH_TEXT_FALLBACKS: Readonly<Record<MediaEffectTextStyle, readonly string[]>> = {
	pop: ['かわいい', '尊い', 'すき'],
	comic: ['ドドド', 'バンッ', 'ゴゴゴ'],
	neon: ['LIVE!', 'SPARKLE', '★'],
	horror: ['みて…', 'ここにいる'],
};

export const FLASH_TEXT_PRESET_EXAMPLES: readonly {
	readonly label: string;
	readonly text: string;
	readonly style: MediaEffectTextStyle;
}[] = [
	{ label: 'かわいい 尊い すき', text: 'かわいい 尊い すき', style: 'pop' },
	{ label: 'ドドド バンッ ゴゴゴ', text: 'ドドド バンッ ゴゴゴ', style: 'comic' },
	{ label: 'LIVE! SPARKLE ★', text: 'LIVE! SPARKLE ★', style: 'neon' },
	{ label: 'みて… ここにいる', text: 'みて… ここにいる', style: 'horror' },
];

export const MEDIA_EFFECT_LIST: readonly MediaEffectMeta[] = [
	{ id: 'sparkle', category: 'light', icon: '✨', scope: 'fullscreen', label: 'スパークル星屑', description: '強い十字光芒と多色の星屑が舞う万能演出' },
	{ id: 'magic-aura', category: 'light', icon: '🪄', scope: 'fullscreen', label: '魔法の粒子', description: '螺旋状に昇る発光粒子と淡い魔法オーラ' },
	{ id: 'hologram', category: 'light', icon: '🌈', scope: 'frame', label: 'ホログラム光沢', description: 'トレカのように斜めに走る虹色プリズム反射' },
	{ id: 'pink-spotlight', category: 'light', icon: '🔦', scope: 'fullscreen', label: 'スポットライト', description: '揺れる光束ビームと動く丸スポット光のステージ演出（10色＋ライブ／ランダム切替対応）' },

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
	{ id: 'white-splash', category: 'comic', icon: '💦', scope: 'frame', label: 'ホワイトスプラッシュ', description: '複数の白いインク飛沫が弾け、半透明でゆっくり消える演出' },
	{ id: 'flash-text', category: 'comic', icon: '💬', scope: 'frame', label: 'フラッシュ文字', description: '指定した文字（最大5ワード）が4スタイルでランダム出現' },

	{ id: 'neko-blue', category: 'neko', icon: '🐾', scope: 'fullscreen', label: 'neko.blue アクア肉球', description: '澄んだ青い光・水泡・光る肉球の独自演出' },
];

const MEDIA_EFFECT_MAP = new Map<MediaEffectKind, MediaEffectMeta>(
	MEDIA_EFFECT_LIST.map((item) => [item.id, item]),
);

const VALID_KINDS = new Set<string>(MEDIA_EFFECT_KINDS);
const VALID_INTENSITIES = new Set<string>(MEDIA_EFFECT_INTENSITIES);
const VALID_TEXT_STYLES = new Set<string>(MEDIA_EFFECT_TEXT_STYLES);
const VALID_TEXT_SPEEDS = new Set<string>(MEDIA_EFFECT_TEXT_SPEEDS);
const VALID_TEXT_SIZES = new Set<string>(MEDIA_EFFECT_TEXT_SIZES);
const VALID_SPOTLIGHT_COLORS = new Set<string>(MEDIA_EFFECT_SPOTLIGHT_COLORS);

export function sanitizeMediaEffectText(value: unknown): string | undefined {
	if (typeof value !== 'string') return undefined;
	let cleaned = '';
	for (const ch of value) {
		const code = ch.charCodeAt(0);
		cleaned += (code < 0x20 || code === 0x7f) ? ' ' : ch;
	}
	const trimmed = cleaned.trim().slice(0, MEDIA_EFFECT_TEXT_MAX_LENGTH);
	return trimmed.length > 0 ? trimmed : undefined;
}

export function parseFlashTextWords(
	rawText: string | null | undefined,
	style: MediaEffectTextStyle = 'pop',
): readonly string[] {
	const cleaned = sanitizeMediaEffectText(rawText) ?? '';
	const parts = cleaned
		.split(/[\s\u3000、,]+/)
		.map(s => s.trim().slice(0, 16))
		.filter(Boolean)
		.slice(0, 5);
	if (parts.length > 0) return parts;
	return FLASH_TEXT_FALLBACKS[style] ?? FLASH_TEXT_FALLBACKS.pop;
}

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
	const raw = value as {
		kind?: unknown;
		intensity?: unknown;
		spotlightColor?: unknown;
		text?: unknown;
		textStyle?: unknown;
		textSpeed?: unknown;
		textSize?: unknown;
	};
	if (typeof raw.kind !== 'string' || !VALID_KINDS.has(raw.kind)) return null;
	const kind = raw.kind as MediaEffectKind;
	const intensity: MediaEffectIntensity = typeof raw.intensity === 'string' && VALID_INTENSITIES.has(raw.intensity)
		? raw.intensity as MediaEffectIntensity
		: 'normal';

	if (kind === 'pink-spotlight') {
		const spotlightColor: MediaEffectSpotlightColor =
			typeof raw.spotlightColor === 'string' && VALID_SPOTLIGHT_COLORS.has(raw.spotlightColor)
				? raw.spotlightColor as MediaEffectSpotlightColor
				: 'pink';
		return {
			kind,
			intensity,
			spotlightColor,
		};
	}

	if (kind !== 'flash-text') {
		return {
			kind,
			intensity,
		};
	}

	const text = sanitizeMediaEffectText(raw.text);
	const textStyle: MediaEffectTextStyle = typeof raw.textStyle === 'string' && VALID_TEXT_STYLES.has(raw.textStyle)
		? raw.textStyle as MediaEffectTextStyle
		: 'pop';
	const textSpeed: MediaEffectTextSpeed = typeof raw.textSpeed === 'string' && VALID_TEXT_SPEEDS.has(raw.textSpeed)
		? raw.textSpeed as MediaEffectTextSpeed
		: 'normal';
	const textSize: MediaEffectTextSize = typeof raw.textSize === 'string' && VALID_TEXT_SIZES.has(raw.textSize)
		? raw.textSize as MediaEffectTextSize
		: 'normal';

	const result: MediaEffectConfig = {
		kind,
		intensity,
		textStyle,
		textSpeed,
		textSize,
	};
	if (text !== undefined) {
		result.text = text;
	}
	return result;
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
	if (effect.kind === 'pink-spotlight') {
		const colorLabel = MEDIA_EFFECT_SPOTLIGHT_COLOR_SUMMARY_LABELS[effect.spotlightColor ?? 'pink'];
		return `${meta.label}（${MEDIA_EFFECT_INTENSITY_LABELS[effect.intensity]}・${colorLabel}）`;
	}
	if (effect.kind === 'flash-text') {
		const styleLabel = MEDIA_EFFECT_TEXT_STYLE_LABELS[effect.textStyle ?? 'pop'];
		return `${meta.label}（${MEDIA_EFFECT_INTENSITY_LABELS[effect.intensity]}・${styleLabel}）`;
	}
	return `${meta.label}（${MEDIA_EFFECT_INTENSITY_LABELS[effect.intensity]}）`;
}

export function formatMediaEffectTooltip(effect: MediaEffectConfig | null | undefined): string {
	if (effect == null) return '';
	return `アニメエフェクト: ${formatMediaEffectSummary(effect)}`;
}

export function selectInitialMediaEffectFileIndex(
	files: readonly Pick<Misskey.entities.DriveFile, 'type' | 'isSensitive' | 'properties'>[],
): number {
	const firstPublicEffected = files.findIndex((file) =>
		!file.isSensitive && getDriveFileMediaEffect(file) != null,
	);
	if (firstPublicEffected !== -1) return firstPublicEffected;

	return files.findIndex((file) => getDriveFileMediaEffect(file) != null);
}

export function resolveMediaEffectSwipeAxis(dx: number, dy: number): 'x' | 'y' | null {
	const absX = Math.abs(dx);
	const absY = Math.abs(dy);
	if (absX < 10 && absY < 10) return null;
	if (absX > absY * 1.15) return 'x';
	return 'y';
}

export function resolveMediaEffectSwipeDelta(dx: number, elapsedMs: number): -1 | 0 | 1 {
	const absX = Math.abs(dx);
	if (absX >= 48 || (absX >= 24 && elapsedMs >= 0 && elapsedMs <= 260)) {
		return dx < 0 ? 1 : -1;
	}
	return 0;
}

export function clampMediaEffectSwipeOffset(dx: number, maxOffset = 120): number {
	if (maxOffset <= 0) return 0;
	const sign = dx < 0 ? -1 : 1;
	const absX = Math.abs(dx);
	const softLimit = maxOffset * 0.65;
	if (absX <= softLimit) {
		return dx;
	}
	const damped = softLimit + (absX - softLimit) * 0.35;
	return sign * Math.min(maxOffset, damped);
}
