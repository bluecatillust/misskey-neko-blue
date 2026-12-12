/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Font catalog and presets derived from MEGAMOJI (Copyright (c) zk-phi, MIT License).
 * TamanegiKaishoGeki is intentionally excluded per its standalone redistribution restriction.
 */

import mplus1BoldUrl from '../../../assets/emoji-maker/fonts/Mplus1-Bold.woff?url';
import mplus1BlackUrl from '../../../assets/emoji-maker/fonts/Mplus1-Black.woff?url';
import roundedMplusBoldUrl from '../../../assets/emoji-maker/fonts/m-plus-rounded-1c-v10-latin_japanese-700.woff?url';
import roundedMplusBlackUrl from '../../../assets/emoji-maker/fonts/m-plus-rounded-1c-v10-latin_japanese-900.woff?url';
import notoSerifBlackUrl from '../../../assets/emoji-maker/fonts/noto-serif-jp-v7-latin_japanese-900.woff?url';
import delaGothicUrl from '../../../assets/emoji-maker/fonts/DelaGothicOne-Regular.woff?url';
import akazukinPopUrl from '../../../assets/emoji-maker/fonts/AkazukiPOP.woff?url';
import zeroGothicUrl from '../../../assets/emoji-maker/fonts/ZeroGothic.woff?url';
import kurobaraCinderellaUrl from '../../../assets/emoji-maker/fonts/kurobara-cinderella.woff?url';
import hachiMaruPopUrl from '../../../assets/emoji-maker/fonts/HachiMaruPop-Regular.woff?url';
import chikaraYowakuUrl from '../../../assets/emoji-maker/fonts/ChikaraYowaku.woff?url';
import pixelMplusUrl from '../../../assets/emoji-maker/fonts/PixelMplus12-Bold.woff?url';
import gokubutoTogeTogeUrl from '../../../assets/emoji-maker/fonts/GokubutoTogeToge.woff?url';
import rampartUrl from '../../../assets/emoji-maker/fonts/RampartOne-Regular.woff?url';
import type {
	EmojiAnimationFormat,
	EmojiAspectPresetId,
	EmojiFontGroup,
	EmojiFontItem,
	EmojiTrimmingMode,
} from './types.js';

export const EMOJI_SIZE = 128;
export const ANIMATED_EMOJI_SIZE = 128;
export const BINARY_SIZE_LIMIT = 1024 * 1024;
export const FRAMERATE_MAX = 60;
export const FRAMECOUNT_MAX = 14;

export const FONT_COLOR_PALETTE: string[][] = [
	['#000000', '#3f3f3f', '#7f7f7f', '#bfbfbf', '#ffffff'],
	['#990009', '#996e00', '#014c00', '#00517f', '#000699', '#4c0099', '#7f0063'],
	['#ff000f', '#ffb700', '#03b200', '#0092e5', '#000aff', '#7f00ff', '#e500b3'],
	['#ff656f', '#fecd4c', '#04e500', '#32b5ff', '#656cff', '#b265ff', '#fe4cd7'],
];

export const PADDING_OPTIONS = [
	{ id: 'minimal', label: '極小 (推奨)', value: 0.02 },
	{ id: 'large', label: '大きめ (角丸対応)', value: 0.1 },
	{ id: 'none', label: 'なし', value: 0 },
] as const;

export const TRIMMING_OPTIONS: { id: string; label: string; value: EmojiTrimmingMode }[] = [
	{ id: 'fit', label: 'ぴっちり', value: '' },
	{ id: 'cover', label: 'はみだす (アス比維持)', value: 'cover' },
	{ id: 'contain', label: 'おさめる (アス比維持)', value: 'contain' },
	{ id: 'stretch', label: 'そのまま (長方形)', value: 'stretch' },
];

export const SPEED_OPTIONS = [
	{ id: 'step', label: 'コマ送り', value: 2.0 },
	{ id: 'slow', label: 'ゆっくり', value: 1.3 },
	{ id: 'normal', label: 'ふつう', value: 0.8 },
	{ id: 'fast', label: 'はやい', value: 0.3 },
] as const;

export const FORMAT_OPTIONS: { id: EmojiAnimationFormat; label: string }[] = [
	{ id: 'webp', label: 'Animated WebP (透過きれい・軽量)' },
	{ id: 'apng', label: 'APNG (透過きれい・可逆)' },
	{ id: 'gif', label: 'GIF (従来形式)' },
];

export const ASPECT_PRESETS: { id: EmojiAspectPresetId; label: string; ratio: number; description: string }[] = [
	{ id: '1:1', label: '1:1 (標準)', ratio: 1, description: '通常の正方形絵文字' },
	{ id: '2:1', label: '2:1 (横長ワイド)', ratio: 2, description: '2列幅のワイド絵文字向け' },
	{ id: '3:1', label: '3:1 (超横長ワイド)', ratio: 3, description: '3列幅のワイド絵文字向け' },
];

function createFontItem(
	id: string,
	label: string,
	family: string,
	url: string,
	copyright: string,
	licenseName: string,
): EmojiFontItem {
	return {
		id,
		label,
		family,
		value: `normal 1em '${family}'`,
		url,
		copyright,
		licenseName,
	};
}

export const EMOJI_FONT_GROUPS: EmojiFontGroup[] = [
	{
		label: '定番フォント',
		fonts: [
			createFontItem('mplus1-bold', 'ゴシック', 'NekoEmojiMplus1Bold', mplus1BoldUrl, 'The M+ FONTS Project Authors', 'SIL OFL 1.1 (without RFN)'),
			createFontItem('mplus1-black', 'ゴシック/極太', 'NekoEmojiMplus1Black', mplus1BlackUrl, 'The M+ FONTS Project Authors', 'SIL OFL 1.1 (without RFN)'),
			createFontItem('rounded-mplus-bold', '丸ゴ', 'NekoEmojiRoundedMPlusBold', roundedMplusBoldUrl, '自家製フォント工房', 'M+ Fonts License'),
			createFontItem('rounded-mplus-black', '丸ゴ/極太', 'NekoEmojiRoundedMPlusBlack', roundedMplusBlackUrl, '自家製フォント工房', 'M+ Fonts License'),
			createFontItem('noto-serif-black', '明朝', 'NekoEmojiNotoSerifBlack', notoSerifBlackUrl, 'The Noto Project Authors', 'SIL OFL 1.1 (without RFN)'),
		],
	},
	{
		label: 'デザインフォント',
		fonts: [
			createFontItem('dela-gothic', 'デラゴシック', 'NekoEmojiDelaGothic', delaGothicUrl, 'The Dela Gothic Project Authors', 'SIL OFL 1.1 (without RFN)'),
			createFontItem('akazukin-pop', 'あかずきんポップ', 'NekoEmojiAkazukinPOP', akazukinPopUrl, 'Kato Masashi', 'M+ Fonts License'),
			createFontItem('zero-gothic', '零ゴシック', 'NekoEmojiZeroGothic', zeroGothicUrl, 'フロップデザイン', 'SIL OFL 1.1 (without RFN)'),
			createFontItem('kurobara-cinderella', '黒薔薇シンデレラ', 'NekoEmojiKurobaraCinderella', kurobaraCinderellaUrl, 'MODI工場', 'M+ Fonts License'),
			createFontItem('hachimaru-pop', 'はちまるポップ', 'NekoEmojiHachiMaruPop', hachiMaruPopUrl, 'The Hachi Maru Pop Project Authors', 'SIL OFL 1.1 (without RFN)'),
			createFontItem('chikara-yowaku', '851チカラヨワク', 'NekoEmojiChikaraYowaku', chikaraYowakuUrl, '8:51:22 pm', '851フォント独自ライセンス'),
			createFontItem('pixel-mplus', 'PixelMplus', 'NekoEmojiPixelMplus', pixelMplusUrl, 'Itou Hiroki', 'M+ Fonts License'),
			createFontItem('gokubuto-togetoge', '極太トゲトゲ', 'NekoEmojiGokubutoTogeToge', gokubutoTogeTogeUrl, 'やっちゃん', 'SIL OFL 1.1 (without RFN)'),
			createFontItem('rampart', 'ランパート', 'NekoEmojiRampart', rampartUrl, 'The Rampart Project Authors', 'SIL OFL 1.1 (without RFN)'),
		],
	},
];

export const ALL_EMOJI_FONTS: EmojiFontItem[] = EMOJI_FONT_GROUPS.flatMap((group) => group.fonts);

const loadedFonts = new Map<string, Promise<void>>();
const loadedFontSet = new Set<string>();

export function isEmojiFontLoaded(fontId: string): boolean {
	return loadedFontSet.has(fontId);
}

/**
 * Loads the selected WOFF font on demand via the CSS Font Loading API.
 */
export function loadEmojiFont(font: EmojiFontItem): Promise<void> {
	if (loadedFontSet.has(font.id)) {
		return Promise.resolve();
	}
	const existing = loadedFonts.get(font.id);
	if (existing) {
		return existing;
	}

	const promise = (async () => {
		const fontFace = new FontFace(font.family, `url('${font.url}')`);
		const loaded = await fontFace.load();
		window.document.fonts.add(loaded);
		loadedFontSet.add(font.id);
	})().catch((err) => {
		loadedFonts.delete(font.id);
		throw err;
	});

	loadedFonts.set(font.id, promise);
	return promise;
}
