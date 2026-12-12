/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

// APNG (Animated PNG) muxer following the APNG specification.
// Uses browser-native canvas.toBlob('image/png') for lossless full 8-bit alpha frames.

const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

type PngChunk = {
	type: string;
	data: Uint8Array;
};

const crcTable = (() => {
	const table = new Uint32Array(256);
	for (let n = 0; n < 256; n += 1) {
		let c = n;
		for (let k = 0; k < 8; k += 1) {
			c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
		}
		table[n] = c >>> 0;
	}
	return table;
})();

function computeCrc32(bytes: Uint8Array): number {
	let c = 0xffffffff;
	for (let i = 0; i < bytes.length; i += 1) {
		c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
	}
	return (c ^ 0xffffffff) >>> 0;
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
	return (
		(bytes[offset] << 24)
		| (bytes[offset + 1] << 16)
		| (bytes[offset + 2] << 8)
		| bytes[offset + 3]
	) >>> 0;
}

function writeUint16BE(target: Uint8Array, offset: number, value: number): void {
	target[offset] = (value >> 8) & 0xff;
	target[offset + 1] = value & 0xff;
}

function writeUint32BE(target: Uint8Array, offset: number, value: number): void {
	target[offset] = (value >>> 24) & 0xff;
	target[offset + 1] = (value >>> 16) & 0xff;
	target[offset + 2] = (value >>> 8) & 0xff;
	target[offset + 3] = value & 0xff;
}

function makePngChunk(type: string, data: Uint8Array): Uint8Array {
	const chunk = new Uint8Array(12 + data.length);
	writeUint32BE(chunk, 0, data.length);
	for (let i = 0; i < 4; i += 1) {
		chunk[4 + i] = type.charCodeAt(i);
	}
	chunk.set(data, 8);
	const crc = computeCrc32(chunk.subarray(4, 8 + data.length));
	writeUint32BE(chunk, 8 + data.length, crc);
	return chunk;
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

export function parsePngChunks(bytes: Uint8Array): PngChunk[] {
	if (bytes.length < 8) {
		throw new Error('Invalid PNG data: too short.');
	}
	for (let i = 0; i < 8; i += 1) {
		if (bytes[i] !== PNG_SIGNATURE[i]) {
			throw new Error('Invalid PNG signature.');
		}
	}

	const chunks: PngChunk[] = [];
	let offset = 8;
	while (offset + 12 <= bytes.length) {
		const length = readUint32BE(bytes, offset);
		const type = String.fromCharCode(
			bytes[offset + 4],
			bytes[offset + 5],
			bytes[offset + 6],
			bytes[offset + 7],
		);
		const dataStart = offset + 8;
		const dataEnd = dataStart + length;
		if (dataEnd + 4 > bytes.length) {
			throw new Error(`Truncated PNG chunk: ${type}`);
		}
		chunks.push({
			type,
			data: bytes.subarray(dataStart, dataEnd),
		});
		offset = dataEnd + 4;
		if (type === 'IEND') {
			break;
		}
	}
	return chunks;
}

function makeFcTlData(
	sequenceNumber: number,
	width: number,
	height: number,
	delayNum: number,
	delayDen: number,
): Uint8Array {
	const data = new Uint8Array(26);
	writeUint32BE(data, 0, sequenceNumber);
	writeUint32BE(data, 4, width);
	writeUint32BE(data, 8, height);
	writeUint16BE(data, 20, delayNum);
	writeUint16BE(data, 22, delayDen);
	// dispose_op = 1 (APNG_DISPOSE_OP_BACKGROUND), blend_op = 0 (APNG_BLEND_OP_SOURCE)
	data[24] = 1;
	data[25] = 0;
	return data;
}

export function muxApng(
	frameBuffers: Uint8Array[],
	width: number,
	height: number,
	delayMs: number,
): Uint8Array {
	if (frameBuffers.length === 0) {
		throw new Error('Cannot encode APNG with 0 frames.');
	}

	const parsedFrames = frameBuffers.map((buf) => parsePngChunks(buf));
	const ihdr = parsedFrames[0].find((c) => c.type === 'IHDR');
	if (!ihdr) {
		throw new Error('Missing IHDR chunk in first PNG frame.');
	}

	const delayNum = Math.max(1, Math.min(65535, Math.round(delayMs)));
	const delayDen = 1000;

	const output: Uint8Array[] = [
		PNG_SIGNATURE,
		makePngChunk('IHDR', ihdr.data),
	];

	// acTL chunk: num_frames, num_plays (0 = infinite)
	const actlData = new Uint8Array(8);
	writeUint32BE(actlData, 0, parsedFrames.length);
	writeUint32BE(actlData, 4, 0);
	output.push(makePngChunk('acTL', actlData));

	let seq = 0;
	parsedFrames.forEach((chunks, frameIx) => {
		output.push(makePngChunk('fcTL', makeFcTlData(seq, width, height, delayNum, delayDen)));
		seq += 1;

		const idats = chunks.filter((c) => c.type === 'IDAT');
		if (idats.length === 0) {
			throw new Error(`Missing IDAT chunk in PNG frame ${frameIx}.`);
		}

		if (frameIx === 0) {
			for (const idat of idats) {
				output.push(makePngChunk('IDAT', idat.data));
			}
		} else {
			for (const idat of idats) {
				const fdatData = new Uint8Array(4 + idat.data.length);
				writeUint32BE(fdatData, 0, seq);
				seq += 1;
				fdatData.set(idat.data, 4);
				output.push(makePngChunk('fdAT', fdatData));
			}
		}
	});

	output.push(makePngChunk('IEND', new Uint8Array(0)));
	return concatArrays(output);
}

function canvasToPngBuffer(canvas: HTMLCanvasElement): Promise<Uint8Array> {
	return new Promise((resolve, reject) => {
		canvas.toBlob((blob) => {
			if (!blob) {
				reject(new Error('Failed to encode frame to PNG.'));
				return;
			}
			blob.arrayBuffer()
				.then((buf) => resolve(new Uint8Array(buf)))
				.catch(reject);
		}, 'image/png');
	});
}

export async function encodeApng(
	frames: HTMLCanvasElement[],
	width: number,
	height: number,
	delayMs: number,
): Promise<Blob> {
	const frameBuffers = await Promise.all(frames.map((frame) => canvasToPngBuffer(frame)));
	const bytes = muxApng(frameBuffers, width, height, delayMs);
	return new Blob([bytes.buffer as ArrayBuffer], { type: 'image/png' });
}
