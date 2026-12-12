/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Derived from MEGAMOJI (Copyright (c) zk-phi, MIT License).
 */

export type EmojiAnimation = (
	keyframe: number,
	ctx: CanvasRenderingContext2D,
	image: HTMLCanvasElement,
	offsetH: number,
	offsetV: number,
	width: number,
	height: number,
	cellWidth: number,
	cellHeight: number,
) => void;

export type EmojiEffect = (
	keyframe: number,
	ctx: CanvasRenderingContext2D,
	width: number,
	height: number,
) => void;

export type EmojiWebGLEffect = (
	keyframe: number,
	width: number,
	height: number,
) => WebGLProgram;

export type EmojiColorStop = {
	color: string;
	pos: number;
};

export type EmojiEasing = (x: number) => number;

export type EmojiAnimationFormat = 'webp' | 'apng' | 'gif';

export type EmojiTextAlign = 'stretch' | 'center' | 'left' | 'right';

export type EmojiTrimmingMode = '' | 'cover' | 'contain' | 'stretch';

export type EmojiAspectPresetId = '1:1' | '2:1' | '3:1';

export type EmojiFontItem = {
	id: string;
	label: string;
	family: string;
	value: string;
	url: string;
	licenseName: string;
	copyright: string;
};

export type EmojiFontGroup = {
	label: string;
	fonts: EmojiFontItem[];
};
