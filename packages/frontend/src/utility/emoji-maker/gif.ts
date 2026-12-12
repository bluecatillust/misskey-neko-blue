/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Pure TypeScript GIF89a animated encoder with Floyd-Steinberg alpha dithering,
 * median-cut palette quantization, and LZW compression (zero external dependencies).
 * Transparency dithering algorithm derived from MEGAMOJI (Copyright (c) zk-phi, MIT License).
 */

type RgbTuple = [number, number, number];

type ColorBox = {
	colors: RgbTuple[];
	counts: number[];
};

const ALPHA_THRESHOLD = 128;

/**
 * Floyd-Steinberg dithering to binarize alpha channel for GIF transparency.
 */
export function binarizeTransparency(data: Uint8ClampedArray, width: number, height: number): void {
	const err = new Float32Array(width * height);
	for (let y = 0; y < height; y += 1) {
		const leftToRight = y % 2 === 0;
		const startX = leftToRight ? 0 : width - 1;
		const endX = leftToRight ? width : -1;
		const stepX = leftToRight ? 1 : -1;

		for (let x = startX; x !== endX; x += stepX) {
			const idx = y * width + x;
			const value = data[idx * 4 + 3] + err[idx];
			let newErr = 0;
			if (value < ALPHA_THRESHOLD) {
				data[idx * 4] = 0;
				data[idx * 4 + 1] = 0;
				data[idx * 4 + 2] = 0;
				data[idx * 4 + 3] = 0;
				newErr = value;
			} else {
				data[idx * 4 + 3] = 255;
				newErr = value - 255;
			}

			const nx = x + stepX;
			if (nx >= 0 && nx < width) {
				err[y * width + nx] += (newErr * 7) / 16;
			}
			if (y + 1 < height) {
				const bx = x - stepX;
				if (bx >= 0 && bx < width) {
					err[(y + 1) * width + bx] += (newErr * 3) / 16;
				}
				err[(y + 1) * width + x] += (newErr * 5) / 16;
				if (nx >= 0 && nx < width) {
					err[(y + 1) * width + nx] += (newErr * 1) / 16;
				}
			}
		}
	}
}

function quantizePalette(frames: Uint8ClampedArray[], maxColors: number, transparent: boolean): RgbTuple[] {
	// Histogram quantized to 5-6-5 bits for compact, fast median-cut
	const histogram = new Map<number, number>();
	for (const frame of frames) {
		for (let i = 0; i < frame.length; i += 4) {
			if (transparent && frame[i + 3] < ALPHA_THRESHOLD) {
				continue;
			}
			const r5 = frame[i] >> 3;
			const g6 = frame[i + 1] >> 2;
			const b5 = frame[i + 2] >> 3;
			const key = (r5 << 11) | (g6 << 5) | b5;
			histogram.set(key, (histogram.get(key) ?? 0) + 1);
		}
	}

	if (histogram.size === 0) {
		return [[0, 0, 0]];
	}

	const initialColors: RgbTuple[] = [];
	const initialCounts: number[] = [];
	for (const [key, count] of histogram) {
		const r = ((key >> 11) & 0x1f) * 8 + 4;
		const g = ((key >> 5) & 0x3f) * 4 + 2;
		const b = (key & 0x1f) * 8 + 4;
		initialColors.push([Math.min(255, r), Math.min(255, g), Math.min(255, b)]);
		initialCounts.push(count);
	}

	if (initialColors.length <= maxColors) {
		return initialColors;
	}

	const boxes: ColorBox[] = [{ colors: initialColors, counts: initialCounts }];

	const boxRange = (box: ColorBox): { channel: 0 | 1 | 2; span: number } => {
		let minR = 255;
		let maxR = 0;
		let minG = 255;
		let maxG = 0;
		let minB = 255;
		let maxB = 0;
		for (const [r, g, b] of box.colors) {
			if (r < minR) minR = r;
			if (r > maxR) maxR = r;
			if (g < minG) minG = g;
			if (g > maxG) maxG = g;
			if (b < minB) minB = b;
			if (b > maxB) maxB = b;
		}
		const spanR = maxR - minR;
		const spanG = maxG - minG;
		const spanB = maxB - minB;
		if (spanG >= spanR && spanG >= spanB) return { channel: 1, span: spanG };
		if (spanR >= spanB) return { channel: 0, span: spanR };
		return { channel: 2, span: spanB };
	};

	while (boxes.length < maxColors) {
		let bestIdx = -1;
		let bestSpan = -1;
		let bestChannel: 0 | 1 | 2 = 0;

		for (let i = 0; i < boxes.length; i += 1) {
			if (boxes[i].colors.length <= 1) continue;
			const { channel, span } = boxRange(boxes[i]);
			if (span > bestSpan) {
				bestSpan = span;
				bestIdx = i;
				bestChannel = channel;
			}
		}

		if (bestIdx === -1 || bestSpan <= 0) break;

		const target = boxes[bestIdx];
		const entries = target.colors.map((color, idx) => ({ color, count: target.counts[idx] }));
		entries.sort((a, b) => a.color[bestChannel] - b.color[bestChannel]);

		const totalWeight = entries.reduce((sum, item) => sum + item.count, 0);
		let acc = 0;
		let split = 1;
		for (let i = 0; i < entries.length - 1; i += 1) {
			acc += entries[i].count;
			if (acc >= totalWeight / 2) {
				split = i + 1;
				break;
			}
		}

		const leftEntries = entries.slice(0, split);
		const rightEntries = entries.slice(split);

		boxes.splice(
			bestIdx,
			1,
			{
				colors: leftEntries.map((item) => item.color),
				counts: leftEntries.map((item) => item.count),
			},
			{
				colors: rightEntries.map((item) => item.color),
				counts: rightEntries.map((item) => item.count),
			},
		);
	}

	return boxes.map((box) => {
		let sumR = 0;
		let sumG = 0;
		let sumB = 0;
		let total = 0;
		for (let i = 0; i < box.colors.length; i += 1) {
			const w = box.counts[i];
			sumR += box.colors[i][0] * w;
			sumG += box.colors[i][1] * w;
			sumB += box.colors[i][2] * w;
			total += w;
		}
		if (total === 0) return [0, 0, 0] as RgbTuple;
		return [
			Math.round(sumR / total),
			Math.round(sumG / total),
			Math.round(sumB / total),
		] as RgbTuple;
	});
}

function lzwEncode(indices: Uint8Array, minCodeSize: number): number[] {
	const clearCode = 1 << minCodeSize;
	const eoiCode = clearCode + 1;
	let codeSize = minCodeSize + 1;
	let nextCode = eoiCode + 1;
	let maxCode = 1 << codeSize;

	const table = new Map<number, number>();
	const outBytes: number[] = [];
	let bitBuffer = 0;
	let bitCount = 0;

	const emitCode = (code: number): void => {
		bitBuffer |= code << bitCount;
		bitCount += codeSize;
		while (bitCount >= 8) {
			outBytes.push(bitBuffer & 0xff);
			bitBuffer >>= 8;
			bitCount -= 8;
		}
	};

	const resetTable = (): void => {
		table.clear();
		codeSize = minCodeSize + 1;
		nextCode = eoiCode + 1;
		maxCode = 1 << codeSize;
	};

	emitCode(clearCode);

	if (indices.length > 0) {
		let prefix = indices[0];
		for (let i = 1; i < indices.length; i += 1) {
			const suffix = indices[i];
			const key = (prefix << 8) | suffix;
			const found = table.get(key);
			if (found !== undefined) {
				prefix = found;
			} else {
				emitCode(prefix);
				if (nextCode < 4096) {
					table.set(key, nextCode);
					nextCode += 1;
					if (nextCode > maxCode && codeSize < 12) {
						codeSize += 1;
						maxCode = 1 << codeSize;
					}
				} else {
					emitCode(clearCode);
					resetTable();
				}
				prefix = suffix;
			}
		}
		emitCode(prefix);
	}

	emitCode(eoiCode);
	if (bitCount > 0) {
		outBytes.push(bitBuffer & 0xff);
	}

	return outBytes;
}

export function encodeGifFromRgbaFrames(
	rawFrames: Uint8ClampedArray[],
	width: number,
	height: number,
	delayMs: number,
	transparent: boolean,
): Uint8Array {
	if (rawFrames.length === 0) {
		throw new Error('Cannot encode GIF with 0 frames.');
	}

	const frames = rawFrames.map((frame) => {
		const copy = new Uint8ClampedArray(frame);
		if (transparent) {
			binarizeTransparency(copy, width, height);
		}
		return copy;
	});

	const maxPaletteColors = transparent ? 255 : 256;
	const palette = quantizePalette(frames, maxPaletteColors, transparent);
	const transparentIndex = transparent ? palette.length : 0;
	const totalEntries = transparent ? palette.length + 1 : palette.length;

	let colorTableBits = 1;
	while ((1 << colorTableBits) < totalEntries && colorTableBits < 8) {
		colorTableBits += 1;
	}
	const colorTableSize = 1 << colorTableBits;
	const minCodeSize = Math.max(2, colorTableBits);

	const out: number[] = [];
	const pushWordLE = (val: number): void => {
		out.push(val & 0xff, (val >> 8) & 0xff);
	};

	// Header: GIF89a
	out.push(0x47, 0x49, 0x46, 0x38, 0x39, 0x61);

	// Logical Screen Descriptor
	pushWordLE(width);
	pushWordLE(height);
	// Global Color Table Flag (0x80) | Color Resolution (0x70) | Size of GCT (colorTableBits - 1)
	out.push(0x80 | 0x70 | (colorTableBits - 1));
	out.push(transparent ? transparentIndex : 0);
	out.push(0x00);

	// Global Color Table
	for (let i = 0; i < colorTableSize; i += 1) {
		const entry = palette[i];
		if (entry) {
			out.push(entry[0], entry[1], entry[2]);
		} else {
			out.push(0, 0, 0);
		}
	}

	// Netscape 2.0 Application Extension (infinite looping)
	if (frames.length > 1) {
		out.push(
			0x21, 0xff, 0x0b,
			0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
			0x03, 0x01, 0x00, 0x00, 0x00,
		);
	}

	const colorCache = new Map<number, number>();
	const findNearestColor = (r: number, g: number, b: number): number => {
		const key = (r << 16) | (g << 8) | b;
		const cached = colorCache.get(key);
		if (cached !== undefined) return cached;

		let bestIdx = 0;
		let bestDist = Infinity;
		for (let i = 0; i < palette.length; i += 1) {
			const dr = r - palette[i][0];
			const dg = g - palette[i][1];
			const db = b - palette[i][2];
			const dist = dr * dr + dg * dg + db * db;
			if (dist < bestDist) {
				bestDist = dist;
				bestIdx = i;
				if (dist === 0) break;
			}
		}
		colorCache.set(key, bestIdx);
		return bestIdx;
	};

	const delayCentisec = Math.max(2, Math.round(delayMs / 10));

	for (const frame of frames) {
		const indexed = new Uint8Array(width * height);
		for (let i = 0; i < indexed.length; i += 1) {
			const base = i * 4;
			if (transparent && frame[base + 3] < ALPHA_THRESHOLD) {
				indexed[i] = transparentIndex;
			} else {
				indexed[i] = findNearestColor(frame[base], frame[base + 1], frame[base + 2]);
			}
		}

		// Graphic Control Extension
		// Disposal method 2 (restore to background) when transparent, else 1 (do not dispose)
		const packed = (transparent ? 0x08 : 0x04) | (transparent ? 0x01 : 0x00);
		out.push(0x21, 0xf9, 0x04, packed);
		pushWordLE(delayCentisec);
		out.push(transparent ? transparentIndex : 0);
		out.push(0x00);

		// Image Descriptor
		out.push(0x2c);
		pushWordLE(0);
		pushWordLE(0);
		pushWordLE(width);
		pushWordLE(height);
		out.push(0x00);

		// Image Data (LZW)
		out.push(minCodeSize);
		const lzwBytes = lzwEncode(indexed, minCodeSize);
		for (let offset = 0; offset < lzwBytes.length; offset += 255) {
			const chunkLen = Math.min(255, lzwBytes.length - offset);
			out.push(chunkLen);
			for (let j = 0; j < chunkLen; j += 1) {
				out.push(lzwBytes[offset + j]);
			}
		}
		out.push(0x00);
	}

	// Trailer
	out.push(0x3b);
	return new Uint8Array(out);
}

export function encodeAnimatedGif(
	frames: HTMLCanvasElement[],
	width: number,
	height: number,
	delayMs: number,
	transparent: boolean,
): Blob {
	const rgbaFrames = frames.map((canvas) => {
		const ctx = canvas.getContext('2d');
		if (!ctx) {
			throw new Error('Failed to get 2D rendering context.');
		}
		return ctx.getImageData(0, 0, width, height).data;
	});
	const bytes = encodeGifFromRgbaFrames(rgbaFrames, width, height, delayMs, transparent);
	return new Blob([bytes.buffer as ArrayBuffer], { type: 'image/gif' });
}
