/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { describe, expect, test } from 'vitest';
import { muxApng, parsePngChunks } from '@/utility/emoji-maker/apng.js';
import {
	hexToHsl,
	hexToRgb,
	hslToHex,
	hsvToRgb,
	resolveRelativeColor,
	rgbToHex,
} from '@/utility/emoji-maker/color.js';
import {
	easingBounce,
	easingExponent,
	easingLinear,
	easingStopNGo,
} from '@/utility/emoji-maker/easings.js';
import { binarizeTransparency, encodeGifFromRgbaFrames } from '@/utility/emoji-maker/gif.js';
import {
	getEmojiFileExtension,
	resolveTargetDimensions,
	sanitizeEmojiFilename,
} from '@/utility/emoji-maker/renderer.js';
import { muxAnimatedWebP, parseWebPFrame } from '@/utility/emoji-maker/webp.js';

function makeMinimalPngFrame(width = 2, height = 2): Uint8Array {
	const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
	const crcTable = new Uint32Array(256);
	for (let n = 0; n < 256; n += 1) {
		let c = n;
		for (let k = 0; k < 8; k += 1) {
			c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
		}
		crcTable[n] = c >>> 0;
	}
	const crc32 = (bytes: Uint8Array): number => {
		let c = 0xffffffff;
		for (let i = 0; i < bytes.length; i += 1) {
			c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
		}
		return (c ^ 0xffffffff) >>> 0;
	};
	const chunk = (type: string, data: Uint8Array): Uint8Array => {
		const out = new Uint8Array(12 + data.length);
		const view = new DataView(out.buffer);
		view.setUint32(0, data.length, false);
		for (let i = 0; i < 4; i += 1) out[4 + i] = type.charCodeAt(i);
		out.set(data, 8);
		view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)), false);
		return out;
	};

	const ihdr = new Uint8Array(13);
	const ihdrView = new DataView(ihdr.buffer);
	ihdrView.setUint32(0, width, false);
	ihdrView.setUint32(4, height, false);
	ihdr[8] = 8;
	ihdr[9] = 6;
	const idat = new Uint8Array([0x78, 0x9c, 0x63, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01]);
	const parts = [sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', new Uint8Array(0))];
	const total = parts.reduce((sum, p) => sum + p.length, 0);
	const merged = new Uint8Array(total);
	let offset = 0;
	for (const p of parts) {
		merged.set(p, offset);
		offset += p.length;
	}
	return merged;
}

function makeMinimalWebPFrame(withAlpha: boolean): Uint8Array {
	const vp8l = new Uint8Array([0x2f, 0x00, 0x00, 0x00, withAlpha ? 0x10 : 0x00, 0x00]);
	const chunkLen = 8 + vp8l.length;
	const riff = new Uint8Array(12 + chunkLen);
	const view = new DataView(riff.buffer);
	riff.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
	view.setUint32(4, 4 + chunkLen, true);
	riff.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
	riff.set([0x56, 0x50, 0x38, 0x4c], 12); // VP8L
	view.setUint32(16, vp8l.length, true);
	riff.set(vp8l, 20);
	return riff;
}

describe('emoji-maker utilities', () => {
	test('converts colors accurately and resolves relative colors', () => {
		expect(hexToRgb('#ff8000')).toEqual({ r: 255, g: 128, b: 0 });
		expect(rgbToHex({ r: 255, g: 128, b: 0 })).toBe('#ff8000');
		expect(hsvToRgb({ h: 0, s: 1, v: 1 })).toEqual({ r: 255, g: 0, b: 0 });
		expect(hsvToRgb({ h: 120, s: 1, v: 1 })).toEqual({ r: 0, g: 255, b: 0 });
		expect(hsvToRgb({ h: 240, s: 1, v: 1 })).toEqual({ r: 0, g: 0, b: 255 });

		const hsl = hexToHsl('#336699');
		expect(hsl.h).toBe(210);
		expect(hslToHex(hsl)).toBe('#336699');

		expect(resolveRelativeColor('identical', '#ffb700')).toBe('#ffb700');
		expect(resolveRelativeColor('#123456', '#ffb700')).toBe('#123456');
		expect(hexToHsl(resolveRelativeColor('darker', '#ffb700')).l).toBeLessThan(hexToHsl('#ffb700').l);
		expect(hexToHsl(resolveRelativeColor('lighter', '#ffb700')).l).toBeGreaterThan(hexToHsl('#ffb700').l);
		expect(hexToHsl(resolveRelativeColor('lighterer', '#ffb700')).l).toBeGreaterThan(
			hexToHsl(resolveRelativeColor('lighter', '#ffb700')).l,
		);
	});

	test('evaluates easing curves within expected endpoints', () => {
		expect(easingLinear(0)).toBe(0);
		expect(easingLinear(0.5)).toBe(0.5);
		expect(easingLinear(1)).toBe(1);

		expect(easingStopNGo(0)).toBe(0);
		expect(easingStopNGo(0.25)).toBe(0.5);
		expect(easingStopNGo(0.75)).toBe(1);

		expect(easingExponent(0)).toBe(0);
		expect(easingExponent(0.5)).toBe(0.5);
		expect(easingExponent(1)).toBe(1);

		expect(easingBounce(0)).toBe(0);
		expect(easingBounce(1)).toBeCloseTo(1, 5);
	});

	test('resolves wide emoji target dimensions and sanitizes filenames', () => {
		expect(resolveTargetDimensions(128, 1)).toEqual({ width: 128, height: 128 });
		expect(resolveTargetDimensions(128, 2)).toEqual({ width: 256, height: 128 });
		expect(resolveTargetDimensions(128, 3)).toEqual({ width: 384, height: 128 });
		expect(resolveTargetDimensions(128, 0.5)).toEqual({ width: 128, height: 256 });

		expect(sanitizeEmojiFilename('すごい\n絵文字', 'webp')).toBe('すごい 絵文字.webp');
		expect(sanitizeEmojiFilename('a/b:c*d?', 'png')).toBe('abcd.png');
		expect(sanitizeEmojiFilename('   ', 'gif')).toBe('emoji.gif');
		expect(getEmojiFileExtension(new Blob([], { type: 'image/webp' }))).toBe('webp');
		expect(getEmojiFileExtension(new Blob([], { type: 'image/png' }))).toBe('png');
	});

	test('muxes valid APNG chunks with acTL, fcTL, IDAT, and fdAT', () => {
		const f1 = makeMinimalPngFrame(4, 4);
		const f2 = makeMinimalPngFrame(4, 4);
		const apng = muxApng([f1, f2], 4, 4, 80);
		const chunks = parsePngChunks(apng);
		const types = chunks.map((c) => c.type);

		expect(types).toEqual(['IHDR', 'acTL', 'fcTL', 'IDAT', 'fcTL', 'fdAT', 'IEND']);
		const actl = chunks[1].data;
		const actlView = new DataView(actl.buffer, actl.byteOffset, actl.byteLength);
		expect(actlView.getUint32(0, false)).toBe(2);
		expect(actlView.getUint32(4, false)).toBe(0);
	});

	test('muxes valid Animated WebP container with VP8X alpha+animation, ANIM, and ANMF', () => {
		const f1 = makeMinimalWebPFrame(true);
		const f2 = makeMinimalWebPFrame(false);
		expect(parseWebPFrame(f1).hasAlpha).toBe(true);
		expect(parseWebPFrame(f2).hasAlpha).toBe(false);

		const animWebp = muxAnimatedWebP([f1, f2], 128, 128, 75);
		const text = new TextDecoder().decode(animWebp.subarray(0, 12));
		expect(text.slice(0, 4)).toBe('RIFF');
		expect(text.slice(8, 12)).toBe('WEBP');
		// VP8X flags at offset 20: animation (0x02) | alpha (0x10) = 0x12
		expect(animWebp[20]).toBe(0x12);
		const fourCCs: string[] = [];
		let offset = 12;
		const view = new DataView(animWebp.buffer, animWebp.byteOffset, animWebp.byteLength);
		while (offset + 8 <= animWebp.length) {
			fourCCs.push(String.fromCharCode(
				animWebp[offset],
				animWebp[offset + 1],
				animWebp[offset + 2],
				animWebp[offset + 3],
			));
			const len = view.getUint32(offset + 4, true);
			offset += 8 + len + (len % 2);
		}
		expect(fourCCs).toEqual(['VP8X', 'ANIM', 'ANMF', 'ANMF']);
	});

	test('encodes valid animated GIF89a with transparency and looping', () => {
		const frame1 = new Uint8ClampedArray([
			255, 0, 0, 255,
			0, 255, 0, 0,
			0, 0, 255, 255,
			255, 255, 0, 200,
		]);
		const frame2 = new Uint8ClampedArray([
			0, 0, 255, 255,
			255, 0, 0, 255,
			0, 255, 0, 0,
			255, 255, 255, 255,
		]);

		const ditherCopy = new Uint8ClampedArray(frame1);
		binarizeTransparency(ditherCopy, 2, 2);
		for (let i = 0; i < 4; i += 1) {
			expect([0, 255]).toContain(ditherCopy[i * 4 + 3]);
		}

		const gif = encodeGifFromRgbaFrames([frame1, frame2], 2, 2, 100, true);
		const header = String.fromCharCode(...gif.subarray(0, 6));
		expect(header).toBe('GIF89a');
		expect(gif[gif.length - 1]).toBe(0x3b);
		const ascii = String.fromCharCode(...gif);
		expect(ascii).toContain('NETSCAPE2.0');
	});
});
