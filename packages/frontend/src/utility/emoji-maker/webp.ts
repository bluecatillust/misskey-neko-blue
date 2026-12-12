/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

// Animated WebP muxer (WebP Container Specification / RIFF Extended Format).
// Uses browser-native canvas.toBlob('image/webp') for each frame so full 8-bit
// alpha transparency is preserved without any external WASM dependency.

type ParsedWebPFrame = {
	payload: Uint8Array;
	hasAlpha: boolean;
};

let cachedWebPSupport: boolean | null = null;

export function isWebPEncodingSupported(): boolean {
	if (cachedWebPSupport !== null) {
		return cachedWebPSupport;
	}
	try {
		const canvas = window.document.createElement('canvas');
		canvas.width = 1;
		canvas.height = 1;
		const dataUrl = canvas.toDataURL('image/webp');
		cachedWebPSupport = dataUrl.startsWith('data:image/webp');
		return cachedWebPSupport;
	} catch {
		cachedWebPSupport = false;
		return false;
	}
}

function canvasToWebPBuffer(canvas: HTMLCanvasElement, quality: number): Promise<Uint8Array> {
	return new Promise((resolve, reject) => {
		canvas.toBlob((blob) => {
			if (!blob) {
				reject(new Error('Failed to encode frame to WebP.'));
				return;
			}
			if (blob.type !== 'image/webp') {
				reject(new Error('This browser does not support WebP encoding via Canvas.'));
				return;
			}
			blob.arrayBuffer()
				.then((buf) => resolve(new Uint8Array(buf)))
				.catch(reject);
		}, 'image/webp', quality);
	});
}

function readFourCC(bytes: Uint8Array, offset: number): string {
	return String.fromCharCode(
		bytes[offset],
		bytes[offset + 1],
		bytes[offset + 2],
		bytes[offset + 3],
	);
}

function writeFourCC(target: Uint8Array, offset: number, fourCC: string): void {
	for (let i = 0; i < 4; i += 1) {
		target[offset + i] = fourCC.charCodeAt(i);
	}
}

function writeUint16LE(target: Uint8Array, offset: number, value: number): void {
	target[offset] = value & 0xff;
	target[offset + 1] = (value >> 8) & 0xff;
}

function writeUint24LE(target: Uint8Array, offset: number, value: number): void {
	target[offset] = value & 0xff;
	target[offset + 1] = (value >> 8) & 0xff;
	target[offset + 2] = (value >> 16) & 0xff;
}

function writeUint32LE(target: Uint8Array, offset: number, value: number): void {
	target[offset] = value & 0xff;
	target[offset + 1] = (value >> 8) & 0xff;
	target[offset + 2] = (value >> 16) & 0xff;
	target[offset + 3] = (value >>> 24) & 0xff;
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
	return (
		bytes[offset]
		| (bytes[offset + 1] << 8)
		| (bytes[offset + 2] << 16)
		| (bytes[offset + 3] << 24)
	) >>> 0;
}

function concatArrays(arrays: Uint8Array[]): Uint8Array {
	const total = arrays.reduce((sum, arr) => sum + arr.length, 0);
	const out = new Uint8Array(total);
	let offset = 0;
	for (const arr of arrays) {
		out.set(arr, offset);
		offset += arr.length;
	}
	return out;
}

function makeChunk(fourCC: string, payload: Uint8Array): Uint8Array {
	const paddedLength = payload.length + (payload.length % 2);
	const chunk = new Uint8Array(8 + paddedLength);
	writeFourCC(chunk, 0, fourCC);
	writeUint32LE(chunk, 4, payload.length);
	chunk.set(payload, 8);
	return chunk;
}

export function parseWebPFrame(bytes: Uint8Array): ParsedWebPFrame {
	if (bytes.length < 12 || readFourCC(bytes, 0) !== 'RIFF' || readFourCC(bytes, 8) !== 'WEBP') {
		throw new Error('Invalid WebP frame data.');
	}

	let hasAlpha = false;
	let alphChunk: Uint8Array | null = null;
	let imageChunk: Uint8Array | null = null;

	let offset = 12;
	while (offset + 8 <= bytes.length) {
		const fourCC = readFourCC(bytes, offset);
		const size = readUint32LE(bytes, offset + 4);
		const paddedSize = size + (size % 2);
		const chunkEnd = offset + 8 + paddedSize;
		if (offset + 8 + size > bytes.length) {
			break;
		}

		if (fourCC === 'VP8X') {
			if ((bytes[offset + 8] & 0x10) !== 0) {
				hasAlpha = true;
			}
		} else if (fourCC === 'ALPH') {
			hasAlpha = true;
			alphChunk = makeChunk('ALPH', bytes.subarray(offset + 8, offset + 8 + size));
		} else if (fourCC === 'VP8 ') {
			imageChunk = makeChunk('VP8 ', bytes.subarray(offset + 8, offset + 8 + size));
		} else if (fourCC === 'VP8L') {
			if (size >= 5 && (bytes[offset + 8 + 4] & 0x10) !== 0) {
				hasAlpha = true;
			}
			imageChunk = makeChunk('VP8L', bytes.subarray(offset + 8, offset + 8 + size));
		}

		offset = chunkEnd;
	}

	if (!imageChunk) {
		throw new Error('WebP frame does not contain VP8 or VP8L bitstream.');
	}

	const payload = alphChunk ? concatArrays([alphChunk, imageChunk]) : imageChunk;
	return { payload, hasAlpha };
}

export function muxAnimatedWebP(
	frameBuffers: Uint8Array[],
	width: number,
	height: number,
	delayMs: number,
): Uint8Array {
	if (frameBuffers.length === 0) {
		throw new Error('Cannot encode animated WebP with 0 frames.');
	}

	const parsedFrames = frameBuffers.map((buf) => parseWebPFrame(buf));
	const hasAlpha = parsedFrames.some((f) => f.hasAlpha);
	const frameDuration = Math.max(1, Math.round(delayMs));

	// VP8X chunk (10 bytes): Animation (0x02) + Alpha (0x10 if any frame has alpha)
	const vp8xPayload = new Uint8Array(10);
	vp8xPayload[0] = 0x02 | (hasAlpha ? 0x10 : 0x00);
	writeUint24LE(vp8xPayload, 4, width - 1);
	writeUint24LE(vp8xPayload, 7, height - 1);
	const vp8xChunk = makeChunk('VP8X', vp8xPayload);

	// ANIM chunk (6 bytes): transparent background (BGRA = 0,0,0,0), loop count = 0 (infinite)
	const animPayload = new Uint8Array(6);
	writeUint16LE(animPayload, 4, 0);
	const animChunk = makeChunk('ANIM', animPayload);

	// ANMF chunks (16-byte header + frame bitstream chunks)
	const anmfChunks = parsedFrames.map((frame) => {
		const header = new Uint8Array(16);
		writeUint24LE(header, 6, width - 1);
		writeUint24LE(header, 9, height - 1);
		writeUint24LE(header, 12, frameDuration);
		// Flags: bit 0 = disposal 1 (dispose to background), bit 1 = blending 1 (do not blend)
		header[15] = 0x03;
		return makeChunk('ANMF', concatArrays([header, frame.payload]));
	});

	const body = concatArrays([vp8xChunk, animChunk, ...anmfChunks]);
	const riff = new Uint8Array(12 + body.length);
	writeFourCC(riff, 0, 'RIFF');
	writeUint32LE(riff, 4, 4 + body.length);
	writeFourCC(riff, 8, 'WEBP');
	riff.set(body, 12);
	return riff;
}

export async function encodeAnimatedWebP(
	frames: HTMLCanvasElement[],
	width: number,
	height: number,
	delayMs: number,
	quality = 0.95,
): Promise<Blob> {
	const frameBuffers = await Promise.all(
		frames.map((frame) => canvasToWebPBuffer(frame, quality)),
	);
	const bytes = muxAnimatedWebP(frameBuffers, width, height, delayMs);
	return new Blob([bytes.buffer as ArrayBuffer], { type: 'image/webp' });
}
