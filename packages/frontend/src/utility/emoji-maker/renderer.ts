/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Derived from MEGAMOJI (Copyright (c) zk-phi, MIT License).
 */

import { encodeApng } from './apng.js';
import { cropCanvas, fixDrawImage } from './canvas.js';
import { encodeAnimatedGif } from './gif.js';
import type {
	EmojiAnimation,
	EmojiAnimationFormat,
	EmojiEasing,
	EmojiEffect,
	EmojiWebGLEffect,
} from './types.js';
import { webglApplyEffects, webglInitialize } from './webgl.js';
import { encodeAnimatedWebP } from './webp.js';

export type RenderEmojiParams = {
	baseImage: HTMLCanvasElement;
	offsetH: number;
	offsetV: number;
	srcWidth: number;
	srcHeight: number;
	maxWidth: number;
	maxHeight: number;
	animated: boolean;
	animation: EmojiAnimation | null;
	animationInvert: boolean;
	effects: EmojiEffect[];
	webglEffects: EmojiWebGLEffect[];
	easing: EmojiEasing;
	framerate: number;
	framecount: number;
	backgroundColor: string;
	transparent: boolean;
	binarySizeLimit: number;
	format: EmojiAnimationFormat;
};

export type RenderEmojiResult = {
	blob: Blob;
	width: number;
	height: number;
	animated: boolean;
	format: 'png' | EmojiAnimationFormat;
};

/**
 * Computes target pixel dimensions from a base height/size and aspect ratio.
 * Wide emojis preserve readable height (e.g. 128px height -> 256x128 for 2:1, 384x128 for 3:1).
 */
export function resolveTargetDimensions(baseSize: number, aspectRatio: number): { width: number; height: number } {
	const safeSize = Math.max(16, Math.round(baseSize));
	const safeAspect = Math.min(5, Math.max(0.2, aspectRatio));
	if (safeAspect >= 1) {
		return {
			width: Math.max(1, Math.round(safeSize * safeAspect)),
			height: safeSize,
		};
	}
	return {
		width: safeSize,
		height: Math.max(1, Math.round(safeSize / safeAspect)),
	};
}

export function getEmojiFileExtension(blob: Blob): string {
	const subtype = blob.type.split('/')[1] ?? 'png';
	if (subtype === 'jpeg') return 'jpg';
	return subtype;
}

export function sanitizeEmojiFilename(rawName: string, extension: string): string {
	const cleaned = rawName
		.normalize('NFKC')
		.replace(/[\r\n\t]+/g, ' ')
		.replace(/[\\/:*?"<>|]/g, '')
		.trim()
		.slice(0, 64);
	const stem = cleaned.length > 0 ? cleaned : 'emoji';
	return `${stem}.${extension}`;
}

function renderFrame(
	keyframe: number,
	image: HTMLCanvasElement,
	offsetH: number,
	offsetV: number,
	width: number,
	height: number,
	targetWidth: number,
	targetHeight: number,
	animation: EmojiAnimation | null,
	effects: EmojiEffect[],
	webglEffects: EmojiWebGLEffect[],
	fillStyle: string,
): HTMLCanvasElement {
	let canvas = window.document.createElement('canvas');
	canvas.width = targetWidth * 2;
	canvas.height = targetHeight * 2;

	const ctx = canvas.getContext('2d');
	if (!ctx) {
		throw new Error('Failed to get 2D rendering context.');
	}
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = 'high';

	for (const effect of effects) {
		effect(keyframe, ctx, targetWidth * 2, targetHeight * 2);
	}

	if (animation) {
		animation(
			keyframe,
			ctx,
			image,
			offsetH,
			offsetV,
			width,
			height,
			targetWidth * 2,
			targetHeight * 2,
		);
	} else {
		const left = offsetH - width / 2;
		const top = offsetV - height / 2;
		fixDrawImage(
			ctx,
			image,
			left,
			top,
			width * 2,
			height * 2,
			0,
			0,
			targetWidth * 2,
			targetHeight * 2,
		);
	}

	if (webglEffects.length > 0 && webglInitialize()) {
		canvas = webglApplyEffects(canvas, keyframe, webglEffects);
	}

	return cropCanvas(
		canvas,
		targetWidth / 2,
		targetHeight / 2,
		targetWidth,
		targetHeight,
		fillStyle,
	);
}

async function renderFixedSize(
	params: RenderEmojiParams,
	targetWidth: number,
	targetHeight: number,
): Promise<Blob> {
	const fillStyle = params.transparent ? 'rgba(0, 0, 0, 0)' : params.backgroundColor;

	if (!params.animated) {
		const frame = renderFrame(
			0,
			params.baseImage,
			params.offsetH,
			params.offsetV,
			params.srcWidth,
			params.srcHeight,
			targetWidth,
			targetHeight,
			params.animation,
			params.effects,
			params.webglEffects,
			fillStyle,
		);
		return new Promise((resolve, reject) => {
			frame.toBlob((blob) => {
				if (!blob) {
					reject(new Error('Failed to encode PNG image.'));
					return;
				}
				resolve(blob);
			}, 'image/png');
		});
	}

	const delayMs = 1000 / params.framerate;
	const frames: HTMLCanvasElement[] = [];
	const totalFrames = Math.max(1, params.framecount);

	for (let i = 0; i < totalFrames; i += 1) {
		const eased = params.easing(i / totalFrames);
		const keyframe = params.animationInvert ? 1 - eased : eased;
		frames.push(renderFrame(
			keyframe,
			params.baseImage,
			params.offsetH,
			params.offsetV,
			params.srcWidth,
			params.srcHeight,
			targetWidth,
			targetHeight,
			params.animation,
			params.effects,
			params.webglEffects,
			fillStyle,
		));
	}

	if (params.format === 'webp') {
		return encodeAnimatedWebP(frames, targetWidth, targetHeight, delayMs);
	} else if (params.format === 'apng') {
		return encodeApng(frames, targetWidth, targetHeight, delayMs);
	}
	return encodeAnimatedGif(frames, targetWidth, targetHeight, delayMs, params.transparent);
}

export async function renderEmoji(params: RenderEmojiParams): Promise<RenderEmojiResult> {
	let currentWidth = Math.max(1, Math.round(params.maxWidth));
	let currentHeight = Math.max(1, Math.round(params.maxHeight));

	for (let attempt = 0; attempt < 8; attempt += 1) {
		const blob = await renderFixedSize(params, currentWidth, currentHeight);
		if (blob.size < params.binarySizeLimit || currentWidth <= 24 || currentHeight <= 24) {
			return {
				blob,
				width: currentWidth,
				height: currentHeight,
				animated: params.animated,
				format: params.animated ? params.format : 'png',
			};
		}
		currentWidth = Math.max(16, Math.round(currentWidth * 0.9));
		currentHeight = Math.max(16, Math.round(currentHeight * 0.9));
	}

	const fallbackBlob = await renderFixedSize(params, currentWidth, currentHeight);
	return {
		blob: fallbackBlob,
		width: currentWidth,
		height: currentHeight,
		animated: params.animated,
		format: params.animated ? params.format : 'png',
	};
}
