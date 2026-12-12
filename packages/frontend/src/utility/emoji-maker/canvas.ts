/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Derived from MEGAMOJI (Copyright (c) zk-phi, MIT License).
 */

function createCanvas(width: number, height: number): HTMLCanvasElement {
	const canvas = window.document.createElement('canvas');
	canvas.width = Math.max(1, Math.round(width));
	canvas.height = Math.max(1, Math.round(height));
	return canvas;
}

/**
 * Multi-step high quality downscaling using native Canvas2D smoothing.
 */
function resizeCanvasHighQuality(
	source: HTMLCanvasElement,
	targetWidth: number,
	targetHeight: number,
): HTMLCanvasElement {
	const dstW = Math.max(1, Math.round(targetWidth));
	const dstH = Math.max(1, Math.round(targetHeight));

	let current: HTMLCanvasElement = source;
	let curW = source.width;
	let curH = source.height;

	while (curW * 0.5 > dstW && curH * 0.5 > dstH) {
		const nextW = Math.max(dstW, Math.round(curW * 0.5));
		const nextH = Math.max(dstH, Math.round(curH * 0.5));
		const step = createCanvas(nextW, nextH);
		const stepCtx = step.getContext('2d');
		if (!stepCtx) {
			throw new Error('Failed to get 2D rendering context.');
		}
		stepCtx.imageSmoothingEnabled = true;
		stepCtx.imageSmoothingQuality = 'high';
		stepCtx.drawImage(current, 0, 0, curW, curH, 0, 0, nextW, nextH);
		current = step;
		curW = nextW;
		curH = nextH;
	}

	if (curW === dstW && curH === dstH) {
		return current;
	}

	const finalCanvas = createCanvas(dstW, dstH);
	const finalCtx = finalCanvas.getContext('2d');
	if (!finalCtx) {
		throw new Error('Failed to get 2D rendering context.');
	}
	finalCtx.imageSmoothingEnabled = true;
	finalCtx.imageSmoothingQuality = 'high';
	finalCtx.drawImage(current, 0, 0, curW, curH, 0, 0, dstW, dstH);
	return finalCanvas;
}

export function drawImageWithQuality(
	ctx: CanvasRenderingContext2D,
	image: HTMLCanvasElement,
	sLeft: number,
	sTop: number,
	sWidth: number,
	sHeight: number,
	tLeft: number,
	tTop: number,
	tWidth: number,
	tHeight: number,
): void {
	if (tWidth < 1 || tHeight < 1 || sWidth <= 0 || sHeight <= 0) return;

	const maxWidth = image.width;
	const maxHeight = image.height;
	const xScale = tWidth / sWidth;
	const yScale = tHeight / sHeight;
	const resizedWidth = maxWidth * xScale;
	const resizedHeight = maxHeight * yScale;

	if (resizedWidth < 1 || resizedHeight < 1) return;

	const resized = resizeCanvasHighQuality(image, resizedWidth, resizedHeight);
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = 'high';
	ctx.drawImage(
		resized,
		sLeft * xScale,
		sTop * yScale,
		tWidth,
		tHeight,
		tLeft,
		tTop,
		tWidth,
		tHeight,
	);
}

/**
 * Like ctx.drawImage, safely clamping source rectangles that extend outside image bounds.
 */
export function fixDrawImage(
	ctx: CanvasRenderingContext2D,
	image: HTMLCanvasElement,
	sLeft: number,
	sTop: number,
	sWidth: number,
	sHeight: number,
	tLeft: number,
	tTop: number,
	tWidth: number,
	tHeight: number,
): void {
	if (sWidth <= 0 || sHeight <= 0 || tWidth <= 0 || tHeight <= 0) return;

	const maxWidth = image.width;
	const maxHeight = image.height;
	const xScale = tWidth / sWidth;
	const yScale = tHeight / sHeight;

	let srcX = sLeft;
	let srcY = sTop;
	let srcW = sWidth;
	let srcH = sHeight;
	let dstX = tLeft;
	let dstY = tTop;
	let dstW = tWidth;
	let dstH = tHeight;

	if (srcX < 0) {
		const diff = -srcX;
		srcX = 0;
		dstX += diff * xScale;
		srcW -= diff;
		dstW -= diff * xScale;
	}

	if (srcY < 0) {
		const diff = -srcY;
		srcY = 0;
		dstY += diff * yScale;
		srcH -= diff;
		dstH -= diff * yScale;
	}

	if (srcX + srcW > maxWidth) {
		const diff = srcX + srcW - maxWidth;
		srcW -= diff;
		dstW -= diff * xScale;
	}

	if (srcY + srcH > maxHeight) {
		const diff = srcY + srcH - maxHeight;
		srcH -= diff;
		dstH -= diff * yScale;
	}

	drawImageWithQuality(ctx, image, srcX, srcY, srcW, srcH, dstX, dstY, dstW, dstH);
}

export function scaleCentered(
	ctx: CanvasRenderingContext2D,
	cellWidth: number,
	cellHeight: number,
	hScale: number,
	vScale: number,
): void {
	ctx.transform(
		hScale,
		0,
		0,
		vScale,
		(cellWidth * (1 - hScale)) / 2,
		(cellHeight * (1 - vScale)) / 2,
	);
}

export function flipContext(ctx: CanvasRenderingContext2D, width: number): void {
	ctx.translate(width, 0);
	ctx.scale(-1, 1);
}

export function cropCanvas(
	source: HTMLCanvasElement,
	left: number,
	top: number,
	width: number,
	height: number,
	fillStyle?: string,
): HTMLCanvasElement {
	const target = createCanvas(width, height);
	const ctx = target.getContext('2d');
	if (!ctx) {
		throw new Error('Failed to get 2D rendering context.');
	}

	if (fillStyle) {
		ctx.fillStyle = fillStyle;
		ctx.fillRect(0, 0, target.width, target.height);
	}

	ctx.drawImage(source, left, top, width, height, 0, 0, target.width, target.height);
	return target;
}

/**
 * Trims fully transparent borders from a canvas and returns a new cropped canvas.
 */
export function shrinkCanvas(source: HTMLCanvasElement): HTMLCanvasElement {
	const ctx = source.getContext('2d');
	if (!ctx) {
		throw new Error('Failed to get 2D rendering context.');
	}

	const { data } = ctx.getImageData(0, 0, source.width, source.height);

	let top = 0;
	topLoop: for (; top < source.height; top += 1) {
		for (let x = 0; x < source.width; x += 1) {
			if (data[(top * source.width + x) * 4 + 3]) {
				break topLoop;
			}
		}
	}

	let bottom = source.height - 1;
	bottomLoop: for (; bottom >= top; bottom -= 1) {
		for (let x = 0; x < source.width; x += 1) {
			if (data[(bottom * source.width + x) * 4 + 3]) {
				break bottomLoop;
			}
		}
	}

	let left = 0;
	leftLoop: for (; left < source.width; left += 1) {
		for (let y = top + 1; y < bottom; y += 1) {
			if (data[(y * source.width + left) * 4 + 3]) {
				break leftLoop;
			}
		}
	}

	let right = source.width - 1;
	rightLoop: for (; right >= left; right -= 1) {
		for (let y = top + 1; y < bottom; y += 1) {
			if (data[(y * source.width + right) * 4 + 3]) {
				break rightLoop;
			}
		}
	}

	if (top > bottom || left > right) {
		return createCanvas(1, 1);
	}

	return cropCanvas(source, left, top, Math.max(1, right - left + 1), Math.max(1, bottom - top + 1));
}
