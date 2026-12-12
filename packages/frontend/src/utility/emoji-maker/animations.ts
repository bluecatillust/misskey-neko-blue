/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Derived from MEGAMOJI (Copyright (c) zk-phi, MIT License).
 */

import { fixDrawImage, flipContext } from './canvas.js';
import type { EmojiAnimation } from './types.js';

export type AnimationOption = {
	id: string;
	label: string;
	value: EmojiAnimation;
};

const animationScroll: EmojiAnimation = (
	keyframe,
	ctx,
	image,
	offsetH,
	offsetV,
	width,
	height,
	cellWidth,
	cellHeight,
) => {
	const kf = (keyframe + 0.5) % 1;
	for (let i = 0; i < 3; i += 1) {
		fixDrawImage(
			ctx,
			image,
			offsetH,
			offsetV,
			width,
			height,
			(cellWidth / 2) * i - (cellWidth / 2) * kf,
			cellHeight / 4,
			cellWidth / 2,
			cellHeight / 2,
		);
	}
};

const animationScrollVertical: EmojiAnimation = (
	keyframe,
	ctx,
	image,
	offsetH,
	offsetV,
	width,
	height,
	cellWidth,
	cellHeight,
) => {
	const kf = 1 - ((keyframe + 0.5) % 1);
	for (let i = 0; i < 3; i += 1) {
		fixDrawImage(
			ctx,
			image,
			offsetH,
			offsetV,
			width,
			height,
			cellWidth / 4,
			(cellHeight / 2) * i - (cellHeight / 2) * kf,
			cellWidth / 2,
			cellHeight / 2,
		);
	}
};

const animationPassing: EmojiAnimation = (
	keyframe,
	ctx,
	image,
	offsetH,
	offsetV,
	width,
	height,
	cellWidth,
	cellHeight,
) => {
	const kf = (keyframe + 0.5) % 1;
	for (let i = 0; i < 3; i += 1) {
		fixDrawImage(
			ctx,
			image,
			offsetH,
			offsetV,
			width,
			height / 2,
			(cellWidth / 2) * i - (cellWidth / 2) * kf,
			cellHeight / 4,
			cellWidth / 2,
			cellHeight / 4,
		);
		fixDrawImage(
			ctx,
			image,
			offsetH,
			offsetV + height / 2,
			width,
			height / 2,
			-cellWidth / 2 + (cellWidth / 2) * i + (cellWidth / 2) * kf,
			cellHeight / 2,
			cellWidth / 2,
			cellHeight / 4,
		);
	}
};

const animationPassingVertical: EmojiAnimation = (
	keyframe,
	ctx,
	image,
	offsetH,
	offsetV,
	width,
	height,
	cellWidth,
	cellHeight,
) => {
	const kf = (keyframe + 0.5) % 1;
	for (let i = 0; i < 3; i += 1) {
		fixDrawImage(
			ctx,
			image,
			offsetH,
			offsetV,
			width / 2,
			height,
			cellWidth / 4,
			(cellHeight / 2) * i - (cellHeight / 2) * kf,
			cellWidth / 4,
			cellHeight / 2,
		);
		fixDrawImage(
			ctx,
			image,
			offsetH + width / 2,
			offsetV,
			width / 2,
			height,
			cellWidth / 2,
			-cellHeight / 2 + (cellHeight / 2) * i + (cellHeight / 2) * kf,
			cellWidth / 4,
			cellHeight / 2,
		);
	}
};

const animationEkken: EmojiAnimation = (
	keyframe,
	ctx,
	image,
	offsetH,
	offsetV,
	width,
	height,
	cellWidth,
	cellHeight,
) => {
	fixDrawImage(
		ctx,
		image,
		offsetH,
		offsetV,
		width,
		height,
		(cellWidth / 2) * (1 - keyframe / 2),
		(cellHeight / 2) * (1 - keyframe / 2),
		(cellWidth / 2) * keyframe,
		(cellHeight / 2) * keyframe,
	);
	fixDrawImage(
		ctx,
		image,
		offsetH,
		offsetV,
		width / 2,
		height,
		(cellWidth / 4) * (1 - keyframe),
		cellHeight / 4,
		cellWidth / 4,
		cellHeight / 2,
	);
	fixDrawImage(
		ctx,
		image,
		offsetH + width / 2,
		offsetV,
		width / 2,
		height,
		cellWidth / 2 + (cellWidth / 4) * keyframe,
		cellHeight / 4,
		cellWidth / 4,
		cellHeight / 2,
	);
};

const animationEkkenVertical: EmojiAnimation = (
	keyframe,
	ctx,
	image,
	offsetH,
	offsetV,
	width,
	height,
	cellWidth,
	cellHeight,
) => {
	fixDrawImage(
		ctx,
		image,
		offsetH,
		offsetV,
		width,
		height,
		(cellWidth / 2) * (1 - keyframe / 2),
		(cellHeight / 2) * (1 - keyframe / 2),
		(cellWidth * keyframe) / 2,
		(cellHeight * keyframe) / 2,
	);
	fixDrawImage(
		ctx,
		image,
		offsetH,
		offsetV,
		width,
		height / 2,
		cellWidth / 4,
		(cellHeight / 4) * (1 - keyframe),
		cellWidth / 2,
		cellHeight / 4,
	);
	fixDrawImage(
		ctx,
		image,
		offsetH,
		offsetV + height / 2,
		width,
		height / 2,
		cellWidth / 4,
		cellHeight / 2 + (cellHeight / 4) * keyframe,
		cellWidth / 2,
		cellHeight / 4,
	);
};

const animationScrollFull: EmojiAnimation = (
	keyframe,
	ctx,
	image,
	_offsetH,
	offsetV,
	width,
	height,
	cellWidth,
	cellHeight,
) => {
	const kf = (keyframe + 0.75) % 1;
	const ratio = (cellWidth / 2) / width;
	const srcWidth = image.width + width;
	let x = -kf * srcWidth;
	while (x < width * 2) {
		fixDrawImage(
			ctx,
			image,
			0,
			offsetV,
			srcWidth,
			height,
			x * ratio,
			cellHeight / 4,
			srcWidth * ratio,
			cellHeight / 2,
		);
		x += srcWidth;
	}
};

const animationKanpai: EmojiAnimation = (
	keyframe,
	ctx,
	image,
	offsetH,
	offsetV,
	width,
	height,
	cellWidth,
	cellHeight,
) => {
	const size = 0.6 - 0.6 * Math.sin(Math.PI * keyframe);
	flipContext(ctx, cellWidth);
	fixDrawImage(
		ctx,
		image,
		offsetH,
		offsetV,
		width,
		height,
		(cellWidth / 2) * (1.5 - size),
		cellHeight / 4,
		cellWidth / 2,
		cellHeight / 2,
	);
	flipContext(ctx, cellWidth);
	fixDrawImage(
		ctx,
		image,
		offsetH,
		offsetV,
		width,
		height,
		(cellWidth / 2) * (1.5 - size),
		cellHeight / 4,
		cellWidth / 2,
		cellHeight / 2,
	);
};

const animationKanpaiLefty: EmojiAnimation = (
	keyframe,
	ctx,
	image,
	offsetH,
	offsetV,
	width,
	height,
	cellWidth,
	cellHeight,
) => {
	const size = 0.6 - 0.6 * Math.sin(Math.PI * keyframe);
	flipContext(ctx, cellWidth);
	fixDrawImage(
		ctx,
		image,
		offsetH,
		offsetV,
		width,
		height,
		(-cellWidth / 2) * (0.5 - size),
		cellHeight / 4,
		cellWidth / 2,
		cellHeight / 2,
	);
	flipContext(ctx, cellWidth);
	fixDrawImage(
		ctx,
		image,
		offsetH,
		offsetV,
		width,
		height,
		(-cellWidth / 2) * (0.5 - size),
		cellHeight / 4,
		cellWidth / 2,
		cellHeight / 2,
	);
};

const animationXile: EmojiAnimation = (
	keyframe,
	ctx,
	image,
	offsetH,
	offsetV,
	width,
	height,
	cellWidth,
	cellHeight,
) => {
	for (let i = 2; i >= 0; i -= 1) {
		const x = (Math.cos(Math.PI * 2 * (keyframe - i * 0.2)) * 0.3 * cellWidth) / 2 + cellWidth / 4;
		const y = (Math.sin(Math.PI * 2 * (keyframe - i * 0.2)) * 0.3 * cellHeight) / 2 + cellHeight / 4;
		fixDrawImage(
			ctx,
			image,
			offsetH,
			offsetV,
			width,
			height,
			x,
			y,
			(cellWidth / 2) * 0.8,
			(cellHeight / 2) * 0.8,
		);
	}
};

export const ANIMATION_OPTIONS: AnimationOption[] = [
	{ id: 'scroll', label: 'スクロール', value: animationScroll },
	{ id: 'scrollVertical', label: 'スクロール (縦)', value: animationScrollVertical },
	{ id: 'passing', label: 'すれ違い', value: animationPassing },
	{ id: 'passingVertical', label: 'すれ違い（縦）', value: animationPassingVertical },
	{ id: 'ekken', label: '謁見', value: animationEkken },
	{ id: 'ekkenVertical', label: '謁見バーティカル', value: animationEkkenVertical },
	{ id: 'scrollFull', label: '通過 (\'はみだす\'向け)', value: animationScrollFull },
	{ id: 'kanpai', label: '乾杯', value: animationKanpai },
	{ id: 'kanpaiLefty', label: '乾杯 (左利き)', value: animationKanpaiLefty },
	{ id: 'xile', label: 'ザイル', value: animationXile },
];
