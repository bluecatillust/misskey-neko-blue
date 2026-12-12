/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Derived from MEGAMOJI (Copyright (c) zk-phi, MIT License).
 */

import type { EmojiWebGLEffect } from './types.js';

type RawShaderLoader = () => WebGLShader;
export type EffectShaderLoader = () => WebGLProgram;

type FrameBufferWithTexture = {
	frame: WebGLFramebuffer;
	texture: WebGLTexture;
};

let webglCanvas: HTMLCanvasElement | null = null;
let gl: WebGLRenderingContext | null = null;
let initialized = false;

export function webglInitialize(): boolean {
	if (initialized) {
		return gl != null && webglCanvas != null;
	}
	initialized = true;

	try {
		const canvas = window.document.createElement('canvas');
		const context = (canvas.getContext('webgl', { premultipliedAlpha: false })
			?? canvas.getContext('experimental-webgl', { premultipliedAlpha: false })) as WebGLRenderingContext | null;
		if (!context) {
			return false;
		}
		webglCanvas = canvas;
		gl = context;

		const vertices = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
			-1, -1, 0, 1,
			1, -1, 1, 1,
			-1, 1, 0, 0,
			-1, 1, 0, 0,
			1, -1, 1, 1,
			1, 1, 1, 0,
		]), gl.STATIC_DRAW);

		return true;
	} catch {
		webglCanvas = null;
		gl = null;
		return false;
	}
}

function webglRawShader(source: string, isVertex?: boolean): RawShaderLoader {
	let shader: WebGLShader | null = null;
	return () => {
		if (!gl) throw new Error('WebGL not initialized');
		if (shader) return shader;

		const created = gl.createShader(isVertex ? gl.VERTEX_SHADER : gl.FRAGMENT_SHADER);
		if (!created) throw new Error('Failed to create WebGL shader');
		gl.shaderSource(created, source);
		gl.compileShader(created);
		if (!gl.getShaderParameter(created, gl.COMPILE_STATUS)) {
			const info = gl.getShaderInfoLog(created);
			throw new Error(`WebGL shader compile error: ${info ?? 'unknown'}`);
		}
		shader = created;
		return shader;
	};
}

const identityVertexShader = webglRawShader(`
precision highp float;
attribute vec2 pos;
attribute vec2 uv;
varying vec2 vUv;
uniform float flipY;

void main(void) {
	vUv = uv;
	gl_Position = vec4(pos.x, -pos.y * flipY, 0.0, 1.0);
}
`, true);

export function webglEffectShader(fragmentShader: string): EffectShaderLoader {
	const loadFragment = webglRawShader(fragmentShader);
	let program: WebGLProgram | null = null;
	return () => {
		if (!gl) throw new Error('WebGL not initialized');
		if (program) {
			gl.useProgram(program);
			return program;
		}

		const created = gl.createProgram();
		if (!created) throw new Error('Failed to create WebGL program');
		gl.attachShader(created, identityVertexShader());
		gl.attachShader(created, loadFragment());
		gl.linkProgram(created);
		gl.useProgram(created);
		if (!gl.getProgramParameter(created, gl.LINK_STATUS)) {
			const info = gl.getProgramInfoLog(created);
			throw new Error(`WebGL program link error: ${info ?? 'unknown'}`);
		}

		const unit = Float32Array.BYTES_PER_ELEMENT;
		const pos = gl.getAttribLocation(created, 'pos');
		gl.enableVertexAttribArray(pos);
		gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 4 * unit, 0);
		const uv = gl.getAttribLocation(created, 'uv');
		gl.enableVertexAttribArray(uv);
		gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 4 * unit, 2 * unit);
		const texture = gl.getUniformLocation(created, 'texture');
		gl.uniform1i(texture, 0);

		program = created;
		return program;
	};
}

export function webglLoadEffectShader(effectShader: EffectShaderLoader): WebGLProgram {
	return effectShader();
}

export function webglSetFloat(program: WebGLProgram, varName: string, value: number): void {
	if (!gl) throw new Error('WebGL not initialized');
	gl.uniform1f(gl.getUniformLocation(program, varName), value);
}

export function webglSetVec2(program: WebGLProgram, varName: string, value: number[]): void {
	if (!gl) throw new Error('WebGL not initialized');
	gl.uniform2fv(gl.getUniformLocation(program, varName), value);
}

export function webglSetMat3(program: WebGLProgram, varName: string, value: number[]): void {
	if (!gl) throw new Error('WebGL not initialized');
	gl.uniformMatrix3fv(gl.getUniformLocation(program, varName), false, value);
}

function webglTexture(): WebGLTexture {
	if (!gl) throw new Error('WebGL not initialized');
	const texture = gl.createTexture();
	if (!texture) throw new Error('Failed to create WebGL texture');
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
	return texture;
}

function webglFrameBuffer(w: number, h: number): FrameBufferWithTexture {
	if (!gl) throw new Error('WebGL not initialized');
	const frame = gl.createFramebuffer();
	if (!frame) throw new Error('Failed to create WebGL framebuffer');
	gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
	const texture = webglTexture();
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
	return { frame, texture };
}

function webglDeleteFrameBuffer(buf: FrameBufferWithTexture): void {
	if (!gl) throw new Error('WebGL not initialized');
	gl.deleteTexture(buf.texture);
	gl.deleteFramebuffer(buf.frame);
}

function drawQuad(texture: WebGLTexture, frame: WebGLFramebuffer | null): void {
	if (!gl) throw new Error('WebGL not initialized');
	gl.activeTexture(gl.TEXTURE0);
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
	gl.drawArrays(gl.TRIANGLES, 0, 6);
}

export function webglApplyEffects(
	image: HTMLCanvasElement,
	keyframe: number,
	effects: EmojiWebGLEffect[],
): HTMLCanvasElement {
	if (!webglInitialize() || !webglCanvas || !gl) {
		return image;
	}

	const w = image.width;
	const h = image.height;
	webglCanvas.width = w;
	webglCanvas.height = h;
	gl.viewport(0, 0, w, h);

	let prevBuf = webglFrameBuffer(w, h);
	let nextBuf = webglFrameBuffer(w, h);

	const swapBufs = (): void => {
		const tmp = nextBuf;
		nextBuf = prevBuf;
		prevBuf = tmp;
	};

	const texture = webglTexture();
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);

	effects.forEach((effect, ix) => {
		const isFirst = ix === 0;
		const isLast = ix === effects.length - 1;
		const program = effect(keyframe, w, h);
		webglSetFloat(program, 'flipY', isLast ? -1 : 1);
		drawQuad(isFirst ? texture : prevBuf.texture, isLast ? null : nextBuf.frame);
		swapBufs();
	});

	gl.deleteTexture(texture);
	webglDeleteFrameBuffer(prevBuf);
	webglDeleteFrameBuffer(nextBuf);

	return webglCanvas;
}
