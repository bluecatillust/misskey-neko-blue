/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Derived from MEGAMOJI (Copyright (c) zk-phi, MIT License).
 */

import { matrixPerspective } from './matrix.js';
import type { EmojiWebGLEffect } from './types.js';
import {
	webglEffectShader,
	webglLoadEffectShader,
	webglSetFloat,
	webglSetMat3,
	webglSetVec2,
} from './webgl.js';
import {
	SHADER_ADJUST,
	SHADER_BLUR,
	SHADER_EXPLODE,
	SHADER_FOCUS_LINE,
	SHADER_FOIL,
	SHADER_GLITCH,
	SHADER_HUESHIFT,
	SHADER_MOSAIC,
	SHADER_WARP,
	SHADER_WAVE,
	SHADER_ZOOM_BLUR,
} from './webgl-shaders.js';

export type WebGLEffectOption = {
	id: string;
	label: string;
	value: EmojiWebGLEffect;
};

export type WebGLEffectGroup = {
	label: string;
	effects: WebGLEffectOption[];
};

const shaderAdjust = webglEffectShader(SHADER_ADJUST);
const shaderBlur = webglEffectShader(SHADER_BLUR);
const shaderExplode = webglEffectShader(SHADER_EXPLODE);
const shaderFocusLine = webglEffectShader(SHADER_FOCUS_LINE);
const shaderFoil = webglEffectShader(SHADER_FOIL);
const shaderGlitch = webglEffectShader(SHADER_GLITCH);
const shaderHueshift = webglEffectShader(SHADER_HUESHIFT);
const shaderMosaic = webglEffectShader(SHADER_MOSAIC);
const shaderWarp = webglEffectShader(SHADER_WARP);
const shaderWave = webglEffectShader(SHADER_WAVE);
const shaderZoomBlur = webglEffectShader(SHADER_ZOOM_BLUR);

const webglKira: EmojiWebGLEffect = (keyframe) => {
	const program = webglLoadEffectShader(shaderHueshift);
	webglSetFloat(program, 'hue', keyframe * 2 * Math.PI);
	return program;
};

const webglBlur: EmojiWebGLEffect = (keyframe) => {
	const program = webglLoadEffectShader(shaderBlur);
	const radius = 0.04 + 0.04 * Math.cos(2 * Math.PI * (keyframe + 0.5));
	webglSetVec2(program, 'delta', [radius, 0]);
	return program;
};

const webglBlurVertical: EmojiWebGLEffect = (keyframe) => {
	const program = webglLoadEffectShader(shaderBlur);
	const radius = 0.04 + 0.04 * Math.cos(2 * Math.PI * (keyframe + 0.5));
	webglSetVec2(program, 'delta', [0, radius]);
	return program;
};

const webglFoil: EmojiWebGLEffect = (keyframe, width, height) => {
	const program = webglLoadEffectShader(shaderFoil);
	webglSetFloat(program, 'width', 0.2);
	webglSetFloat(program, 'brightness', 0.4);
	webglSetFloat(program, 'ratio', width / height);
	webglSetFloat(program, 'keyframe', keyframe);
	return program;
};

const webglDokaben: EmojiWebGLEffect = (keyframe) => {
	const program = webglLoadEffectShader(shaderWarp);
	const pos = keyframe < 0.25 ? 0 : 1 - (keyframe - 0.25) / 0.75;
	const diffH = (0.3 * pos) / 2;
	const diffV = (1.0 * pos) / 2;
	const m = matrixPerspective(
		[0.25, 0.25, 0.75, 0.25, 0.25, 0.75, 0.75, 0.75],
		[0.25 + diffH, 0.25 + diffV, 0.75 - diffH, 0.25 + diffV, 0.25, 0.75, 0.75, 0.75],
	);
	webglSetMat3(program, 'matrix', m);
	return program;
};

const webglZoom: EmojiWebGLEffect = (keyframe) => {
	const program = webglLoadEffectShader(shaderZoomBlur);
	const strength = 0.25 - 0.25 * Math.cos(2 * Math.PI * keyframe);
	webglSetVec2(program, 'center', [0.5, 0.5]);
	webglSetFloat(program, 'strength', strength);
	return program;
};

const webglWave: EmojiWebGLEffect = (keyframe) => {
	const program = webglLoadEffectShader(shaderWave);
	webglSetFloat(program, 'frequency', 2.0);
	webglSetFloat(program, 'amplitude', 0.02);
	webglSetFloat(program, 'keyframe', keyframe);
	return program;
};

let lastStrobe = true;
const webglStrobo: EmojiWebGLEffect = () => {
	const program = webglLoadEffectShader(shaderAdjust);
	webglSetFloat(program, 'brightness', lastStrobe ? 0 : -0.1);
	webglSetFloat(program, 'saturation', 0);
	webglSetFloat(program, 'hue', 0);
	lastStrobe = !lastStrobe;
	return program;
};

const webglFocusLine: EmojiWebGLEffect = (keyframe) => {
	const program = webglLoadEffectShader(shaderFocusLine);
	webglSetFloat(program, 'keyframe', keyframe);
	return program;
};

const webglGlitch: EmojiWebGLEffect = (keyframe) => {
	const program = webglLoadEffectShader(shaderGlitch);
	webglSetFloat(program, 'keyframe', keyframe);
	return program;
};

const webglMosaic: EmojiWebGLEffect = (keyframe) => {
	const program = webglLoadEffectShader(shaderMosaic);
	const size = 0.075;
	const offset = keyframe * size;
	webglSetFloat(program, 'size', size);
	webglSetVec2(program, 'offset', [offset, offset]);
	return program;
};

const webglExplode: EmojiWebGLEffect = (keyframe) => {
	const program = webglLoadEffectShader(shaderExplode);
	webglSetFloat(program, 'keyframe', keyframe);
	return program;
};

export const WEBGL_EFFECT_GROUPS: WebGLEffectGroup[] = [
	{
		label: '特殊効果',
		effects: [
			{ id: 'kira', label: 'キラ', value: webglKira },
			{ id: 'blur', label: '横もや', value: webglBlur },
			{ id: 'blurVertical', label: '縦もや', value: webglBlurVertical },
			{ id: 'foil', label: 'Foil', value: webglFoil },
			{ id: 'dokaben', label: 'カベドン', value: webglDokaben },
			{ id: 'zoom', label: '残像', value: webglZoom },
			{ id: 'wave', label: 'ウェイヴ', value: webglWave },
			{ id: 'strobo', label: 'ストロボ', value: webglStrobo },
			{ id: 'focusLine', label: '集中線', value: webglFocusLine },
			{ id: 'glitch', label: 'グリッチ', value: webglGlitch },
			{ id: 'mosaic', label: 'モザイク', value: webglMosaic },
			{ id: 'explode', label: '爆散', value: webglExplode },
		],
	},
];
