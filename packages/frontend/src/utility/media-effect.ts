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
	'seasonal-limited',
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

export const MEDIA_EFFECT_SEASONAL_IDS = [
	'new-year',
	'setsubun',
	'valentine',
	'cat-day',
	'hinamatsuri',
	'kodomo-no-hi',
	'fresh-green',
	'rainy-season',
	'tanabata',
	'summer-beach',
	'summer-festival',
	'tsukimi',
	'halloween',
	'autumn-leaves',
	'christmas',
] as const;

export type MediaEffectSeasonalId = typeof MEDIA_EFFECT_SEASONAL_IDS[number];

export type MediaEffectSeasonalMeta = {
	readonly id: MediaEffectSeasonalId;
	readonly icon: string;
	readonly label: string;
	readonly description: string;
	readonly startMonth: number;
	readonly startDay: number;
	readonly endMonth: number;
	readonly endDay: number;
	readonly glow: readonly [string, string];
	readonly spark: readonly [string, string, string];
};

export const MEDIA_EFFECT_SEASONAL_LIST: readonly MediaEffectSeasonalMeta[] = [
	{ id: 'new-year', icon: '🎍', label: 'お正月', description: '鏡餅・独楽・羽根・紅白梅・金箔・青い招き猫のお正月演出', startMonth: 1, startDay: 1, endMonth: 1, endDay: 8, glow: ['rgba(250, 204, 21, 0.22)', 'rgba(239, 68, 68, 0.14)'], spark: ['#fde047', '#f59e0b', '#fb7185'] },
	{ id: 'setsubun', icon: '👹', label: '節分', description: '福豆・恵方巻・赤鬼／青鬼・柊の節分演出', startMonth: 2, startDay: 1, endMonth: 2, endDay: 3, glow: ['rgba(249, 115, 22, 0.2)', 'rgba(59, 130, 246, 0.14)'], spark: ['#fdba74', '#fb923c', '#60a5fa'] },
	{ id: 'valentine', icon: '🍫', label: 'バレンタイン', description: 'チョコ・リボン・肉球チョコ・ハートの甘い演出', startMonth: 2, startDay: 7, endMonth: 2, endDay: 14, glow: ['rgba(244, 114, 182, 0.22)', 'rgba(251, 191, 36, 0.14)'], spark: ['#f472b6', '#fda4af', '#fde047'] },
	{ id: 'cat-day', icon: '🐱', label: '猫の日', description: '猫シルエット・鈴・魚・毛糸玉・青い肉球の猫の日演出', startMonth: 2, startDay: 20, endMonth: 2, endDay: 22, glow: ['rgba(56, 189, 248, 0.24)', 'rgba(99, 102, 241, 0.14)'], spark: ['#38bdf8', '#7dd3fc', '#fde047'] },
	{ id: 'hinamatsuri', icon: '🎎', label: 'ひな祭り', description: '桃の花・ひなあられ・菱餅・ぼんぼりのひな祭り演出', startMonth: 2, startDay: 25, endMonth: 3, endDay: 3, glow: ['rgba(244, 114, 182, 0.2)', 'rgba(134, 239, 172, 0.14)'], spark: ['#f9a8d4', '#fde047', '#86efac'] },
	{ id: 'kodomo-no-hi', icon: '🎏', label: 'こどもの日', description: '鯉のぼり・兜・柏餅・菖蒲の爽やかな五月晴れ演出', startMonth: 4, startDay: 28, endMonth: 5, endDay: 5, glow: ['rgba(56, 189, 248, 0.2)', 'rgba(34, 197, 94, 0.15)'], spark: ['#38bdf8', '#4ade80', '#facc15'] },
	{ id: 'fresh-green', icon: '🌿', label: '新緑', description: '若葉・クローバー・木漏れ日・白い花の新緑演出', startMonth: 5, startDay: 15, endMonth: 5, endDay: 25, glow: ['rgba(74, 222, 128, 0.22)', 'rgba(250, 204, 21, 0.14)'], spark: ['#86efac', '#4ade80', '#fef08a'] },
	{ id: 'rainy-season', icon: '💠', label: 'あじさい', description: '青・紫・水色の紫陽花とてるてる坊主の梅雨演出', startMonth: 6, startDay: 10, endMonth: 6, endDay: 25, glow: ['rgba(96, 165, 250, 0.22)', 'rgba(192, 132, 252, 0.16)'], spark: ['#93c5fd', '#c4b5fd', '#7dd3fc'] },
	{ id: 'tanabata', icon: '🎋', label: '七夕', description: '五色の短冊・笹の葉・天の川の星の七夕演出', startMonth: 7, startDay: 1, endMonth: 7, endDay: 7, glow: ['rgba(99, 102, 241, 0.22)', 'rgba(56, 189, 248, 0.16)'], spark: ['#fde047', '#7dd3fc', '#f472b6'] },
	{ id: 'summer-beach', icon: '🏖️', label: 'サマービーチ', description: '貝殻・ヒトデ・浮き輪・スイカ・イルカ・泡の夏海演出', startMonth: 8, startDay: 1, endMonth: 8, endDay: 15, glow: ['rgba(14, 165, 233, 0.22)', 'rgba(251, 191, 36, 0.14)'], spark: ['#38bdf8', '#7dd3fc', '#fde047'] },
	{ id: 'summer-festival', icon: '🏮', label: '夏祭り', description: '金魚・水ヨーヨー・うちわ・提灯・青い金魚の縁日演出', startMonth: 8, startDay: 16, endMonth: 8, endDay: 25, glow: ['rgba(249, 115, 22, 0.22)', 'rgba(239, 68, 68, 0.14)'], spark: ['#fbbf24', '#fb7185', '#38bdf8'] },
	{ id: 'tsukimi', icon: '🌕', label: 'お月見', description: '満月・お月見団子・ススキ・月うさぎのお月見演出', startMonth: 9, startDay: 15, endMonth: 9, endDay: 30, glow: ['rgba(250, 204, 21, 0.24)', 'rgba(99, 102, 241, 0.14)'], spark: ['#fef08a', '#fbbf24', '#c7d2fe'] },
	{ id: 'halloween', icon: '🎃', label: 'ハロウィン', description: 'かぼちゃ・おばけ・コウモリ・キャンディ・黒猫のハロウィン演出', startMonth: 10, startDay: 18, endMonth: 10, endDay: 31, glow: ['rgba(168, 85, 247, 0.24)', 'rgba(249, 115, 22, 0.18)'], spark: ['#fb923c', '#c084fc', '#fde047'] },
	{ id: 'autumn-leaves', icon: '🍁', label: '紅葉', description: '赤・橙・黄のもみじ・イチョウが舞う秋の紅葉演出', startMonth: 11, startDay: 10, endMonth: 11, endDay: 25, glow: ['rgba(234, 88, 12, 0.22)', 'rgba(234, 179, 8, 0.16)'], spark: ['#fb923c', '#facc15', '#f87171'] },
	{ id: 'christmas', icon: '🎄', label: 'クリスマス', description: 'オーナメント・柊・ベル・サンタ帽・星・雪結晶のクリスマス演出', startMonth: 12, startDay: 11, endMonth: 12, endDay: 25, glow: ['rgba(250, 204, 21, 0.22)', 'rgba(220, 38, 38, 0.16)'], spark: ['#fde047', '#f87171', '#4ade80'] },
];

const MEDIA_EFFECT_SEASONAL_MAP = new Map<MediaEffectSeasonalId, MediaEffectSeasonalMeta>(
	MEDIA_EFFECT_SEASONAL_LIST.map((item) => [item.id, item]),
);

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
	seasonalId?: MediaEffectSeasonalId;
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
	{ id: 'seasonal-limited', category: 'neko', icon: '🎁', scope: 'fullscreen', label: '期間限定', description: '季節イベントの開催期間中だけ設定できる特別演出' },
];

export const MEDIA_EFFECT_PERMANENT_LIST: readonly MediaEffectMeta[] = MEDIA_EFFECT_LIST.filter(
	(item) => item.id !== 'seasonal-limited',
);

const MEDIA_EFFECT_MAP = new Map<MediaEffectKind, MediaEffectMeta>(
	MEDIA_EFFECT_LIST.map((item) => [item.id, item]),
);

const VALID_KINDS = new Set<string>(MEDIA_EFFECT_KINDS);
const VALID_INTENSITIES = new Set<string>(MEDIA_EFFECT_INTENSITIES);
const VALID_TEXT_STYLES = new Set<string>(MEDIA_EFFECT_TEXT_STYLES);
const VALID_TEXT_SPEEDS = new Set<string>(MEDIA_EFFECT_TEXT_SPEEDS);
const VALID_TEXT_SIZES = new Set<string>(MEDIA_EFFECT_TEXT_SIZES);
const VALID_SPOTLIGHT_COLORS = new Set<string>(MEDIA_EFFECT_SPOTLIGHT_COLORS);
const VALID_SEASONAL_IDS = new Set<string>(MEDIA_EFFECT_SEASONAL_IDS);

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

export function getJstMonthDay(now: Date = new Date()): { month: number; day: number } {
	const jst = new Date(now.getTime() + JST_OFFSET_MS);
	return {
		month: jst.getUTCMonth() + 1,
		day: jst.getUTCDate(),
	};
}

function isSeasonalMetaActiveOn(meta: MediaEffectSeasonalMeta, month: number, day: number): boolean {
	const key = month * 100 + day;
	const start = meta.startMonth * 100 + meta.startDay;
	const end = meta.endMonth * 100 + meta.endDay;
	if (start <= end) {
		return key >= start && key <= end;
	}
	return key >= start || key <= end;
}

export function getMediaEffectSeasonalMeta(id: MediaEffectSeasonalId): MediaEffectSeasonalMeta {
	return MEDIA_EFFECT_SEASONAL_MAP.get(id)!;
}

export function formatSeasonalDateRange(meta: Pick<MediaEffectSeasonalMeta, 'startMonth' | 'startDay' | 'endMonth' | 'endDay'>): string {
	return `${meta.startMonth}/${meta.startDay}〜${meta.endMonth}/${meta.endDay}`;
}

export function resolveSeasonalLimitedMediaEffectState(now: Date = new Date()): {
	active: MediaEffectSeasonalMeta | null;
	next: MediaEffectSeasonalMeta;
} {
	const { month, day } = getJstMonthDay(now);
	for (const meta of MEDIA_EFFECT_SEASONAL_LIST) {
		if (isSeasonalMetaActiveOn(meta, month, day)) {
			return { active: meta, next: meta };
		}
	}
	const key = month * 100 + day;
	for (const meta of MEDIA_EFFECT_SEASONAL_LIST) {
		if (meta.startMonth * 100 + meta.startDay > key) {
			return { active: null, next: meta };
		}
	}
	return { active: null, next: MEDIA_EFFECT_SEASONAL_LIST[0] };
}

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
		seasonalId?: unknown;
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

	if (kind === 'seasonal-limited') {
		if (typeof raw.seasonalId !== 'string' || !VALID_SEASONAL_IDS.has(raw.seasonalId)) {
			return null;
		}
		return {
			kind,
			intensity,
			seasonalId: raw.seasonalId as MediaEffectSeasonalId,
		};
	}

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
	if (effect.kind === 'seasonal-limited' && effect.seasonalId != null) {
		const seasonalMeta = MEDIA_EFFECT_SEASONAL_MAP.get(effect.seasonalId);
		if (seasonalMeta != null) {
			return `期間限定：${seasonalMeta.label}（${MEDIA_EFFECT_INTENSITY_LABELS[effect.intensity]}）`;
		}
	}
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
