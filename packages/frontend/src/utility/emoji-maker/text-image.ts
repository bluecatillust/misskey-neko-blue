/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Derived from MEGAMOJI (Copyright (c) zk-phi, MIT License).
 */

import { shrinkCanvas } from './canvas.js';
import type { EmojiColorStop, EmojiTextAlign } from './types.js';

function makeTextImageSingleLine(
	line: string,
	color: string,
	font: string,
	fontHeight: number,
	outlineColors: string[],
	outlineThickness: number,
	outlineX: number,
	outlineY: number,
	gradient: EmojiColorStop[],
): HTMLCanvasElement {
	const canvas = window.document.createElement('canvas');
	canvas.width = Math.max(1, Math.ceil(fontHeight * (Math.max(line.length, 1) * 2)));
	canvas.height = Math.max(1, Math.ceil(fontHeight * 2));

	const ctx = canvas.getContext('2d');
	if (!ctx) {
		throw new Error('Failed to get 2D rendering context.');
	}

	ctx.font = font.replace(/([0-9.]+)em/, (_, emHeight: string) => `${fontHeight * Number(emHeight)}px`);
	ctx.textBaseline = 'top';
	ctx.lineJoin = 'round';

	const margin = fontHeight * 0.1;
	const outlineTotalThickness = outlineThickness * Math.max(0, outlineColors.length - 1);

	for (let i = outlineColors.length - 1; i >= 0; i -= 1) {
		ctx.strokeStyle = outlineColors[i];
		ctx.lineWidth = (i + 1) * outlineThickness;
		ctx.strokeText(
			line,
			margin + outlineX * (outlineTotalThickness - ctx.lineWidth) * 0.5,
			margin + outlineY * (outlineTotalThickness - ctx.lineWidth) * 0.5,
		);
	}

	if (gradient.length > 0) {
		const gradientObj = ctx.createLinearGradient(0, 0, 0, fontHeight + margin * 2);
		for (const colorStop of gradient) {
			gradientObj.addColorStop(Math.min(1, Math.max(0, colorStop.pos / 100)), colorStop.color);
		}
		ctx.fillStyle = gradientObj;
	} else {
		ctx.fillStyle = color;
	}

	ctx.fillText(
		line,
		margin + outlineX * outlineTotalThickness * 0.5,
		margin + outlineY * outlineTotalThickness * 0.5,
	);

	return shrinkCanvas(canvas);
}

export function makeTextImage(
	text: string,
	color: string,
	font: string,
	fontHeight: number,
	align: EmojiTextAlign,
	lineSpacing: number,
	outlineColors: string[],
	outlineThickness: number,
	outlineX: number,
	outlineY: number,
	gradient: EmojiColorStop[],
	padding: number,
): HTMLCanvasElement {
	const lineSpacingPixels = Math.round(lineSpacing * fontHeight);

	const images = text.split('\n').map((line) => (
		makeTextImageSingleLine(
			line,
			color,
			font,
			fontHeight,
			outlineColors,
			outlineThickness,
			outlineX,
			outlineY,
			gradient,
		)
	));

	const lineWidths = images.map((canvas) => canvas.width);
	const nonZeroWidths = lineWidths.filter((w) => w > 1);
	const width = nonZeroWidths.length === 0
		? 1
		: align === 'stretch'
			? Math.min(...nonZeroWidths)
			: Math.max(...nonZeroWidths);

	const totalHeight = Math.max(
		1,
		lineSpacingPixels * Math.max(0, images.length - 1)
			+ images.reduce((sum, img) => sum + img.height, 0),
	);

	const canvas = window.document.createElement('canvas');
	const paddingWidth = width * padding;
	const paddingHeight = totalHeight * padding;
	canvas.width = Math.max(1, Math.round(width + paddingWidth * 2));
	canvas.height = Math.max(1, Math.round(totalHeight + paddingHeight * 2));

	const ctx = canvas.getContext('2d');
	if (!ctx) {
		throw new Error('Failed to get 2D rendering context.');
	}
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = 'high';

	ctx.translate(paddingWidth, paddingHeight);
	images.forEach((image, ix) => {
		ctx.save();

		if (align === 'right') {
			ctx.translate(width - lineWidths[ix], 0);
		} else if (align === 'center') {
			ctx.translate((width - lineWidths[ix]) / 2, 0);
		} else if (align === 'stretch' && lineWidths[ix] > 0) {
			ctx.transform(width / lineWidths[ix], 0, 0, 1, 0, 0);
		}
		ctx.drawImage(image, 0, 0);

		ctx.restore();
		ctx.translate(0, image.height + lineSpacingPixels);
	});

	return canvas;
}
