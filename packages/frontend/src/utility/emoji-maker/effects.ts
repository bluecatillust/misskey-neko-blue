/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Derived from MEGAMOJI (Copyright (c) zk-phi, MIT License).
 */

import { scaleCentered } from './canvas.js';
import { hsvToRgb } from './color.js';
import type { EmojiEffect } from './types.js';

export const OUTLINE_THICKNESS = 1 / 16;

export type EffectOption = {
	id: string;
	label: string;
	value: EmojiEffect;
};

export type EffectGroup = {
	label: string;
	effects: EffectOption[];
};

let lastGata = false;
const effectGatagata: EmojiEffect = (_keyframe, ctx, cellWidth, cellHeight) => {
	lastGata = !lastGata;
	ctx.translate(
		cellWidth / 2 + (Math.random() - 0.5) * 4,
		cellHeight / 2 + (Math.random() - 0.5) * 4,
	);
	ctx.rotate(lastGata ? -0.05 : 0.05);
	ctx.translate(-cellWidth / 2, -cellHeight / 2);
};

const effectZoom: EmojiEffect = (keyframe, ctx, cellWidth, cellHeight) => {
	const zoom = -0.5 * Math.sin(keyframe * 2 * Math.PI);
	ctx.transform(1 + zoom, 0, 0, 1 + zoom, (-cellWidth / 2) * zoom, (-cellHeight / 2) * zoom);
};

const effectRoulette: EmojiEffect = (keyframe, ctx, cellWidth, cellHeight) => {
	ctx.translate(cellWidth / 2, cellHeight / 2);
	ctx.rotate(Math.PI * 2 * keyframe);
	ctx.translate(-cellWidth / 2, -cellHeight / 2);
};

const effectNeruneru: EmojiEffect = (keyframe, ctx, cellWidth, cellHeight) => {
	ctx.translate(
		Math.cos(Math.PI * 2 * keyframe) * 0.05 * cellWidth,
		Math.sin(Math.PI * 2 * keyframe) * 0.05 * cellHeight,
	);
};

const effectYokoyure: EmojiEffect = (keyframe, ctx, cellWidth) => {
	ctx.translate(Math.sin(Math.PI * 2 * keyframe) * 0.05 * cellWidth, 0);
};

const effectTateyure: EmojiEffect = (keyframe, ctx, _cellWidth, cellHeight) => {
	ctx.translate(0, -Math.sin(Math.PI * 2 * keyframe) * 0.05 * cellHeight);
};

const effectYurayura: EmojiEffect = (keyframe, ctx, cellWidth, cellHeight) => {
	ctx.translate(cellWidth / 2, (cellHeight * 3) / 4);
	ctx.rotate(0.25 * Math.sin(keyframe * 2 * Math.PI));
	ctx.translate(-cellWidth / 2, (-cellHeight * 3) / 4);
};

const effectPatapata: EmojiEffect = (keyframe, ctx, cellWidth) => {
	ctx.transform(
		Math.cos(2 * Math.PI * keyframe),
		0,
		0,
		1,
		cellWidth * (0.5 - 0.5 * Math.cos(2 * Math.PI * keyframe)),
		0,
	);
};

const effectYatta: EmojiEffect = (keyframe, ctx, cellWidth, cellHeight) => {
	if (keyframe >= 0.5) {
		ctx.translate(cellWidth, 0);
		ctx.scale(-1, 1);
	}
	ctx.translate(cellWidth / 2, cellHeight / 2);
	ctx.rotate(0.1);
	ctx.translate(-cellWidth / 2, -cellHeight / 2);
	ctx.translate(0, (cellHeight / 16) * Math.sin(8 * Math.PI * keyframe));
};

const effectPoyon: EmojiEffect = (keyframe, ctx, cellWidth, cellHeight) => {
	if (keyframe < 0.4) {
		const kf = keyframe / 0.4;
		const ratio = Math.sin(Math.PI * kf) / 2;
		ctx.transform(
			1 + ratio,
			0,
			0,
			1 - ratio,
			(-ratio * cellWidth) / 2,
			(ratio * cellHeight * 3) / 4,
		);
	} else {
		const kf = (keyframe - 0.4) / 0.6;
		ctx.translate(0, (-cellHeight / 6) * Math.sin(Math.PI * kf));
	}
};

const effectMotimoti: EmojiEffect = (keyframe, ctx, cellWidth, cellHeight) => {
	const ratio = Math.sin((Math.PI * Math.abs(keyframe - 0.5)) / 0.5) / 4;
	ctx.transform(
		1 + ratio,
		0,
		0,
		1 - ratio,
		(-ratio * cellWidth) / 2,
		(ratio * cellHeight * 3) / 4,
	);
};

const effectNorinori: EmojiEffect = (keyframe, ctx, _cellWidth, cellHeight) => {
	const k = 1 / 4;
	const a = (2 * k - 1) / (k * k - k);
	const b = (1 - 2 * k * k) / (k * k - k);

	const kf = (keyframe % 0.5) * 2;
	const sign = keyframe < 0.5 ? -1 : 1;
	const ratio = (kf < k ? (-a * (kf ** 2) + -b * kf) : (a * (kf ** 2) + b * kf + 2)) / 6;

	ctx.transform(
		1,
		0,
		sign * ratio,
		1 - ratio,
		(-sign * ratio * cellHeight * 3) / 4,
		(ratio * cellHeight * 3) / 4,
	);
};

const effectBlink: EmojiEffect = (keyframe, ctx, cellWidth) => {
	if (keyframe >= 0.5) {
		ctx.translate(-cellWidth * 2, 0);
	}
};

const effectStraight: EmojiEffect = (keyframe, ctx, cellWidth, cellHeight) => {
	const scale = keyframe < 0.125
		? 1
		: keyframe < 0.875
			? (keyframe - 0.125) / 0.75
			: 1;
	scaleCentered(ctx, cellWidth, cellHeight, scale, scale);
};

const effectStamp: EmojiEffect = (keyframe, ctx, cellWidth, cellHeight) => {
	const kf = keyframe < 0.25
		? 1
		: keyframe < 0.75
			? (keyframe - 0.25) * 2
			: 1;
	const scale = 0.9 + 0.5 * Math.cos((Math.PI / 2) * kf);
	ctx.translate(cellWidth / 2, cellHeight / 2);
	ctx.rotate(-0.3);
	ctx.scale(scale, scale);
	ctx.translate(-cellWidth / 2, -cellHeight / 2);
};

const effectShadowRotate: EmojiEffect = (keyframe, ctx, targetWidth, targetHeight) => {
	const size = Math.min(targetWidth, targetHeight);
	const thickness = (size * OUTLINE_THICKNESS * 5) / 12;
	ctx.shadowColor = 'black';
	ctx.shadowOffsetY = Math.cos(2 * Math.PI * keyframe) * thickness;
	ctx.shadowOffsetX = Math.sin(2 * Math.PI * keyframe) * thickness;
};

const effectShadowBlur: EmojiEffect = (keyframe, ctx) => {
	ctx.shadowColor = `rgba(0, 0, 0, ${1 - keyframe})`;
	ctx.shadowBlur = 50 * keyframe;
};

const effectShadowNeon: EmojiEffect = (keyframe, ctx) => {
	const rgb = hsvToRgb({ h: Math.floor(keyframe * 360 * 4) % 360, s: 1, v: 1 });
	ctx.shadowColor = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
	ctx.shadowBlur = 10;
};

const effectBgTiritiri: EmojiEffect = (_keyframe, ctx, cellWidth, cellHeight) => {
	const imageData = ctx.getImageData(0, 0, cellWidth, cellHeight);
	const { data } = imageData;
	for (let row = 0; row < cellHeight; row += 1) {
		for (let col = 0; col < cellWidth; col += 1) {
			data[(row * cellWidth + col) * 4 + 3] = Math.floor(255 * Math.random());
		}
	}
	ctx.putImageData(imageData, 0, 0);
};

const effectBgPsych: EmojiEffect = (keyframe, ctx, cellWidth, cellHeight) => {
	const imageData = ctx.getImageData(0, 0, cellWidth, cellHeight);
	const { data } = imageData;
	const colorA = hsvToRgb({ h: Math.floor(keyframe * 360 * 4 + 180) % 360, s: 1, v: 1 });
	const colorB = hsvToRgb({ h: Math.floor(keyframe * 360 * 4 + 90) % 360, s: 1, v: 1 });
	const colorC = hsvToRgb({ h: Math.floor(keyframe * 360 * 4) % 360, s: 1, v: 1 });

	for (let row = 0; row < cellHeight; row += 1) {
		for (let col = 0; col < cellWidth; col += 1) {
			const idx = (row * cellWidth + col) * 4;
			const chosen = (row % 10 <= 5 && col % 10 >= 5)
				? colorA
				: ((row % 10 < 5) !== (col % 10 < 5))
					? colorB
					: colorC;
			data[idx] = chosen.r;
			data[idx + 1] = chosen.g;
			data[idx + 2] = chosen.b;
			data[idx + 3] = 255;
		}
	}
	ctx.putImageData(imageData, 0, 0);
};

const effectBgDizzy: EmojiEffect = (keyframe, ctx, cellWidth, cellHeight) => {
	const imageData = ctx.getImageData(0, 0, cellWidth, cellHeight);
	const { data } = imageData;
	const color = hsvToRgb({ h: (Math.floor(keyframe * 360 * 4) % 360) + 180, s: 1, v: 1 });

	for (let row = 0; row < cellHeight * cellWidth * 4; row += 4) {
		const mod = Math.floor(row / 4 + keyframe * 40) % 40;
		if (mod < 40 && mod > 20) {
			data[row] = color.r;
			data[row + 1] = color.g;
			data[row + 2] = color.b;
			data[row + 3] = 255;
		}
	}
	ctx.putImageData(imageData, 0, 0);
};

const effectFlip: EmojiEffect = (_keyframe, ctx, cellWidth) => {
	ctx.translate(cellWidth, 0);
	ctx.scale(-1, 1);
};

const effectFlipVertical: EmojiEffect = (_keyframe, ctx, _cellWidth, cellHeight) => {
	ctx.translate(0, cellHeight);
	ctx.scale(1, -1);
};

export const EFFECT_GROUPS: EffectGroup[] = [
	{
		label: '変形',
		effects: [
			{ id: 'gatagata', label: 'ガタガタ', value: effectGatagata },
			{ id: 'zoom', label: 'びょいんびょいん', value: effectZoom },
			{ id: 'roulette', label: 'ルーレット', value: effectRoulette },
			{ id: 'neruneru', label: 'ねるねる', value: effectNeruneru },
			{ id: 'yokoyure', label: '横ゆれ', value: effectYokoyure },
			{ id: 'tateyure', label: '縦ゆれ', value: effectTateyure },
			{ id: 'yurayura', label: 'ゆらゆら', value: effectYurayura },
			{ id: 'patapata', label: 'ぱたぱた', value: effectPatapata },
			{ id: 'yatta', label: 'ヤッタ', value: effectYatta },
			{ id: 'poyon', label: 'ぽよーん', value: effectPoyon },
			{ id: 'motimoti', label: 'もちもち', value: effectMotimoti },
			{ id: 'norinori', label: 'ノリノリ', value: effectNorinori },
			{ id: 'blink', label: 'BLINK', value: effectBlink },
			{ id: 'straight', label: '直球', value: effectStraight },
			{ id: 'stamp', label: 'スタンプ', value: effectStamp },
		],
	},
	{
		label: 'シャドウ',
		effects: [
			{ id: 'shadowRotate', label: 'ぐるぐる', value: effectShadowRotate },
			{ id: 'shadowBlur', label: 'ブラー', value: effectShadowBlur },
			{ id: 'shadowNeon', label: 'ネオン', value: effectShadowNeon },
		],
	},
];

export const BG_EFFECT_GROUPS: EffectGroup[] = [
	{
		label: '背景エフェクト',
		effects: [
			{ id: 'bgTiritiri', label: 'チリチリ', value: effectBgTiritiri },
			{ id: 'bgPsych', label: 'ディスコ', value: effectBgPsych },
			{ id: 'bgDizzy', label: 'サイケ', value: effectBgDizzy },
		],
	},
];

export const STATIC_EFFECT_GROUPS: EffectGroup[] = [
	{
		label: '反転',
		effects: [
			{ id: 'flip', label: '左右', value: effectFlip },
			{ id: 'flipVertical', label: '上下', value: effectFlipVertical },
		],
	},
];
