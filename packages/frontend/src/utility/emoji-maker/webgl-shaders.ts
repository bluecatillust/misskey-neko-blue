/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Fragment shaders derived from MEGAMOJI (Copyright (c) zk-phi, MIT License)
 * and glfx.js (Copyright (c) Evan Wallace, MIT License).
 */

const GLSL_PI = '#define PI 3.141592653589793';

const GLSL_PREMULTIPLIED = `
vec4 premultiplied(vec4 rgba) {
	return vec4(rgba.rgb * rgba.a, rgba.a);
}
vec4 unmultiplied(vec4 rgba) {
	return vec4(rgba.rgb / (rgba.a + 0.00001), rgba.a);
}
`;

const GLSL_HSV = `
vec3 rgb2hsv(vec3 c) {
	vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
	vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
	vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
	float d = q.x - min(q.w, q.y);
	float eps = 1.0e-10;
	return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + eps)), d / (q.x + eps), q.x);
}
vec3 hsv2rgb(vec3 c) {
	vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
	vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
	return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}
`;

const GLSL_RANDOM1 = `
float random1(float v) {
	return fract(sin(v) * 43758.5453123);
}
`;

const GLSL_RANDOM2 = `
float random2(vec2 v) {
	return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453);
}
`;

export const SHADER_ADJUST = `
precision highp float;
uniform sampler2D texture;
varying vec2 vUv;

uniform float hue;
uniform float saturation;
uniform float brightness;

${GLSL_HSV}

void main(void) {
	vec4 col = texture2D(texture, vUv);
	vec3 hsv = rgb2hsv(col.rgb);
	hsv[0] += hue;
	hsv[1] += saturation;
	hsv[2] += brightness;
	gl_FragColor = vec4(hsv2rgb(hsv), col.a);
}
`;

export const SHADER_BLUR = `
precision highp float;
uniform sampler2D texture;
varying vec2 vUv;

uniform vec2 delta;

${GLSL_PREMULTIPLIED}

void main(void) {
	vec4 color = vec4(0.0);
	float total = 0.0;
	for (float t = -30.0; t <= 30.0; t++) {
		float percent = t / 30.0;
		float weight = 1.0 - abs(percent);
		vec4 sampleCol = premultiplied(texture2D(texture, vUv + delta * percent));
		color += sampleCol * weight;
		total += weight;
	}
	gl_FragColor = unmultiplied(color / total);
}
`;

export const SHADER_EXPLODE = `
precision highp float;
uniform sampler2D texture;
varying vec2 vUv;

uniform float keyframe;

${GLSL_RANDOM2}

void main(void) {
	vec2 vec = vUv - 0.5;
	vec2 angle = normalize(vec + vec2(0.00001));
	float len = length(vec);

	float v = (1.0 - len) * random2(vUv) + 0.05;
	float d = v * keyframe;

	float flag = step(0.0, len - d);
	gl_FragColor = flag * texture2D(texture, vUv - d * angle - vec2(0.0, 0.3) * keyframe);
}
`;

export const SHADER_FOCUS_LINE = `
#define NUM_LINES 100.0
precision highp float;
uniform sampler2D texture;
varying vec2 vUv;

uniform float keyframe;

${GLSL_PI}
${GLSL_RANDOM1}

float cross2(vec2 a, vec2 b) {
	return (a.x * b.y) - (a.y * b.x);
}

float quantize(float val, float fromVal, float toVal, float count) {
	return floor((val - fromVal) / (toVal - fromVal) * count) / count * (toVal - fromVal) + fromVal;
}

void main(void) {
	vec2 p = vUv - vec2(0.5);
	float rad = quantize(atan(p.y, p.x), -PI, PI, NUM_LINES);
	rad += 1.5 * random1(rad + keyframe) * (2.0 * PI / NUM_LINES);

	float prod = abs(cross2(vec2(cos(rad), sin(rad)), p));
	float flag = step(prod, 0.01 + 0.01 * length(p) * random1(rad + keyframe));
	float strength = pow(smoothstep(0.1 + 0.05 * random1(rad + keyframe), sqrt(2.0) * 0.25, length(p)), 2.0);

	vec4 texColor = texture2D(texture, vUv);
	gl_FragColor = mix(texColor, vec4(vec3(0.0), 1.0), flag * strength);
}
`;

export const SHADER_FOIL = `
precision highp float;
uniform sampler2D texture;
varying vec2 vUv;

uniform float keyframe;
uniform float ratio;
uniform float width;
uniform float brightness;

void main(void) {
	gl_FragColor = texture2D(texture, vUv);
	float dist = ratio * vUv.x + 1.0 - (ratio + 1.0) * keyframe - vUv.y;
	gl_FragColor.rgb += brightness * max(0.0, width - abs(dist / sqrt(ratio))) / width;
}
`;

export const SHADER_GLITCH = `
#define WAVE_HEIGHT 0.05
#define COLOR_ABERR_STRENGTH 0.01
#define HORIZ_NOISE_STRENGTH 0.015
#define WARP_COUNT 2
#define WARP_MAX_WIDTH 0.35
#define WARP_MAX_HEIGHT 0.05
#define SCANLINE_STRENGTH 0.02
#define SCANLINE_FREQ 50.0
#define WHITE_NOISE_STRENGTH 0.025
#define VIGNETTE_STRENGTH 0.05

precision highp float;
uniform sampler2D texture;
varying vec2 vUv;

uniform float keyframe;

${GLSL_PI}
${GLSL_RANDOM1}
${GLSL_RANDOM2}

float step2(float fromVal, float toVal, float x) {
	return step(fromVal, x) - step(toVal, x);
}

float selectByThreshold(float test, float threshold, float v1, float v2) {
	float flag = step(threshold, test);
	return (1.0 - flag) * v1 + flag * v2;
}

float seed;
float nextRand() {
	seed = random1(seed);
	return seed;
}

void main(void) {
	seed = keyframe;
	vec2 pos = vUv;

	for (int i = 0; i < WARP_COUNT; i++) {
		float blockW = nextRand() * WARP_MAX_WIDTH;
		float blockH = nextRand() * WARP_MAX_HEIGHT;
		float blockY = 0.25 + (0.5 - blockH) * nextRand();
		float blockSrcX = 0.25 + (0.5 - blockW) * nextRand();
		float blockDistX = selectByThreshold(nextRand(), 0.5, 0.25, 0.75 - blockW);
		float flagX = step2(blockDistX, blockDistX + blockW, pos.x);
		float flagY = step2(blockY, blockY + blockH, pos.y);
		pos.x += flagX * flagY * (blockSrcX - blockDistX);
	}

	pos.x += (random1(keyframe + pos.y) - 0.5) * HORIZ_NOISE_STRENGTH;

	float y = mix(0.25, 0.75, keyframe);
	pos.y += step2(y, y + WAVE_HEIGHT, pos.y) * WAVE_HEIGHT;

	vec4 r = texture2D(texture, pos + vec2(COLOR_ABERR_STRENGTH, 0.0));
	vec4 g = texture2D(texture, pos);
	vec4 b = texture2D(texture, pos - vec2(COLOR_ABERR_STRENGTH, 0.0));
	vec4 color = vec4(r.r, g.g, b.b, (r.a + g.a + b.a) / 3.0);

	color = mix(color, vec4(vec3(0.0), 1.0), SCANLINE_STRENGTH * sin(pos.y * 2.0 * PI * SCANLINE_FREQ));
	color = mix(color, vec4(vec3(step(0.5, random2(vUv + keyframe))), 1.0), WHITE_NOISE_STRENGTH);

	float dist = 1.0 - distance(pos, vec2(0.5)) / distance(vec2(0.25), vec2(0.5));
	color.rgb *= pow(clamp(dist, 0.0, 1.0), VIGNETTE_STRENGTH);

	gl_FragColor = color;
}
`;

export const SHADER_HUESHIFT = `
precision highp float;
uniform sampler2D texture;
varying vec2 vUv;

uniform float hue;

const mat3 rgb2yiq = mat3(
	0.299,  0.587,  0.114,
	0.596, -0.274, -0.321,
	0.211, -0.523,  0.311
);

const mat3 yiq2rgb = mat3(
	1.000,  0.956,  0.621,
	1.000, -0.272, -0.647,
	1.000, -1.107,  1.705
);

void main(void) {
	vec4 col = texture2D(texture, vUv);
	vec3 yiq = rgb2yiq * col.rgb;
	float newHue = atan(yiq[2], yiq[1]) + hue;
	float chroma = sqrt(yiq[2] * yiq[2] + yiq[1] * yiq[1]);
	vec3 newYiq = vec3(yiq[0], chroma * cos(newHue), chroma * sin(newHue));
	gl_FragColor = vec4(yiq2rgb * newYiq, col.a);
}
`;

export const SHADER_MOSAIC = `
precision highp float;
uniform sampler2D texture;
varying vec2 vUv;

uniform float size;
uniform vec2 offset;

${GLSL_PREMULTIPLIED}

void main(void) {
	vec2 topLeft = vUv - mod(vUv - offset, size);
	vec4 color = vec4(0.0);
	for (float x = 0.0; x <= 10.0; x++) {
		for (float y = 0.0; y <= 10.0; y++) {
			vec2 d = size * vec2(x / 10.0, y / 10.0);
			color += premultiplied(texture2D(texture, topLeft + d));
		}
	}
	gl_FragColor = unmultiplied(color / 100.0);
}
`;

export const SHADER_WARP = `
precision highp float;
uniform sampler2D texture;
varying vec2 vUv;

uniform mat3 matrix;

void main(void) {
	vec3 warp = matrix * vec3(vUv, 1.0);
	vec2 coord = warp.xy / warp.z;
	vec2 clampedCoord = clamp(coord, vec2(0.0), vec2(1.0, 1.0));
	if (coord != clampedCoord) {
		gl_FragColor = vec4(0.0);
	} else {
		gl_FragColor = texture2D(texture, coord);
	}
}
`;

export const SHADER_WAVE = `
precision highp float;
uniform sampler2D texture;
varying vec2 vUv;

uniform float keyframe;
uniform float frequency;
uniform float amplitude;

${GLSL_PI}

void main(void) {
	vec2 pos = vec2(vUv.x, vUv.y + amplitude * sin((keyframe + vUv.x) * frequency * 2.0 * PI));
	gl_FragColor = texture2D(texture, pos);
}
`;

export const SHADER_ZOOM_BLUR = `
precision highp float;
uniform sampler2D texture;
varying vec2 vUv;

uniform vec2 center;
uniform float strength;

${GLSL_PREMULTIPLIED}

void main(void) {
	vec4 color = vec4(0.0);
	float total = 0.0;
	vec2 toCenter = center - vUv;

	for (float t = 0.0; t <= 40.0; t++) {
		float percent = t / 40.0;
		float weight = 4.0 * (percent - percent * percent);
		vec4 sampleCol = premultiplied(texture2D(texture, vUv + toCenter * percent * strength));
		color += sampleCol * weight;
		total += weight;
	}
	gl_FragColor = unmultiplied(color / total);
}
`;
