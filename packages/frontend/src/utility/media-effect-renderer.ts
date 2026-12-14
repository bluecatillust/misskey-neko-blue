/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { getMediaEffectSeasonalMeta, parseFlashTextWords } from './media-effect.js';
import { pickWeightedSeasonalMotif } from './seasonal-canvas-effect.js';
import { loadSeasonalEffectPreset } from './seasonal-effect-loader.js';
import type {
	MediaEffectConfig,
	MediaEffectIntensity,
	MediaEffectKind,
	MediaEffectSeasonalId,
	MediaEffectSpotlightColor,
	MediaEffectTextSize,
	MediaEffectTextSpeed,
	MediaEffectTextStyle,
} from './media-effect.js';
import type { SeasonalMotifSpec } from './seasonal-canvas-effect.js';

export type MediaEffectRenderMode = 'timeline' | 'lightbox' | 'modal';

type IntensityTuning = {
	readonly countMul: number;
	readonly alphaMul: number;
	readonly speedMul: number;
	readonly sizeMul: number;
};

const INTENSITY_TUNING: Readonly<Record<MediaEffectIntensity, IntensityTuning>> = {
	subtle: { countMul: 0.62, alphaMul: 0.72, speedMul: 0.86, sizeMul: 0.9 },
	normal: { countMul: 1.0, alphaMul: 1.0, speedMul: 1.0, sizeMul: 1.0 },
	vivid: { countMul: 1.5, alphaMul: 1.2, speedMul: 1.18, sizeMul: 1.12 },
};

type BurstParticle = {
	x: number;
	y: number;
	vx: number;
	vy: number;
	w: number;
	h: number;
	size: number;
	color: string;
	rot: number;
	vrot: number;
	flip: number;
	vflip: number;
	life: number;
	age: number;
};

type FireworkSpark = {
	a: number;
	dist: number;
	inner: number;
	bright: string;
	deep: string;
	r: number;
};

type FireworkBloom = {
	x: number;
	y: number;
	age: number;
	duration: number;
	maxR: number;
	sparks: FireworkSpark[];
};

type LightningBolt = {
	pts: { x: number; y: number }[];
	age: number;
	life: number;
	width: number;
};

type RainRippleItem = {
	kind: 'drop' | 'ripple';
	x: number;
	y: number;
	r: number;
	vy: number;
	age: number;
	life: number;
	maxR: number;
};

type StarItem = {
	x: number;
	y: number;
	r: number;
	phase: number;
	spd: number;
	base: string;
	glow: string;
};

type ShootingStarItem = {
	x: number;
	y: number;
	vx: number;
	vy: number;
	len: number;
	age: number;
	life: number;
	base: string;
	bright: string;
};

type FlashTextSpeedTuning = {
	readonly lifeMin: number;
	readonly lifeSpan: number;
	readonly intervalMul: number;
};

const FLASH_TEXT_SPEED_TUNING: Readonly<Record<MediaEffectTextSpeed, FlashTextSpeedTuning>> = {
	slow: { lifeMin: 1.5, lifeSpan: 0.75, intervalMul: 1.45 },
	normal: { lifeMin: 0.85, lifeSpan: 0.5, intervalMul: 1.0 },
	fast: { lifeMin: 0.46, lifeSpan: 0.34, intervalMul: 0.72 },
};

const FLASH_TEXT_SIZE_MUL: Readonly<Record<MediaEffectTextSize, number>> = {
	small: 0.52,
	normal: 0.74,
	large: 1.02,
};

type RgbTuple = readonly [number, number, number];

type SpotlightPalette = {
	readonly deep: RgbTuple;
	readonly main: RgbTuple;
	readonly soft: RgbTuple;
	readonly coreMid: RgbTuple;
	readonly tint: RgbTuple;
	readonly sparkCore: RgbTuple;
	readonly isWhite?: boolean;
};

type LoadedSeasonalMediaAsset = {
	readonly motifs: readonly SeasonalMotifSpec[];
	readonly sprites: Map<string, HTMLCanvasElement>;
};

type SeasonalMediaMotifParticle = {
	motif: SeasonalMotifSpec;
	layer: number;
	depth: number;
	x: number;
	y: number;
	size: number;
	alpha: number;
	vx: number;
	vy: number;
	swayAmp: number;
	swayFreq: number;
	swayPhase: number;
	angle: number;
	spin: number;
	twinklePhase: number;
	twinkleSpeed: number;
};

type SeasonalMediaSparkle = {
	x: number;
	y: number;
	vx: number;
	vy: number;
	r: number;
	phase: number;
	spd: number;
	color: string;
	bokeh: boolean;
};

type SeasonalMediaBurstItem = {
	isSpark: boolean;
	sparkColor: string;
	motif: SeasonalMotifSpec | null;
	x: number;
	y: number;
	vx: number;
	vy: number;
	size: number;
	rot: number;
	vrot: number;
	age: number;
	life: number;
};

const SEASONAL_MEDIA_SPRITE_SIZE = 128;
const seasonalMediaAssetCache = new Map<MediaEffectSeasonalId, LoadedSeasonalMediaAsset>();
const seasonalMediaAssetPending = new Map<MediaEffectSeasonalId, Promise<LoadedSeasonalMediaAsset>>();

function bakeSeasonalMediaSprites(motifs: readonly SeasonalMotifSpec[]): Map<string, HTMLCanvasElement> {
	const map = new Map<string, HTMLCanvasElement>();
	if (typeof window === 'undefined' || window.document == null) return map;
	for (const motif of motifs) {
		const spriteCanvas = window.document.createElement('canvas');
		spriteCanvas.width = SEASONAL_MEDIA_SPRITE_SIZE;
		spriteCanvas.height = SEASONAL_MEDIA_SPRITE_SIZE;
		const spriteCtx = spriteCanvas.getContext('2d');
		if (spriteCtx == null) continue;
		spriteCtx.save();
		spriteCtx.translate(SEASONAL_MEDIA_SPRITE_SIZE / 2, SEASONAL_MEDIA_SPRITE_SIZE / 2);
		spriteCtx.shadowColor = 'rgba(255, 255, 255, 0.35)';
		spriteCtx.shadowBlur = 4;
		motif.draw(spriteCtx, false);
		spriteCtx.restore();
		map.set(motif.id, spriteCanvas);
	}
	return map;
}

function requestSeasonalMediaAsset(
	seasonalId: MediaEffectSeasonalId,
	onLoaded: (asset: LoadedSeasonalMediaAsset) => void,
): LoadedSeasonalMediaAsset | null {
	const cached = seasonalMediaAssetCache.get(seasonalId);
	if (cached != null) return cached;

	let pending = seasonalMediaAssetPending.get(seasonalId);
	if (pending == null) {
		pending = loadSeasonalEffectPreset(seasonalId).then((preset) => {
			const motifs = seasonalId === 'rainy-season'
				? preset.motifs.filter((m) => m.id !== 'raindrop')
				: preset.motifs;
			const asset: LoadedSeasonalMediaAsset = {
				motifs,
				sprites: bakeSeasonalMediaSprites(motifs),
			};
			seasonalMediaAssetCache.set(seasonalId, asset);
			seasonalMediaAssetPending.delete(seasonalId);
			return asset;
		}).catch((err) => {
			seasonalMediaAssetPending.delete(seasonalId);
			throw err;
		});
		seasonalMediaAssetPending.set(seasonalId, pending);
	}
	void pending.then(onLoaded).catch(() => {});
	return null;
}

type SpotlightFixedColor = Exclude<MediaEffectSpotlightColor, 'live' | 'random'>;

const SPOTLIGHT_FIXED_PALETTES: Readonly<Record<SpotlightFixedColor, SpotlightPalette>> = {
	pink: { deep: [219, 39, 119], main: [236, 72, 153], soft: [244, 114, 182], coreMid: [251, 146, 208], tint: [255, 224, 244], sparkCore: [255, 245, 251] },
	red: { deep: [220, 38, 38], main: [239, 68, 68], soft: [248, 113, 113], coreMid: [252, 165, 165], tint: [255, 228, 228], sparkCore: [255, 245, 245] },
	orange: { deep: [234, 88, 12], main: [249, 115, 22], soft: [251, 146, 60], coreMid: [253, 186, 116], tint: [255, 237, 213], sparkCore: [255, 248, 238] },
	yellow: { deep: [202, 138, 4], main: [234, 179, 8], soft: [250, 204, 21], coreMid: [253, 224, 71], tint: [254, 249, 195], sparkCore: [255, 253, 232] },
	lime: { deep: [101, 163, 13], main: [132, 204, 22], soft: [163, 230, 53], coreMid: [190, 242, 100], tint: [236, 252, 203], sparkCore: [247, 254, 231] },
	green: { deep: [5, 150, 105], main: [16, 185, 129], soft: [52, 211, 153], coreMid: [110, 231, 183], tint: [209, 250, 229], sparkCore: [236, 253, 245] },
	cyan: { deep: [2, 132, 199], main: [14, 165, 233], soft: [56, 189, 248], coreMid: [125, 211, 252], tint: [224, 242, 254], sparkCore: [240, 249, 255] },
	blue: { deep: [29, 78, 216], main: [59, 130, 246], soft: [96, 165, 250], coreMid: [147, 197, 253], tint: [219, 234, 254], sparkCore: [239, 246, 255] },
	purple: { deep: [126, 34, 206], main: [168, 85, 247], soft: [192, 132, 252], coreMid: [216, 180, 254], tint: [243, 232, 255], sparkCore: [250, 245, 255] },
	white: { deep: [148, 163, 184], main: [226, 232, 240], soft: [241, 245, 249], coreMid: [248, 250, 252], tint: [255, 255, 255], sparkCore: [255, 255, 255], isWhite: true },
};

const SPOTLIGHT_CYCLE_COLORS: readonly SpotlightFixedColor[] = [
	'pink',
	'red',
	'orange',
	'yellow',
	'lime',
	'green',
	'cyan',
	'blue',
	'purple',
];

const SPOTLIGHT_RANDOM_HOLD_SECONDS = 2.2;
const SPOTLIGHT_RANDOM_FADE_SECONDS = 0.28;

function rgbaTuple(rgb: RgbTuple, alpha: number): string {
	return `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${alpha})`;
}

function rgbTuple(rgb: RgbTuple): string {
	return `rgb(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])})`;
}

function lerpRgbTuple(a: RgbTuple, b: RgbTuple, t: number): RgbTuple {
	return [
		a[0] + (b[0] - a[0]) * t,
		a[1] + (b[1] - a[1]) * t,
		a[2] + (b[2] - a[2]) * t,
	];
}

function lerpSpotlightPalette(a: SpotlightPalette, b: SpotlightPalette, t: number): SpotlightPalette {
	return {
		deep: lerpRgbTuple(a.deep, b.deep, t),
		main: lerpRgbTuple(a.main, b.main, t),
		soft: lerpRgbTuple(a.soft, b.soft, t),
		coreMid: lerpRgbTuple(a.coreMid, b.coreMid, t),
		tint: lerpRgbTuple(a.tint, b.tint, t),
		sparkCore: lerpRgbTuple(a.sparkCore, b.sparkCore, t),
	};
}

function sampleLiveSpotlightPalette(pos: number): SpotlightPalette {
	const count = SPOTLIGHT_CYCLE_COLORS.length;
	const wrapped = ((pos % count) + count) % count;
	const idxA = Math.floor(wrapped);
	const idxB = (idxA + 1) % count;
	const frac = wrapped - idxA;
	const smooth = frac * frac * (3 - 2 * frac);
	return lerpSpotlightPalette(
		SPOTLIGHT_FIXED_PALETTES[SPOTLIGHT_CYCLE_COLORS[idxA]],
		SPOTLIGHT_FIXED_PALETTES[SPOTLIGHT_CYCLE_COLORS[idxB]],
		smooth,
	);
}

type SplashContourNode = {
	a: number;
	baseR: number;
	outR: number;
};

type SplashTipHighlight = {
	a: number;
	rBase: number;
	rOut: number;
	size: number;
};

type SplashContour = {
	nodes: SplashContourNode[];
	tipHighlights: SplashTipHighlight[];
};

type SplashSubBlob = {
	x: number;
	y: number;
	rot: number;
	contour: SplashContour;
};

type SplashDroplet = {
	angle: number;
	dist: number;
	r: number;
	stretch: number;
	teardrop: boolean;
};

type WhiteSplashItem = {
	x: number;
	y: number;
	r: number;
	rot: number;
	squashY: number;
	contour: SplashContour;
	subSplashes: SplashSubBlob[];
	drops: SplashDroplet[];
	slideY: number;
	slideSpd: number;
	age: number;
	life: number;
};

type SpotlightBeam = {
	anchorX: number;
	baseAngle: number;
	amp: number;
	freq: number;
	phase: number;
	spread: number;
};

type SpotlightCircle = {
	fx: number;
	fy: number;
	px: number;
	py: number;
	rFrac: number;
};

type FlashWordSpark = {
	ox: number;
	oy: number;
	r: number;
};

type FlashWordItem = {
	word: string;
	style: MediaEffectTextStyle;
	x: number;
	y: number;
	fontSize: number;
	angle: number;
	c1: string;
	c2: string;
	sparks: FlashWordSpark[];
	seed: number;
	age: number;
	life: number;
};

// ===== Dual-Layer Drawing Primitives (Visible on both Dark and White Backgrounds) =====

function traceSparkle4Path(ctx: CanvasRenderingContext2D, r: number): void {
	ctx.beginPath();
	for (let i = 0; i < 8; i++) {
		const rad = i % 2 === 0 ? r : r * 0.24;
		const a = (i * Math.PI) / 4;
		const px = Math.cos(a) * rad;
		const py = Math.sin(a) * rad;
		if (i === 0) ctx.moveTo(px, py);
		else ctx.lineTo(px, py);
	}
	ctx.closePath();
}

function drawSparkleDual(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	r: number,
	baseColor: string,
	glowColor: string,
): void {
	ctx.save();
	ctx.translate(x, y);

	ctx.globalCompositeOperation = 'source-over';
	ctx.shadowColor = glowColor;
	ctx.shadowBlur = Math.max(4, r * 0.65);
	ctx.fillStyle = baseColor;
	traceSparkle4Path(ctx, r);
	ctx.fill();

	ctx.shadowBlur = 0;
	ctx.strokeStyle = glowColor;
	ctx.lineWidth = Math.max(0.8, r * 0.08);
	ctx.stroke();

	ctx.globalCompositeOperation = 'lighter';
	ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
	traceSparkle4Path(ctx, r * 0.62);
	ctx.fill();
	ctx.restore();
}

function drawSakuraPetal(
	ctx: CanvasRenderingContext2D,
	size: number,
	fillTop: string,
	fillBot: string,
	strokeColor: string,
): void {
	const g = ctx.createLinearGradient(0, -size, 0, size);
	g.addColorStop(0, fillTop);
	g.addColorStop(1, fillBot);
	ctx.fillStyle = g;
	ctx.beginPath();
	ctx.moveTo(0, size);
	ctx.bezierCurveTo(-size * 0.95, size * 0.25, -size * 0.72, -size * 0.92, -size * 0.14, -size * 0.85);
	ctx.lineTo(0, -size * 0.56);
	ctx.lineTo(size * 0.14, -size * 0.85);
	ctx.bezierCurveTo(size * 0.72, -size * 0.92, size * 0.95, size * 0.25, 0, size);
	ctx.closePath();
	ctx.fill();
	ctx.strokeStyle = strokeColor;
	ctx.lineWidth = Math.max(0.9, size * 0.09);
	ctx.stroke();
}

function drawSnowCrystalDual(ctx: CanvasRenderingContext2D, r: number): void {
	ctx.lineCap = 'round';
	const drawBranches = (width: number, color: string) => {
		ctx.strokeStyle = color;
		ctx.lineWidth = width;
		for (let i = 0; i < 6; i++) {
			ctx.save();
			ctx.rotate((i * Math.PI) / 3);
			ctx.beginPath();
			ctx.moveTo(0, 0);
			ctx.lineTo(0, -r);
			ctx.moveTo(0, -r * 0.52);
			ctx.lineTo(-r * 0.26, -r * 0.75);
			ctx.moveTo(0, -r * 0.52);
			ctx.lineTo(r * 0.26, -r * 0.75);
			ctx.stroke();
			ctx.restore();
		}
	};
	ctx.shadowColor = 'rgba(56, 152, 236, 0.55)';
	ctx.shadowBlur = Math.max(4, r * 0.45);
	drawBranches(Math.max(2.2, r * 0.2), 'rgba(96, 180, 250, 0.72)');
	ctx.shadowBlur = 0;
	drawBranches(Math.max(1.1, r * 0.1), '#ffffff');
}

function drawHeartDual(
	ctx: CanvasRenderingContext2D,
	r: number,
	fill: string,
	stroke: string,
	glow: string,
): void {
	ctx.save();
	const s = r / 30;
	ctx.scale(s, s);
	ctx.beginPath();
	ctx.moveTo(0, 24);
	ctx.bezierCurveTo(-34, 4, -34, -24, -14, -24);
	ctx.bezierCurveTo(-5, -24, 0, -16, 0, -11);
	ctx.bezierCurveTo(0, -16, 5, -24, 14, -24);
	ctx.bezierCurveTo(34, -24, 34, 4, 0, 24);
	ctx.closePath();
	ctx.shadowColor = glow;
	ctx.shadowBlur = 10;
	ctx.fillStyle = fill;
	ctx.fill();
	ctx.shadowBlur = 0;
	ctx.strokeStyle = stroke;
	ctx.lineWidth = 2.4;
	ctx.stroke();
	ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
	ctx.beginPath();
	ctx.ellipse(-11, -10, 6.2, 3.8, -0.5, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function drawBluePaw(ctx: CanvasRenderingContext2D, r: number): void {
	ctx.save();
	const s = r / 36;
	ctx.scale(s, s);
	const grad = ctx.createRadialGradient(-6, -8, 4, 0, 8, 38);
	grad.addColorStop(0, '#bae6fd');
	grad.addColorStop(0.5, '#29a8f5');
	grad.addColorStop(1, '#0369a1');
	ctx.shadowColor = 'rgba(14, 165, 233, 0.65)';
	ctx.shadowBlur = 10;
	ctx.fillStyle = grad;
	ctx.strokeStyle = 'rgba(12, 74, 110, 0.45)';
	ctx.lineWidth = 2.2;
	ctx.beginPath();
	ctx.moveTo(0, -5);
	ctx.bezierCurveTo(14, -5, 24, 10, 20, 21);
	ctx.bezierCurveTo(17, 29, 7, 29, 0, 24);
	ctx.bezierCurveTo(-7, 29, -17, 29, -20, 21);
	ctx.bezierCurveTo(-24, 10, -14, -5, 0, -5);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();

	const toes: readonly [number, number, number, number, number][] = [
		[-24, -5, 7.5, 10.5, -0.4],
		[-9, -20, 7.5, 11, -0.14],
		[9, -20, 7.5, 11, 0.14],
		[24, -5, 7.5, 10.5, 0.4],
	];
	for (const [x, y, rx, ry, rot] of toes) {
		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(rot);
		ctx.beginPath();
		ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
		ctx.restore();
	}
	ctx.shadowBlur = 0;
	ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
	ctx.beginPath();
	ctx.ellipse(-6, 7, 6.2, 3.6, -0.5, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function buildOrganicSplashContour(r: number, variant: number): SplashContour {
	const lobeCount = variant === 0 ? 7 : variant === 1 ? 5 : variant === 2 ? 6 : variant === 3 ? 6 : 5;
	const weights: number[] = [];
	let wSum = 0;
	for (let i = 0; i < lobeCount; i++) {
		const w = 0.72 + Math.random() * 0.65;
		weights.push(w);
		wSum += w;
	}
	const spans = weights.map(w => (w / wSum) * Math.PI * 2);
	let cursor = 0;
	const nodes: SplashContourNode[] = [];
	const tipHighlights: SplashTipHighlight[] = [];

	for (let i = 0; i < lobeCount; i++) {
		const span = spans[i];
		const startA = cursor;
		const midA = startA + span * 0.5;
		cursor += span;

		const valleyBase = variant === 2 ? 0.74 : variant === 3 ? 0.62 : 0.67;
		const valleyR = r * (valleyBase + Math.random() * 0.11);
		nodes.push({ a: startA, baseR: valleyR, outR: valleyR });

		const isDirectionalFocus = variant === 1 && (i === 0 || i === 1);
		const isLong = isDirectionalFocus
			|| (variant === 3 && i % 2 === 0)
			|| (variant === 0 && (i % 2 === 0 || Math.random() < 0.3))
			|| (variant === 4 && i % 2 === 0)
			|| (variant === 2 && i % 3 === 0);

		if (isLong) {
			const lenMul = isDirectionalFocus
				? (0.72 + Math.random() * 0.32)
				: variant === 3
					? (0.68 + Math.random() * 0.28)
					: variant === 2
						? (0.42 + Math.random() * 0.18)
						: (0.52 + Math.random() * 0.28);
			const neckHalf = Math.min(span * 0.17, 0.14 + Math.random() * 0.04);
			const tipHalf = Math.min(span * 0.23, neckHalf * (1.22 + Math.random() * 0.22));
			const neckR = r * (0.76 + lenMul * 0.28);
			const tipShoulderR = r * (0.86 + lenMul * 0.46);
			const tipApexR = r * (0.94 + lenMul * 0.56);

			nodes.push({ a: midA - neckHalf, baseR: r * 0.78, outR: neckR });
			nodes.push({ a: midA - tipHalf, baseR: r * 0.84, outR: tipShoulderR });
			nodes.push({ a: midA, baseR: r * 0.9, outR: tipApexR });
			nodes.push({ a: midA + tipHalf, baseR: r * 0.84, outR: tipShoulderR });
			nodes.push({ a: midA + neckHalf, baseR: r * 0.78, outR: neckR });

			tipHighlights.push({
				a: midA - tipHalf * 0.16,
				rBase: r * 0.78,
				rOut: tipApexR * 0.84,
				size: Math.max(2.0, r * (0.085 + Math.random() * 0.045)),
			});
		} else {
			const bumpHalf = span * (0.24 + Math.random() * 0.08);
			const bumpOut = r * (variant === 2 ? (0.94 + Math.random() * 0.18) : (0.84 + Math.random() * 0.22));
			nodes.push({ a: midA - bumpHalf, baseR: r * 0.76, outR: bumpOut * 0.94 });
			nodes.push({ a: midA, baseR: r * 0.82, outR: bumpOut });
			nodes.push({ a: midA + bumpHalf, baseR: r * 0.76, outR: bumpOut * 0.94 });
		}
	}

	return { nodes, tipHighlights };
}

function traceOrganicSpline(
	ctx: CanvasRenderingContext2D,
	nodes: readonly SplashContourNode[],
	spreadProg: number,
	squashY = 1,
): void {
	const n = nodes.length;
	if (n < 3) return;
	const pts: { x: number; y: number }[] = new Array(n);
	for (let i = 0; i < n; i++) {
		const nd = nodes[i];
		const rad = nd.baseR + (nd.outR - nd.baseR) * spreadProg;
		pts[i] = {
			x: Math.cos(nd.a) * rad,
			y: Math.sin(nd.a) * rad * squashY,
		};
	}
	ctx.beginPath();
	ctx.moveTo(pts[0].x, pts[0].y);
	for (let i = 0; i < n; i++) {
		const p0 = pts[(i - 1 + n) % n];
		const p1 = pts[i];
		const p2 = pts[(i + 1) % n];
		const p3 = pts[(i + 2) % n];
		const cp1x = p1.x + (p2.x - p0.x) / 6;
		const cp1y = p1.y + (p2.y - p0.y) / 6;
		const cp2x = p2.x - (p3.x - p1.x) / 6;
		const cp2y = p2.y - (p3.y - p1.y) / 6;
		ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
	}
	ctx.closePath();
}

function traceTeardrop(ctx: CanvasRenderingContext2D, len: number, rad: number): void {
	ctx.beginPath();
	ctx.moveTo(-len * 0.72, 0);
	ctx.bezierCurveTo(-len * 0.25, -rad * 0.85, len * 0.35, -rad * 1.05, len * 0.48, 0);
	ctx.bezierCurveTo(len * 0.35, rad * 1.05, -len * 0.25, rad * 0.85, -len * 0.72, 0);
	ctx.closePath();
}

function drawWhiteSplash(
	ctx: CanvasRenderingContext2D,
	s: WhiteSplashItem,
	popScale: number,
	spreadProg: number,
): void {
	ctx.save();
	ctx.translate(s.x, s.y + s.slideY);

	const grad = ctx.createRadialGradient(-s.r * 0.25, -s.r * 0.25, s.r * 0.08, 0, 0, s.r * 1.85);
	grad.addColorStop(0, '#ffffff');
	grad.addColorStop(0.64, '#f8fafc');
	grad.addColorStop(1, '#e4ecf5');

	const outlineColor = 'rgba(115, 134, 158, 0.42)';
	const shadowColor = 'rgba(82, 102, 128, 0.42)';

	ctx.rotate(s.rot);
	ctx.scale(popScale, popScale);

	// PASS 1: Outer shadow + outer contour stroke
	ctx.save();
	ctx.strokeStyle = outlineColor;
	ctx.lineJoin = 'round';
	ctx.lineCap = 'round';
	ctx.shadowColor = shadowColor;
	ctx.shadowBlur = 7;
	ctx.shadowOffsetY = 2;
	ctx.lineWidth = 2.5 / Math.max(0.4, popScale);
	traceOrganicSpline(ctx, s.contour.nodes, spreadProg, s.squashY);
	ctx.stroke();

	for (const sub of s.subSplashes) {
		ctx.save();
		ctx.translate(sub.x * (0.55 + 0.45 * spreadProg), sub.y * (0.55 + 0.45 * spreadProg));
		ctx.rotate(sub.rot);
		traceOrganicSpline(ctx, sub.contour.nodes, spreadProg, 1);
		ctx.stroke();
		ctx.restore();
	}
	ctx.restore();

	// PASS 2: Seamless solid liquid fill (zero internal seams)
	ctx.save();
	ctx.fillStyle = grad;
	traceOrganicSpline(ctx, s.contour.nodes, spreadProg, s.squashY);
	ctx.fill();

	for (const sub of s.subSplashes) {
		ctx.save();
		ctx.translate(sub.x * (0.55 + 0.45 * spreadProg), sub.y * (0.55 + 0.45 * spreadProg));
		ctx.rotate(sub.rot);
		traceOrganicSpline(ctx, sub.contour.nodes, spreadProg, 1);
		ctx.fill();
		ctx.restore();
	}
	ctx.restore();

	// PASS 3: Glossy liquid specular highlights + flying droplets
	ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
	ctx.beginPath();
	ctx.ellipse(-s.r * 0.22, -s.r * 0.22, s.r * 0.28, s.r * 0.12, -0.62, 0, Math.PI * 2);
	ctx.fill();
	ctx.beginPath();
	ctx.arc(s.r * 0.02, -s.r * 0.36, s.r * 0.075, 0, Math.PI * 2);
	ctx.fill();

	for (const th of s.contour.tipHighlights) {
		const rad = th.rBase + (th.rOut - th.rBase) * spreadProg;
		const hx = Math.cos(th.a) * rad;
		const hy = Math.sin(th.a) * rad * s.squashY;
		ctx.beginPath();
		ctx.ellipse(hx, hy, th.size * 0.65, th.size * 0.38, th.a - 0.5, 0, Math.PI * 2);
		ctx.fill();
	}

	for (const drop of s.drops) {
		const dist = drop.dist * (0.4 + 0.6 * spreadProg);
		const dx = Math.cos(drop.angle) * dist;
		const dy = Math.sin(drop.angle) * dist;
		ctx.save();
		ctx.translate(dx, dy);
		ctx.rotate(drop.angle);
		ctx.shadowColor = 'rgba(82, 102, 128, 0.34)';
		ctx.shadowBlur = 4;
		ctx.shadowOffsetY = 1;
		ctx.fillStyle = grad;
		ctx.strokeStyle = outlineColor;
		ctx.lineWidth = 1.25;
		if (drop.teardrop) {
			traceTeardrop(ctx, drop.r * 2.7, drop.r);
		} else {
			ctx.beginPath();
			ctx.ellipse(0, 0, drop.r * drop.stretch, drop.r, 0, 0, Math.PI * 2);
		}
		ctx.fill();
		ctx.shadowBlur = 0;
		ctx.stroke();
		if (drop.r >= 3.0) {
			ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
			ctx.beginPath();
			ctx.arc(drop.teardrop ? drop.r * 0.2 : -drop.r * 0.22, -drop.r * 0.24, drop.r * 0.28, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.restore();
	}

	ctx.restore();
}

// ===== Renderer Instance =====

export class MediaEffectCanvasRenderer {
	public readonly canvas: HTMLCanvasElement;
	public readonly mode: MediaEffectRenderMode;
	private ctx: CanvasRenderingContext2D;
	private effect: MediaEffectConfig | null;
	private active = false;
	private inView = true;
	private w = 1;
	private h = 1;
	private dpr = 1;
	private t = Math.random() * 10;
	private burstAge = 99;
	private particles: Record<string, any>[] = [];
	private burstParticles: BurstParticle[] = [];
	private fireworks: FireworkBloom[] = [];
	private bolts: LightningBolt[] = [];
	private ripples: RainRippleItem[] = [];
	private stars: StarItem[] = [];
	private shoots: ShootingStarItem[] = [];
	private splashes: WhiteSplashItem[] = [];
	private spotBeams: SpotlightBeam[] = [];
	private spotCircles: SpotlightCircle[] = [];
	private spotRandomPrevIdx = Math.floor(Math.random() * SPOTLIGHT_CYCLE_COLORS.length);
	private spotRandomCurrIdx = (this.spotRandomPrevIdx + 1 + Math.floor(Math.random() * (SPOTLIGHT_CYCLE_COLORS.length - 1))) % SPOTLIGHT_CYCLE_COLORS.length;
	private spotRandomTimer = 0;
	private seasonalMotifs: SeasonalMediaMotifParticle[] = [];
	private seasonalSparkles: SeasonalMediaSparkle[] = [];
	private seasonalBurst: SeasonalMediaBurstItem[] = [];
	private flashWords: FlashWordItem[] = [];
	private cooldown = 0;
	private disposed = false;

	constructor(
		canvas: HTMLCanvasElement,
		options: {
			mode: MediaEffectRenderMode;
			effect: MediaEffectConfig | null;
		},
	) {
		const ctx = canvas.getContext('2d');
		if (ctx == null) {
			throw new Error('Failed to get 2D canvas context for media effect');
		}
		this.canvas = canvas;
		this.ctx = ctx;
		this.mode = options.mode;
		this.effect = options.effect;
		this.resize();
	}

	public isRunning(): boolean {
		return !this.disposed && this.active && this.inView && this.effect != null && this.canvas.isConnected !== false;
	}

	public setInView(inView: boolean): void {
		this.inView = inView;
		sharedTicker.syncLoop();
	}

	public setActive(active: boolean): void {
		if (this.active === active) return;
		this.active = active;
		if (!active) {
			this.clear();
		}
		sharedTicker.syncLoop();
	}

	public setEffect(effect: MediaEffectConfig | null): void {
		const prev = this.effect;
		const majorSame =
			(prev == null && effect == null) ||
			(prev != null && effect != null && prev.kind === effect.kind && prev.intensity === effect.intensity && prev.seasonalId === effect.seasonalId);
		const flashOptChanged =
			prev != null &&
			effect != null &&
			effect.kind === 'flash-text' &&
			(prev.text !== effect.text ||
				prev.textStyle !== effect.textStyle ||
				prev.textSpeed !== effect.textSpeed ||
				prev.textSize !== effect.textSize);
		const spotlightColorChanged =
			prev != null &&
			effect != null &&
			effect.kind === 'pink-spotlight' &&
			(prev.spotlightColor ?? 'pink') !== (effect.spotlightColor ?? 'pink');
		this.effect = effect;
		if (!majorSame) {
			this.resetState();
		} else if (flashOptChanged) {
			this.flashWords = [];
			this.cooldown = 0.02;
		} else if (spotlightColorChanged) {
			this.burstAge = 0;
			if (effect?.spotlightColor === 'random') {
				this.spotRandomTimer = 0;
			}
		}
		sharedTicker.syncLoop();
	}

	public clear(): void {
		this.ctx.clearRect(0, 0, this.w, this.h);
	}

	public resize(): void {
		if (this.disposed) return;
		// Prefer CSS layout dimensions (clientWidth/clientHeight) over getBoundingClientRect()
		// so ancestor CSS transform: scale(< 1) opening animations (e.g. MkLightbox) do not
		// lock the canvas backing store to a shrunken blurry resolution.
		const layoutW = this.canvas.clientWidth;
		const layoutH = this.canvas.clientHeight;
		let rawW = layoutW;
		let rawH = layoutH;
		if (!(rawW > 0 && rawH > 0)) {
			const rect = this.canvas.getBoundingClientRect();
			rawW = rect.width;
			rawH = rect.height;
		}
		const w = Math.max(1, Math.round(rawW));
		const h = Math.max(1, Math.round(rawH));
		const maxDpr = this.mode === 'lightbox' ? 2 : 1.5;
		const dpr = Math.min((typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1, maxDpr);
		if (w === this.w && h === this.h && dpr === this.dpr) return;
		this.w = w;
		this.h = h;
		this.dpr = dpr;
		this.canvas.width = Math.round(w * dpr);
		this.canvas.height = Math.round(h * dpr);
		this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		this.resetState();
	}

	public triggerBurst(): void {
		this.burstAge = 0;
		this.burstParticles = [];
		if (this.effect == null || this.mode === 'timeline') return;
		const kind = this.effect.kind;
		const ic = INTENSITY_TUNING[this.effect.intensity];
		const { w, h } = this;

		if (kind === 'fireworks') {
			const count = Math.round(3 * ic.countMul);
			for (let i = 0; i < count; i++) {
				this.spawnFirework(
					w * (0.2 + ((i + 0.5) / Math.max(1, count)) * 0.6 + (Math.random() - 0.5) * 0.08),
					h * (0.22 + Math.random() * 0.28),
					true,
				);
			}
		} else if (kind === 'confetti') {
			const n = Math.round(72 * ic.countMul);
			const palette = ['#f43f5e', '#f59e0b', '#0ea5e9', '#10b981', '#a855f7', '#fb7185', '#facc15'];
			for (let i = 0; i < n; i++) {
				const left = i % 2 === 0;
				const angle = left
					? (-Math.PI * 0.36 + (Math.random() - 0.5) * 0.65)
					: (-Math.PI * 0.64 + (Math.random() - 0.5) * 0.65);
				const spd = (380 + Math.random() * 440) * ic.speedMul;
				this.burstParticles.push({
					x: left ? w * 0.06 : w * 0.94,
					y: h * (0.72 + Math.random() * 0.18),
					vx: Math.cos(angle) * spd,
					vy: Math.sin(angle) * spd,
					w: (7 + Math.random() * 8) * ic.sizeMul,
					h: (4 + Math.random() * 6) * ic.sizeMul,
					size: 0,
					color: palette[i % palette.length],
					rot: Math.random() * Math.PI * 2,
					vrot: (Math.random() - 0.5) * 10,
					flip: Math.random() * Math.PI * 2,
					vflip: 6 + Math.random() * 7,
					life: 2.2 + Math.random() * 1.4,
					age: 0,
				});
			}
		} else if (
			kind === 'sakura-storm' ||
			kind === 'heart-shower' ||
			kind === 'sparkle' ||
			kind === 'neko-blue' ||
			kind === 'magic-aura'
		) {
			const n = Math.round(36 * ic.countMul);
			for (let i = 0; i < n; i++) {
				const a = Math.random() * Math.PI * 2;
				const spd = (140 + Math.random() * 280) * ic.speedMul;
				this.burstParticles.push({
					x: w * 0.5 + (Math.random() - 0.5) * w * 0.25,
					y: h * 0.5 + (Math.random() - 0.5) * h * 0.2,
					vx: Math.cos(a) * spd,
					vy: Math.sin(a) * spd - 40,
					w: 0,
					h: 0,
					size: (10 + Math.random() * 16) * ic.sizeMul,
					color: '#ffffff',
					rot: Math.random() * Math.PI * 2,
					vrot: (Math.random() - 0.5) * 4,
					flip: 0,
					vflip: 0,
					life: 1.3 + Math.random() * 0.9,
					age: 0,
				});
			}
		} else if (kind === 'lightning') {
			this.spawnBolt(true);
			this.spawnBolt(true);
		} else if (kind === 'shooting-stars') {
			this.spawnShootingStar(true);
			this.spawnShootingStar(true);
		} else if (kind === 'white-splash') {
			const n = Math.min(4, Math.max(2, Math.round(2.5 * ic.countMul)));
			for (let i = 0; i < n; i++) {
				this.spawnWhiteSplash(
					w * (0.24 + Math.random() * 0.52),
					h * (0.22 + Math.random() * 0.54),
					true,
				);
			}
		} else if (kind === 'flash-text') {
			this.spawnFlashWord(true);
			this.spawnFlashWord(true);
		} else if (kind === 'seasonal-limited' && this.effect.seasonalId != null) {
			this.spawnSeasonalLimitedBurst(this.effect.seasonalId, ic);
		}
	}

	public dispose(): void {
		if (this.disposed) return;
		this.disposed = true;
		this.active = false;
		this.clear();
		sharedTicker.unregister(this);
	}

	private resetState(): void {
		this.particles = [];
		this.fireworks = [];
		this.bolts = [];
		this.ripples = [];
		this.stars = [];
		this.shoots = [];
		this.splashes = [];
		this.spotBeams = [];
		this.spotCircles = [];
		this.seasonalMotifs = [];
		this.seasonalSparkles = [];
		this.seasonalBurst = [];
		this.flashWords = [];
		this.cooldown = 0.2;

		if (this.effect == null) {
			this.clear();
			return;
		}

		const ic = INTENSITY_TUNING[this.effect.intensity];
		const areaScale = this.mode === 'lightbox'
			? Math.max(0.85, Math.min(2.2, (this.w * this.h) / (1100 * 700)))
			: Math.max(0.45, Math.min(1.15, (this.w * this.h) / (460 * 280)));
		const count = (base: number) => Math.max(6, Math.round(base * areaScale * ic.countMul));

		switch (this.effect.kind) {
			case 'sparkle': {
				const palette: readonly [string, string][] = [
					['#fbbf24', '#f59e0b'],
					['#38bdf8', '#0284c7'],
					['#f472b6', '#db2777'],
					['#a78bfa', '#7c3aed'],
					['#fde047', '#ca8a04'],
				];
				const n = count(this.mode === 'lightbox' ? 54 : 24);
				for (let i = 0; i < n; i++) {
					const [base, glow] = palette[i % palette.length];
					this.particles.push({
						x: Math.random() * this.w,
						y: Math.random() * this.h,
						vx: (Math.random() - 0.5) * 18,
						vy: -(10 + Math.random() * 24),
						r: (5.5 + Math.random() * (this.mode === 'lightbox' ? 13 : 8.5)) * ic.sizeMul,
						phase: Math.random() * Math.PI * 2,
						twinkleSpd: 2.2 + Math.random() * 3.2,
						base,
						glow,
						bokeh: i % 3 === 0,
					});
				}
				break;
			}
			case 'magic-aura': {
				const palette: readonly [string, string][] = [
					['#6366f1', '#4338ca'],
					['#a855f7', '#7e22ce'],
					['#06b6d4', '#0e7490'],
					['#ec4899', '#be185d'],
					['#eab308', '#a16207'],
				];
				const n = count(this.mode === 'lightbox' ? 68 : 30);
				for (let i = 0; i < n; i++) {
					const [base, deep] = palette[i % palette.length];
					this.particles.push({
						x: Math.random() * this.w,
						y: Math.random() * this.h,
						vy: -(24 + Math.random() * 52),
						swayAmp: 18 + Math.random() * 36,
						swayFreq: 1.2 + Math.random() * 2.0,
						phase: Math.random() * Math.PI * 2,
						r: (2.6 + Math.random() * (this.mode === 'lightbox' ? 6.5 : 4.4)) * ic.sizeMul,
						base,
						deep,
					});
				}
				break;
			}
			case 'hologram': {
				const n = count(this.mode === 'lightbox' ? 55 : 24);
				for (let i = 0; i < n; i++) {
					this.particles.push({
						x: Math.random() * this.w,
						y: Math.random() * this.h,
						r: (3.5 + Math.random() * 7) * ic.sizeMul,
						phase: Math.random() * Math.PI * 2,
						spd: 2.5 + Math.random() * 3.5,
						hue: Math.random() * 360,
					});
				}
				break;
			}
			case 'fireworks': {
				this.cooldown = 0.15;
				break;
			}
			case 'confetti': {
				const palette = ['#f43f5e', '#f59e0b', '#0ea5e9', '#10b981', '#a855f7', '#f97316', '#facc15'];
				const n = count(this.mode === 'lightbox' ? 64 : 28);
				for (let i = 0; i < n; i++) {
					this.particles.push({
						x: Math.random() * this.w,
						y: Math.random() * this.h,
						vx: (Math.random() - 0.5) * 26,
						vy: 42 + Math.random() * 64,
						w: (7 + Math.random() * 7) * ic.sizeMul,
						h: (4 + Math.random() * 5) * ic.sizeMul,
						rot: Math.random() * Math.PI * 2,
						vrot: (Math.random() - 0.5) * 4.2,
						flip: Math.random() * Math.PI * 2,
						vflip: 3.5 + Math.random() * 5,
						sway: Math.random() * Math.PI * 2,
						color: palette[i % palette.length],
					});
				}
				break;
			}
			case 'heart-shower': {
				const palette: readonly [string, string][] = [
					['#fb7185', '#e11d48'],
					['#f472b6', '#db2777'],
					['#c084fc', '#9333ea'],
					['#fda4af', '#f43f5e'],
					['#facc15', '#ca8a04'],
				];
				const n = count(this.mode === 'lightbox' ? 42 : 18);
				for (let i = 0; i < n; i++) {
					const [fill, stroke] = palette[i % palette.length];
					this.particles.push({
						x: Math.random() * this.w,
						y: Math.random() * this.h,
						vy: -(22 + Math.random() * 44),
						swayAmp: 12 + Math.random() * 24,
						swayFreq: 1.0 + Math.random() * 1.4,
						phase: Math.random() * Math.PI * 2,
						r: (7.5 + Math.random() * (this.mode === 'lightbox' ? 14 : 9)) * ic.sizeMul,
						rot: (Math.random() - 0.5) * 0.45,
						fill,
						stroke,
						star: i % 4 === 0,
					});
				}
				break;
			}
			case 'sakura-storm': {
				const n = count(this.mode === 'lightbox' ? 56 : 24);
				for (let i = 0; i < n; i++) {
					const layer = i % 7 === 0 ? 2 : (i % 3 === 0 ? 1 : 0);
					this.particles.push({
						x: Math.random() * this.w,
						y: Math.random() * this.h,
						layer,
						vx: 48 + layer * 42 + Math.random() * 38,
						vy: 32 + layer * 26 + Math.random() * 28,
						size: (layer === 2 ? 15 : layer === 1 ? 9.5 : 6.5) * (0.8 + Math.random() * 0.45) * ic.sizeMul,
						rot: Math.random() * Math.PI * 2,
						vrot: (Math.random() > 0.5 ? 1 : -1) * (1.2 + Math.random() * 2.2),
						flip: Math.random() * Math.PI * 2,
						vflip: 1.8 + Math.random() * 2.5,
						sway: Math.random() * Math.PI * 2,
					});
				}
				break;
			}
			case 'crystal-snow': {
				const n = count(this.mode === 'lightbox' ? 62 : 26);
				for (let i = 0; i < n; i++) {
					const kind = i % 4 === 0 ? 'crystal' : (i % 3 === 0 ? 'bokeh' : 'dot');
					this.particles.push({
						x: Math.random() * this.w,
						y: Math.random() * this.h,
						kind,
						vy: (24 + Math.random() * 44) * (kind === 'bokeh' ? 0.65 : 1),
						vx: -12 + Math.random() * 24,
						r: (kind === 'bokeh' ? (10 + Math.random() * 18) : kind === 'crystal' ? (7.5 + Math.random() * 8) : (2.4 + Math.random() * 3.4)) * ic.sizeMul,
						rot: Math.random() * Math.PI * 2,
						vrot: (Math.random() - 0.5) * 1.1,
						phase: Math.random() * Math.PI * 2,
					});
				}
				break;
			}
			case 'rain-ripples': {
				const n = count(this.mode === 'lightbox' ? 75 : 34);
				for (let i = 0; i < n; i++) {
					this.particles.push({
						x: Math.random() * this.w,
						y: Math.random() * this.h,
						len: (16 + Math.random() * 26) * ic.sizeMul,
						vy: 420 + Math.random() * 320,
						alpha: 0.32 + Math.random() * 0.42,
					});
				}
				const drops = count(this.mode === 'lightbox' ? 18 : 8);
				for (let i = 0; i < drops; i++) {
					this.ripples.push({
						kind: 'drop',
						x: Math.random() * this.w,
						y: Math.random() * this.h,
						r: (2.4 + Math.random() * 4.5) * ic.sizeMul,
						vy: 4 + Math.random() * 12,
						age: 0,
						life: 1,
						maxR: 0,
					});
				}
				break;
			}
			case 'ember-flame': {
				const palette: readonly [string, string][] = [
					['#f59e0b', '#b45309'],
					['#f97316', '#c2410c'],
					['#ef4444', '#991b1b'],
					['#fbbf24', '#d97706'],
				];
				const n = count(this.mode === 'lightbox' ? 72 : 32);
				for (let i = 0; i < n; i++) {
					const [base, deep] = palette[i % palette.length];
					this.particles.push({
						x: Math.random() * this.w,
						y: Math.random() * this.h,
						vy: -(55 + Math.random() * 125),
						vx: (Math.random() - 0.5) * 42,
						r: (2.2 + Math.random() * 4.5) * ic.sizeMul,
						phase: Math.random() * Math.PI * 2,
						base,
						deep,
					});
				}
				break;
			}
			case 'shooting-stars': {
				const palette: readonly [string, string][] = [
					['#3b82f6', '#1d4ed8'],
					['#f59e0b', '#b45309'],
					['#0ea5e9', '#0369a1'],
					['#8b5cf6', '#6d28d9'],
				];
				const n = count(this.mode === 'lightbox' ? 68 : 28);
				for (let i = 0; i < n; i++) {
					const [base, glow] = palette[i % palette.length];
					this.stars.push({
						x: Math.random() * this.w,
						y: Math.random() * this.h * 0.85,
						r: (1.6 + Math.random() * 2.8) * ic.sizeMul,
						phase: Math.random() * Math.PI * 2,
						spd: 1.5 + Math.random() * 3.0,
						base,
						glow,
					});
				}
				this.cooldown = 0.28;
				break;
			}
			case 'speed-lines': {
				const n = count(this.mode === 'lightbox' ? 76 : 44);
				for (let i = 0; i < n; i++) {
					this.particles.push({
						angle: (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.05,
						innerRatio: 0.52 + Math.random() * 0.24,
						width: 1.4 + Math.random() * 3.4,
						phase: Math.random() * Math.PI * 2,
						spd: 12 + Math.random() * 14,
						accent: i % 5 === 0,
					});
				}
				break;
			}
			case 'cyber-neon': {
				const n = count(this.mode === 'lightbox' ? 36 : 16);
				for (let i = 0; i < n; i++) {
					this.particles.push({
						x: Math.random() * this.w,
						y: Math.random() * this.h,
						vy: -(25 + Math.random() * 55),
						size: (3.2 + Math.random() * 5) * ic.sizeMul,
						cyan: i % 2 === 0,
						phase: Math.random() * Math.PI * 2,
					});
				}
				break;
			}
			case 'lightning': {
				this.cooldown = 0.18;
				const n = count(this.mode === 'lightbox' ? 34 : 16);
				for (let i = 0; i < n; i++) {
					this.particles.push({
						x: Math.random() * this.w,
						y: Math.random() * this.h,
						vx: (Math.random() - 0.5) * 90,
						vy: (Math.random() - 0.5) * 90,
						r: (1.8 + Math.random() * 2.5) * ic.sizeMul,
						phase: Math.random() * Math.PI * 2,
					});
				}
				break;
			}
			case 'neko-blue': {
				const n = count(this.mode === 'lightbox' ? 46 : 20);
				for (let i = 0; i < n; i++) {
					const kind = i % 5 === 0 ? 'paw' : (i % 2 === 0 ? 'bubble' : 'spark');
					this.particles.push({
						x: Math.random() * this.w,
						y: Math.random() * this.h,
						kind,
						vy: -(20 + Math.random() * 42),
						swayAmp: 12 + Math.random() * 22,
						swayFreq: 1.1 + Math.random() * 1.4,
						phase: Math.random() * Math.PI * 2,
						r: (kind === 'paw' ? (12 + Math.random() * 12) : kind === 'bubble' ? (5 + Math.random() * 11) : (5.5 + Math.random() * 7)) * ic.sizeMul,
						rot: (Math.random() - 0.5) * 0.5,
					});
				}
				break;
			}
			case 'white-splash': {
				this.cooldown = 0.18;
				const initCount = this.mode === 'lightbox' ? 3 : 2;
				for (let i = 0; i < initCount; i++) {
					const sp = this.spawnWhiteSplash(
						this.w * (0.14 + Math.random() * 0.72),
						this.h * (0.14 + Math.random() * 0.7),
						false,
					);
					if (sp != null) sp.age = 0.25 + i * 0.55;
				}
				break;
			}
			case 'pink-spotlight': {
				const beamCount = this.effect.intensity === 'subtle' ? 2 : 3;
				const anchors = beamCount === 2 ? [0.22, 0.78] : [0.16, 0.5, 0.84];
				for (let i = 0; i < beamCount; i++) {
					this.spotBeams.push({
						anchorX: anchors[i],
						baseAngle: (i - (beamCount - 1) / 2) * 0.26,
						amp: 0.34 + (i % 2) * 0.14,
						freq: 0.62 + i * 0.23,
						phase: i * 2.15 + Math.random() * 0.8,
						spread: (0.16 + (i % 2) * 0.05) * ic.sizeMul,
					});
				}
				const circleCount = this.effect.intensity === 'vivid' ? 3 : 2;
				for (let i = 0; i < circleCount; i++) {
					this.spotCircles.push({
						fx: 0.48 + i * 0.19,
						fy: 0.37 + i * 0.22,
						px: i * 2.1 + 0.4,
						py: i * 1.6 + 1.2,
						rFrac: (this.mode === 'lightbox' ? 0.18 : 0.24) * (0.85 + i * 0.14) * ic.sizeMul,
					});
				}
				const dustN = count(this.mode === 'lightbox' ? 42 : 18);
				for (let i = 0; i < dustN; i++) {
					this.particles.push({
						x: Math.random() * this.w,
						y: Math.random() * this.h,
						vx: (Math.random() - 0.5) * 14,
						vy: -(8 + Math.random() * 20),
						r: (1.6 + Math.random() * (this.mode === 'lightbox' ? 4.2 : 2.8)) * ic.sizeMul,
						phase: Math.random() * Math.PI * 2,
						deep: i % 3 === 0,
					});
				}
				break;
			}
			case 'flash-text': {
				this.cooldown = 0.05;
				this.spawnFlashWord(false);
				break;
			}
			case 'seasonal-limited': {
				const seasonalId = this.effect.seasonalId;
				if (seasonalId == null) break;
				const evMeta = getMediaEffectSeasonalMeta(seasonalId);
				const sparkBase = this.mode === 'lightbox' ? 22 : 10;
				const sparkN = Math.max(4, Math.round(sparkBase * areaScale * ic.countMul));
				for (let i = 0; i < sparkN; i++) {
					this.seasonalSparkles.push({
						x: Math.random() * this.w,
						y: Math.random() * this.h,
						vx: (Math.random() - 0.5) * 14,
						vy: -(8 + Math.random() * 18),
						r: (4.5 + Math.random() * (this.mode === 'lightbox' ? 9.5 : 6.2)) * ic.sizeMul,
						phase: Math.random() * Math.PI * 2,
						spd: 2.2 + Math.random() * 2.8,
						color: evMeta.spark[i % evMeta.spark.length],
						bokeh: i % 3 === 0,
					});
				}
				const asset = requestSeasonalMediaAsset(seasonalId, (loaded) => {
					if (this.disposed || this.effect?.kind !== 'seasonal-limited' || this.effect.seasonalId !== seasonalId) return;
					this.seedSeasonalLimitedMotifs(loaded, INTENSITY_TUNING[this.effect.intensity]);
				});
				if (asset != null) {
					this.seedSeasonalLimitedMotifs(asset, ic);
				}
				break;
			}
		}
	}

	private seedSeasonalLimitedMotifs(asset: LoadedSeasonalMediaAsset, ic: IntensityTuning): void {
		this.seasonalMotifs = [];
		if (asset.motifs.length === 0) return;
		const areaScale = this.mode === 'lightbox'
			? Math.max(0.85, Math.min(2.0, (this.w * this.h) / (760 * 480)))
			: Math.max(0.55, Math.min(1.15, (this.w * this.h) / (400 * 260)));
		const baseN = this.mode === 'lightbox' ? 28 : 13;
		const n = Math.max(6, Math.round(baseN * areaScale * ic.countMul));

		for (let i = 0; i < n; i++) {
			const motif = pickWeightedSeasonalMotif(asset.motifs);
			const layer = i % 6 === 0 ? 2 : (i % 2 === 0 ? 1 : 0);
			const depth = layer === 2 ? (0.85 + Math.random() * 0.15) : layer === 1 ? (0.5 + Math.random() * 0.3) : (0.25 + Math.random() * 0.25);
			const sizeBase = this.mode === 'lightbox'
				? (layer === 2 ? (64 + Math.random() * 20) : layer === 1 ? (46 + Math.random() * 18) : (32 + Math.random() * 14))
				: (layer === 2 ? (46 + Math.random() * 14) : layer === 1 ? (34 + Math.random() * 14) : (24 + Math.random() * 10));
			const size = sizeBase * motif.sizeScale * ic.sizeMul;
			const alpha = Math.min(0.96, (layer === 2 ? 0.86 : layer === 1 ? 0.94 : 0.72) * ic.alphaMul);
			let vy = (24 + depth * 42) * (0.85 + Math.random() * 0.35);
			let vx = 0;
			let swayAmp = 14 + depth * 22;
			let swayFreq = 0.65 + Math.random() * 0.85;
			let angle = Math.random() * Math.PI * 2;
			let spin = (Math.random() > 0.5 ? 1 : -1) * (0.35 + Math.random() * 0.8) * motif.spinScale;

			if (motif.motion === 'flutter') {
				vy *= 0.82;
				swayAmp *= 1.5;
				swayFreq *= 1.15;
				spin *= 1.2;
			} else if (motif.motion === 'rise') {
				vy = -(20 + depth * 32) * (0.85 + Math.random() * 0.35);
				swayAmp *= 0.9;
				spin *= 0.5;
			} else if (motif.motion === 'breeze') {
				vx = 36 + depth * 48;
				vy = (5 + depth * 12) * (Math.random() > 0.5 ? 1 : -0.45);
				swayAmp = 10 + depth * 14;
				angle = (Math.random() - 0.5) * 0.25;
				spin = (Math.random() > 0.5 ? 1 : -1) * 0.14 * motif.spinScale;
			} else if (motif.motion === 'shoot') {
				vx = 130 + depth * 90;
				vy = 58 + depth * 42;
				swayAmp = 0;
				angle = 0;
				spin = 0;
			}

			this.seasonalMotifs.push({
				motif,
				layer,
				depth,
				x: Math.random() * (this.w + 60) - 30,
				y: Math.random() * (this.h + 60) - 30,
				size,
				alpha,
				vx,
				vy,
				swayAmp,
				swayFreq,
				swayPhase: Math.random() * Math.PI * 2,
				angle,
				spin,
				twinklePhase: Math.random() * Math.PI * 2,
				twinkleSpeed: 2.2 + Math.random() * 2.2,
			});
		}
		this.seasonalMotifs.sort((a, b) => a.depth - b.depth);
	}

	private spawnSeasonalLimitedBurst(seasonalId: MediaEffectSeasonalId, ic: IntensityTuning): void {
		const evMeta = getMediaEffectSeasonalMeta(seasonalId);
		const asset = seasonalMediaAssetCache.get(seasonalId) ?? null;
		const n = Math.round(24 * ic.countMul);
		this.seasonalBurst = [];
		const motifs = asset != null && asset.motifs.length > 0 ? asset.motifs : null;
		for (let i = 0; i < n; i++) {
			const isSpark = motifs == null || i % 3 === 0;
			const motif = motifs != null ? pickWeightedSeasonalMotif(motifs) : null;
			const a = Math.random() * Math.PI * 2;
			const spd = (130 + Math.random() * 260) * ic.speedMul;
			this.seasonalBurst.push({
				isSpark,
				sparkColor: evMeta.spark[i % evMeta.spark.length],
				motif,
				x: this.w * 0.5 + (Math.random() - 0.5) * this.w * 0.24,
				y: this.h * 0.5 + (Math.random() - 0.5) * this.h * 0.2,
				vx: Math.cos(a) * spd,
				vy: Math.sin(a) * spd - 36,
				size: isSpark || motif == null
					? (8 + Math.random() * 10) * ic.sizeMul
					: (42 + Math.random() * 30) * motif.sizeScale * ic.sizeMul,
				rot: Math.random() * Math.PI * 2,
				vrot: (Math.random() - 0.5) * 4.0,
				age: 0,
				life: 1.3 + Math.random() * 0.75,
			});
		}
	}

	private spawnWhiteSplash(tx?: number, ty?: number, big = false): WhiteSplashItem | null {
		if (this.effect == null) return null;
		const ic = INTENSITY_TUNING[this.effect.intensity];
		const minDim = Math.min(this.w, this.h);
		const baseR = minDim * (this.mode === 'lightbox' ? 0.072 : 0.092) * (big ? 1.18 : 0.78 + Math.random() * 0.5) * ic.sizeMul;
		const r = Math.max(15, Math.min(baseR, minDim * 0.175));
		const margin = r * 1.5;
		const x = tx ?? (margin + Math.random() * Math.max(1, this.w - margin * 2));
		const y = ty ?? (margin + Math.random() * Math.max(1, this.h - margin * 2));
		const variant = Math.floor(Math.random() * 5);

		const contour = buildOrganicSplashContour(r, variant);
		const squashY = variant === 1 ? 0.78 : 0.88 + Math.random() * 0.22;

		const subSplashes: SplashSubBlob[] = [];
		if (variant === 4) {
			const a = Math.random() * Math.PI * 2;
			const d = r * (1.25 + Math.random() * 0.45);
			subSplashes.push({
				x: Math.cos(a) * d,
				y: Math.sin(a) * d,
				rot: Math.random() * Math.PI * 2,
				contour: buildOrganicSplashContour(r * (0.48 + Math.random() * 0.16), 2),
			});
		}

		const drops: SplashDroplet[] = [];
		const dropCount = variant === 3 ? 10 : 6 + Math.floor(Math.random() * 5);
		for (let i = 0; i < dropCount; i++) {
			const angle = variant === 1
				? ((Math.random() - 0.5) * 1.4 + (i % 4 === 0 ? Math.PI : 0))
				: Math.random() * Math.PI * 2;
			drops.push({
				angle,
				dist: r * (1.18 + Math.random() * 0.85),
				r: Math.max(2.1, r * (0.075 + Math.random() * 0.13)),
				stretch: 1.0 + Math.random() * 0.42,
				teardrop: i % 2 === 0,
			});
		}

		const splash: WhiteSplashItem = {
			x,
			y,
			r,
			rot: Math.random() * Math.PI * 2,
			squashY,
			contour,
			subSplashes,
			drops,
			slideY: 0,
			slideSpd: (5 + Math.random() * 7) * ic.speedMul,
			age: 0,
			life: 2.3 + Math.random() * 1.3,
		};
		this.splashes.push(splash);
		return splash;
	}

	private getFlashFont(style: MediaEffectTextStyle, size: number): string {
		if (style === 'horror') {
			return `700 ${size}px "Hiragino Mincho ProN", "Yu Mincho", "MS PMincho", Georgia, serif`;
		}
		if (style === 'comic') {
			return `italic 900 ${size}px "Hiragino Kaku Gothic StdN", "Yu Gothic", "Impact", sans-serif`;
		}
		if (style === 'neon') {
			return `800 ${size}px "Segoe UI", "Hiragino Kaku Gothic ProN", sans-serif`;
		}
		return `900 ${size}px "Hiragino Maru Gothic ProN", "Yu Gothic UI", "Segoe UI", sans-serif`;
	}

	private spawnFlashWord(centered = false): void {
		if (this.effect == null) return;
		const ic = INTENSITY_TUNING[this.effect.intensity];
		const style: MediaEffectTextStyle = this.effect.textStyle ?? 'pop';
		const speedCfg = FLASH_TEXT_SPEED_TUNING[this.effect.textSpeed ?? 'normal'];
		const sizeMul = FLASH_TEXT_SIZE_MUL[this.effect.textSize ?? 'normal'];
		const words = parseFlashTextWords(this.effect.text, style);
		const word = words[Math.floor(Math.random() * words.length)];
		const minDim = Math.min(this.w, this.h);
		const baseSize = minDim * (this.mode === 'lightbox' ? 0.095 : 0.125) * (0.82 + Math.random() * 0.36) * ic.sizeMul * sizeMul;
		const lengthShrink = word.length > 6 ? Math.max(0.54, 6 / word.length) : 1;
		const fontSize = Math.max(11, Math.min(this.mode === 'lightbox' ? 84 : 48, baseSize * lengthShrink));

		this.ctx.save();
		this.ctx.font = this.getFlashFont(style, fontSize);
		const measuredW = Math.min(this.w * 0.84, this.ctx.measureText(word).width + fontSize * 0.5);
		this.ctx.restore();

		const padX = Math.max(18, measuredW * 0.55);
		const padY = Math.max(18, fontSize * 0.85);
		const x = centered
			? this.w * (0.32 + Math.random() * 0.36)
			: (padX >= this.w - padX ? this.w * 0.5 : padX + Math.random() * (this.w - padX * 2));
		const y = centered
			? this.h * (0.3 + Math.random() * 0.4)
			: (padY >= this.h - padY ? this.h * 0.5 : padY + Math.random() * (this.h - padY * 2));

		const popPalettes: readonly (readonly [string, string])[] = [
			['#ff4d94', '#ff99cc'],
			['#0ea5e9', '#67e8f9'],
			['#f59e0b', '#fde047'],
			['#a855f7', '#f0abfc'],
		];
		const comicPalettes: readonly (readonly [string, string])[] = [
			['#ffffff', '#ef4444'],
			['#fef08a', '#f97316'],
			['#ffffff', '#111827'],
		];
		const neonPalettes: readonly (readonly [string, string])[] = [
			['#22d3ee', '#0284c7'],
			['#f472b6', '#db2777'],
			['#c084fc', '#7e22ce'],
		];
		const pal: readonly [string, string] = style === 'pop'
			? popPalettes[Math.floor(Math.random() * popPalettes.length)]
			: style === 'comic'
				? comicPalettes[Math.floor(Math.random() * comicPalettes.length)]
				: style === 'neon'
					? neonPalettes[Math.floor(Math.random() * neonPalettes.length)]
					: ['#dc2626', '#18181b'];

		const angle = style === 'comic'
			? (Math.random() - 0.5) * 0.42
			: style === 'horror'
				? (Math.random() - 0.5) * 0.12
				: (Math.random() - 0.5) * 0.28;

		const sparks: FlashWordSpark[] = [];
		if (style === 'pop') {
			for (let i = 0; i < 4; i++) {
				sparks.push({
					ox: (Math.random() - 0.5) * measuredW * 1.15,
					oy: (Math.random() - 0.5) * fontSize * 1.5,
					r: 4 + Math.random() * 4.5,
				});
			}
		}

		this.flashWords.push({
			word,
			style,
			x,
			y,
			fontSize,
			angle,
			c1: pal[0],
			c2: pal[1],
			sparks,
			seed: Math.random() * 100,
			age: 0,
			life: speedCfg.lifeMin + Math.random() * speedCfg.lifeSpan,
		});
	}

	private spawnFirework(tx?: number, ty?: number, big = false): void {
		if (this.effect == null) return;
		const ic = INTENSITY_TUNING[this.effect.intensity];
		const palettes: readonly (readonly [string, string][])[] = [
			[['#f59e0b', '#ef4444'], ['#fbbf24', '#dc2626'], ['#fb7185', '#be123c']],
			[['#0ea5e9', '#1d4ed8'], ['#38bdf8', '#0369a1'], ['#818cf8', '#4338ca']],
			[['#ec4899', '#9d174d'], ['#f472b6', '#be185d'], ['#c084fc', '#7e22ce']],
			[['#10b981', '#047857'], ['#facc15', '#b45309'], ['#38bdf8', '#0284c7']],
		];
		const pal = palettes[Math.floor(Math.random() * palettes.length)];
		const sparkCount = Math.round((big ? 34 : (this.mode === 'lightbox' ? 28 : 16)) * ic.countMul);
		const maxR = Math.min(this.w, this.h) * (big ? 0.24 : (this.mode === 'lightbox' ? 0.19 : 0.24)) * (0.8 + Math.random() * 0.45) * ic.sizeMul;
		const sparks: FireworkSpark[] = [];
		for (let i = 0; i < sparkCount; i++) {
			const a = (i / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
			const [bright, deep] = pal[i % pal.length];
			sparks.push({
				a,
				dist: 0.72 + Math.random() * 0.35,
				inner: i % 3 === 0 ? 0.52 : 1.0,
				bright,
				deep,
				r: (big ? 2.8 : 2.1) * ic.sizeMul,
			});
		}
		this.fireworks.push({
			x: tx ?? this.w * (0.15 + Math.random() * 0.7),
			y: ty ?? this.h * (0.16 + Math.random() * 0.42),
			age: 0,
			duration: 1.4 + Math.random() * 0.55,
			maxR,
			sparks,
		});
	}

	private spawnShootingStar(extraBright = false): void {
		if (this.effect == null) return;
		const ic = INTENSITY_TUNING[this.effect.intensity];
		const startX = this.w * (0.18 + Math.random() * 0.82);
		const startY = this.h * (0.04 + Math.random() * 0.34);
		const angle = Math.PI * (0.68 + Math.random() * 0.14);
		const spd = (this.mode === 'lightbox' ? 540 : 280) * ic.speedMul;
		const isGold = Math.random() <= 0.4;
		this.shoots.push({
			x: startX,
			y: startY,
			vx: Math.cos(angle) * spd,
			vy: Math.sin(angle) * spd,
			len: (this.mode === 'lightbox' ? 125 : 64) * (extraBright ? 1.3 : 1) * ic.sizeMul,
			age: 0,
			life: 0.65 + Math.random() * 0.45,
			base: isGold ? '#f59e0b' : '#0284c7',
			bright: isGold ? '#fef08a' : '#bae6fd',
		});
	}

	private spawnBolt(strong = false): void {
		const edge = Math.floor(Math.random() * 4);
		let x1: number;
		let y1: number;
		let x2: number;
		let y2: number;
		if (edge === 0) {
			x1 = this.w * Math.random(); y1 = 0;
			x2 = x1 + (Math.random() - 0.5) * this.w * 0.55; y2 = this.h * (0.35 + Math.random() * 0.45);
		} else if (edge === 1) {
			x1 = 0; y1 = this.h * Math.random();
			x2 = this.w * (0.35 + Math.random() * 0.45); y2 = y1 + (Math.random() - 0.5) * this.h * 0.55;
		} else if (edge === 2) {
			x1 = this.w; y1 = this.h * Math.random();
			x2 = this.w * (0.2 + Math.random() * 0.45); y2 = y1 + (Math.random() - 0.5) * this.h * 0.55;
		} else {
			x1 = this.w * Math.random(); y1 = this.h;
			x2 = x1 + (Math.random() - 0.5) * this.w * 0.55; y2 = this.h * (0.2 + Math.random() * 0.45);
		}
		const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }];
		const segs = 7;
		for (let i = 1; i < segs; i++) {
			const t = i / segs;
			pts.push({
				x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * Math.min(this.w, this.h) * 0.12,
				y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * Math.min(this.w, this.h) * 0.12,
			});
		}
		pts.push({ x: x2, y: y2 });
		this.bolts.push({
			pts,
			age: 0,
			life: strong ? 0.42 : 0.28,
			width: strong ? 3.2 : 2.1,
		});
	}

	public updateAndDraw(dt: number): void {
		if (!this.isRunning() || this.effect == null) return;
		if (this.w <= 1 || this.h <= 1) {
			this.resize();
			if (this.w <= 1 || this.h <= 1) return;
		}
		const ic = INTENSITY_TUNING[this.effect.intensity];
		const { ctx, w, h } = this;
		this.t += dt * ic.speedMul;
		this.burstAge += dt;

		ctx.clearRect(0, 0, w, h);
		ctx.save();

		switch (this.effect.kind) {
			case 'sparkle': this.drawSparkle(ctx, w, h, dt, ic); break;
			case 'magic-aura': this.drawMagicAura(ctx, w, h, dt, ic); break;
			case 'hologram': this.drawHologram(ctx, w, h, dt, ic); break;
			case 'fireworks': this.drawFireworks(ctx, w, h, dt, ic); break;
			case 'confetti': this.drawConfetti(ctx, w, h, dt, ic); break;
			case 'heart-shower': this.drawHeartShower(ctx, w, h, dt, ic); break;
			case 'sakura-storm': this.drawSakuraStorm(ctx, w, h, dt, ic); break;
			case 'crystal-snow': this.drawCrystalSnow(ctx, w, h, dt, ic); break;
			case 'rain-ripples': this.drawRainRipples(ctx, w, h, dt, ic); break;
			case 'ember-flame': this.drawEmberFlame(ctx, w, h, dt, ic); break;
			case 'shooting-stars': this.drawShootingStars(ctx, w, h, dt, ic); break;
			case 'speed-lines': this.drawSpeedLines(ctx, w, h, dt, ic); break;
			case 'cyber-neon': this.drawCyberNeon(ctx, w, h, dt, ic); break;
			case 'lightning': this.drawLightning(ctx, w, h, dt, ic); break;
			case 'white-splash': this.drawWhiteSplashEffect(ctx, w, h, dt, ic); break;
			case 'pink-spotlight': this.drawPinkSpotlight(ctx, w, h, dt, ic); break;
			case 'flash-text': this.drawFlashText(ctx, w, h, dt, ic); break;
			case 'neko-blue': this.drawNekoBlue(ctx, w, h, dt, ic); break;
			case 'seasonal-limited': this.drawSeasonalLimited(ctx, w, h, dt, ic); break;
		}

		this.drawBurstOverlay(ctx, dt, ic, this.effect.kind);
		ctx.restore();
	}

	private drawBurstOverlay(
		ctx: CanvasRenderingContext2D,
		dt: number,
		ic: IntensityTuning,
		kind: MediaEffectKind,
	): void {
		if (this.burstParticles.length === 0) return;
		ctx.save();
		for (let i = this.burstParticles.length - 1; i >= 0; i--) {
			const p = this.burstParticles[i];
			p.age += dt;
			if (p.age >= p.life) {
				this.burstParticles.splice(i, 1);
				continue;
			}
			const prog = p.age / p.life;
			const alpha = Math.max(0, (1 - prog * prog) * Math.min(1, ic.alphaMul));
			p.x += p.vx * dt;
			p.y += p.vy * dt;
			p.vx *= Math.pow(0.28, dt);
			p.vy += (kind === 'confetti' ? 320 : 120) * dt;
			p.rot += p.vrot * dt;

			ctx.save();
			ctx.globalAlpha = alpha;
			ctx.translate(p.x, p.y);
			ctx.rotate(p.rot);
			if (kind === 'confetti') {
				p.flip += p.vflip * dt;
				ctx.scale(1, Math.cos(p.flip));
				ctx.fillStyle = p.color;
				ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
				ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
				ctx.lineWidth = 0.8;
				ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h);
			} else if (kind === 'sakura-storm') {
				drawSakuraPetal(ctx, p.size, '#ffe4ef', '#f472b6', 'rgba(219, 39, 119, 0.35)');
			} else if (kind === 'heart-shower') {
				drawHeartDual(ctx, p.size, '#fb7185', '#e11d48', 'rgba(244, 63, 94, 0.55)');
			} else if (kind === 'neko-blue') {
				drawBluePaw(ctx, p.size);
			} else {
				drawSparkleDual(ctx, 0, 0, p.size, '#fbbf24', '#0284c7');
			}
			ctx.restore();
		}
		ctx.restore();
	}

	private drawSparkle(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, ic: IntensityTuning): void {
		for (const p of this.particles) {
			p.x += p.vx * dt * ic.speedMul;
			p.y += p.vy * dt * ic.speedMul;
			if (p.y < -20) { p.y = h + 20; p.x = Math.random() * w; }
			if (p.x < -20) p.x = w + 20;
			if (p.x > w + 20) p.x = -20;

			const wave = 0.28 + 0.72 * Math.pow(0.5 + 0.5 * Math.sin(this.t * p.twinkleSpd + p.phase), 2);
			const alpha = Math.min(0.95, wave * (p.bokeh ? 0.45 : 0.92) * ic.alphaMul);
			ctx.save();
			ctx.globalAlpha = alpha;
			if (p.bokeh) {
				const rg = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.r * 1.6);
				rg.addColorStop(0, p.base);
				rg.addColorStop(0.55, `${p.glow}55`);
				rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
				ctx.fillStyle = rg;
				ctx.beginPath();
				ctx.arc(p.x, p.y, p.r * 1.6, 0, Math.PI * 2);
				ctx.fill();
			} else {
				drawSparkleDual(ctx, p.x, p.y, p.r * (0.75 + 0.45 * wave), p.base, p.glow);
			}
			ctx.restore();
		}
	}

	private drawMagicAura(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, ic: IntensityTuning): void {
		const aura = ctx.createRadialGradient(w * 0.5, h * 1.05, 10, w * 0.5, h * 0.85, Math.max(w, h) * 0.72);
		aura.addColorStop(0, `rgba(124, 58, 237, ${0.24 * ic.alphaMul})`);
		aura.addColorStop(0.5, `rgba(14, 165, 233, ${0.12 * ic.alphaMul})`);
		aura.addColorStop(1, 'rgba(14, 165, 233, 0)');
		ctx.fillStyle = aura;
		ctx.fillRect(0, 0, w, h);

		if (this.mode === 'lightbox') {
			ctx.save();
			ctx.translate(w / 2, h / 2);
			ctx.rotate(this.t * 0.25);
			ctx.strokeStyle = `rgba(99, 102, 241, ${0.34 * ic.alphaMul})`;
			ctx.lineWidth = 2.2;
			ctx.setLineDash([18, 12, 4, 12]);
			const rr = Math.min(w, h) * 0.42;
			ctx.beginPath();
			ctx.arc(0, 0, rr, 0, Math.PI * 2);
			ctx.stroke();
			ctx.restore();
		}

		for (const p of this.particles) {
			p.y += p.vy * dt * ic.speedMul;
			if (p.y < -15) { p.y = h + 15; p.x = Math.random() * w; }
			const sx = p.x + Math.sin(this.t * p.swayFreq + p.phase) * p.swayAmp;
			const fadeY = Math.sin(Math.max(0, Math.min(1, p.y / h)) * Math.PI);
			ctx.save();
			ctx.globalAlpha = Math.min(0.95, (0.35 + fadeY * 0.6) * ic.alphaMul);

			const rg = ctx.createRadialGradient(sx, p.y, 0.5, sx, p.y, p.r * 2.5);
			rg.addColorStop(0, p.base);
			rg.addColorStop(0.45, `${p.deep}aa`);
			rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
			ctx.fillStyle = rg;
			ctx.beginPath();
			ctx.arc(sx, p.y, p.r * 2.5, 0, Math.PI * 2);
			ctx.fill();

			ctx.globalCompositeOperation = 'lighter';
			ctx.fillStyle = '#ffffff';
			ctx.beginPath();
			ctx.arc(sx, p.y, p.r * 0.65, 0, Math.PI * 2);
			ctx.fill();
			ctx.restore();
		}
	}

	private drawHologram(ctx: CanvasRenderingContext2D, w: number, h: number, _dt: number, ic: IntensityTuning): void {
		const cycle = (this.t * 0.42) % 2.4;
		const sweepX = (cycle - 0.5) * (w + h);

		ctx.save();
		const baseA = Math.min(0.46, 0.24 * ic.alphaMul);
		const grad = ctx.createLinearGradient(sweepX - 180, 0, sweepX + 180, h * 0.85);
		grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
		grad.addColorStop(0.2, `rgba(244, 63, 94, ${baseA})`);
		grad.addColorStop(0.38, `rgba(245, 158, 11, ${baseA * 1.05})`);
		grad.addColorStop(0.55, `rgba(16, 185, 129, ${baseA})`);
		grad.addColorStop(0.72, `rgba(14, 165, 233, ${baseA * 1.15})`);
		grad.addColorStop(0.88, `rgba(168, 85, 247, ${baseA})`);
		grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, w, h);

		ctx.globalCompositeOperation = 'screen';
		const shine = ctx.createLinearGradient(sweepX - 90, 0, sweepX + 90, h * 0.7);
		shine.addColorStop(0, 'rgba(255, 255, 255, 0)');
		shine.addColorStop(0.5, `rgba(255, 255, 255, ${Math.min(0.55, 0.34 * ic.alphaMul)})`);
		shine.addColorStop(1, 'rgba(255, 255, 255, 0)');
		ctx.fillStyle = shine;
		ctx.fillRect(0, 0, w, h);

		ctx.globalCompositeOperation = 'source-over';
		const bGrad = ctx.createLinearGradient(0, 0, w, h);
		const shift = (this.t * 55) % 360;
		bGrad.addColorStop(0, `hsla(${shift}, 90%, 56%, ${0.68 * ic.alphaMul})`);
		bGrad.addColorStop(0.5, `hsla(${(shift + 120) % 360}, 90%, 54%, ${0.58 * ic.alphaMul})`);
		bGrad.addColorStop(1, `hsla(${(shift + 240) % 360}, 90%, 56%, ${0.68 * ic.alphaMul})`);
		ctx.strokeStyle = bGrad;
		ctx.lineWidth = this.mode === 'lightbox' ? 5 : 3;
		ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
		ctx.restore();

		for (const p of this.particles) {
			const pulse = Math.pow(0.5 + 0.5 * Math.sin(this.t * p.spd + p.phase), 4);
			if (pulse < 0.22) continue;
			const hue = (p.hue + this.t * 60) % 360;
			ctx.save();
			ctx.globalAlpha = Math.min(0.95, pulse * 0.92 * ic.alphaMul);
			drawSparkleDual(ctx, p.x, p.y, p.r * (0.65 + pulse * 0.8), `hsl(${hue}, 92%, 58%)`, `hsl(${hue}, 88%, 42%)`);
			ctx.restore();
		}
	}

	private drawFireworks(ctx: CanvasRenderingContext2D, _w: number, _h: number, dt: number, ic: IntensityTuning): void {
		this.cooldown -= dt * ic.speedMul;
		const maxConcurrent = this.mode === 'lightbox' ? Math.round(5 * ic.countMul) : Math.round(2.5 * ic.countMul);
		if (this.cooldown <= 0 && this.fireworks.length < Math.max(2, maxConcurrent)) {
			this.spawnFirework();
			this.cooldown = (this.mode === 'lightbox' ? 0.65 : 1.05) + Math.random() * 0.7;
		}

		for (let i = this.fireworks.length - 1; i >= 0; i--) {
			const fw = this.fireworks[i];
			fw.age += dt * ic.speedMul;
			const prog = fw.age / fw.duration;
			if (prog >= 1) {
				this.fireworks.splice(i, 1);
				continue;
			}
			const ease = 1 - Math.pow(1 - prog, 3.2);
			const fade = prog < 0.16 ? prog / 0.16 : 1 - (prog - 0.16) / 0.84;
			const alpha = Math.max(0, Math.min(0.96, fade * 0.96 * ic.alphaMul));
			const grav = prog * prog * (this.mode === 'lightbox' ? 46 : 24);

			if (prog < 0.22) {
				ctx.save();
				ctx.globalCompositeOperation = 'lighter';
				const flashA = (1 - prog / 0.22) * 0.55 * ic.alphaMul;
				const rg = ctx.createRadialGradient(fw.x, fw.y, 1, fw.x, fw.y, fw.maxR * 0.55);
				rg.addColorStop(0, `rgba(255, 255, 255, ${flashA})`);
				rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
				ctx.fillStyle = rg;
				ctx.beginPath();
				ctx.arc(fw.x, fw.y, fw.maxR * 0.55, 0, Math.PI * 2);
				ctx.fill();
				ctx.restore();
			}

			for (const sp of fw.sparks) {
				const dist = fw.maxR * sp.dist * sp.inner * ease;
				const sx = fw.x + Math.cos(sp.a) * dist;
				const sy = fw.y + Math.sin(sp.a) * dist + grav;
				const tailDist = Math.max(0, dist - (this.mode === 'lightbox' ? 22 : 12) * (1 - prog * 0.7));
				const tx = fw.x + Math.cos(sp.a) * tailDist;
				const ty = fw.y + Math.sin(sp.a) * tailDist + grav * 0.82;

				ctx.globalCompositeOperation = 'source-over';
				ctx.globalAlpha = alpha * 0.75;
				ctx.strokeStyle = sp.deep;
				ctx.lineWidth = sp.r * 1.15;
				ctx.lineCap = 'round';
				ctx.beginPath();
				ctx.moveTo(tx, ty);
				ctx.lineTo(sx, sy);
				ctx.stroke();

				ctx.globalAlpha = alpha;
				ctx.fillStyle = sp.bright;
				ctx.beginPath();
				ctx.arc(sx, sy, sp.r * 1.15, 0, Math.PI * 2);
				ctx.fill();

				ctx.globalCompositeOperation = 'lighter';
				ctx.globalAlpha = alpha * 0.85;
				ctx.fillStyle = '#ffffff';
				ctx.beginPath();
				ctx.arc(sx, sy, sp.r * 0.6, 0, Math.PI * 2);
				ctx.fill();
			}
		}
	}

	private drawConfetti(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, ic: IntensityTuning): void {
		for (const p of this.particles) {
			p.x += (p.vx + Math.sin(this.t * 2 + p.sway) * 28) * dt * ic.speedMul;
			p.y += p.vy * dt * ic.speedMul;
			p.rot += p.vrot * dt;
			p.flip += p.vflip * dt;
			if (p.y > h + 20) { p.y = -18; p.x = Math.random() * w; }
			if (p.x < -20) p.x = w + 20;
			if (p.x > w + 20) p.x = -20;

			ctx.save();
			ctx.globalAlpha = Math.min(0.95, 0.9 * ic.alphaMul);
			ctx.translate(p.x, p.y);
			ctx.rotate(p.rot);
			ctx.scale(1, Math.cos(p.flip));
			ctx.fillStyle = p.color;
			ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
			ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
			ctx.lineWidth = 0.7;
			ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h);
			ctx.restore();
		}
	}

	private drawHeartShower(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, ic: IntensityTuning): void {
		for (const p of this.particles) {
			p.y += p.vy * dt * ic.speedMul;
			if (p.y < -30) { p.y = h + 30; p.x = Math.random() * w; }
			const sx = p.x + Math.sin(this.t * p.swayFreq + p.phase) * p.swayAmp;
			const fade = Math.sin(Math.max(0, Math.min(1, p.y / h)) * Math.PI);
			ctx.save();
			ctx.globalAlpha = Math.min(0.95, (0.38 + fade * 0.58) * ic.alphaMul);
			ctx.translate(sx, p.y);
			ctx.rotate(p.rot + Math.sin(this.t * 1.5 + p.phase) * 0.14);
			if (p.star) {
				drawSparkleDual(ctx, 0, 0, p.r * 0.85, '#fbbf24', '#ec4899');
			} else {
				drawHeartDual(ctx, p.r, p.fill, p.stroke, 'rgba(244, 63, 94, 0.5)');
			}
			ctx.restore();
		}
	}

	private drawSakuraStorm(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, ic: IntensityTuning): void {
		ctx.save();
		const glow = ctx.createRadialGradient(w * 0.85, h * 0.12, 10, w * 0.85, h * 0.12, Math.max(w, h) * 0.6);
		glow.addColorStop(0, `rgba(244, 114, 182, ${0.18 * ic.alphaMul})`);
		glow.addColorStop(1, 'rgba(244, 114, 182, 0)');
		ctx.fillStyle = glow;
		ctx.fillRect(0, 0, w, h);
		ctx.restore();

		for (const p of this.particles) {
			const gust = Math.sin(this.t * 0.85) * 28;
			p.x += (p.vx + gust) * dt * ic.speedMul;
			p.y += (p.vy + Math.sin(this.t * 2 + p.sway) * 16) * dt * ic.speedMul;
			p.rot += p.vrot * dt;
			p.flip += p.vflip * dt;

			if (p.x > w + 40 || p.y > h + 40) {
				if (Math.random() < 0.55) {
					p.x = -30;
					p.y = Math.random() * h * 0.85;
				} else {
					p.x = Math.random() * w * 0.85;
					p.y = -30;
				}
			}

			ctx.save();
			ctx.translate(p.x, p.y);
			ctx.rotate(p.rot);
			ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(p.flip)));
			ctx.globalAlpha = Math.min(0.95, (p.layer === 2 ? 0.62 : p.layer === 1 ? 0.9 : 0.78) * ic.alphaMul);
			ctx.shadowColor = 'rgba(219, 39, 119, 0.35)';
			ctx.shadowBlur = p.layer === 2 ? 10 : 4;
			drawSakuraPetal(ctx, p.size, '#ffe0ee', p.layer === 0 ? '#ec4899' : '#f472b6', 'rgba(190, 24, 93, 0.32)');
			ctx.restore();
		}
	}

	private drawCrystalSnow(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, ic: IntensityTuning): void {
		ctx.save();
		const cold = ctx.createRadialGradient(w * 0.5, 0, 10, w * 0.5, 0, Math.max(w, h) * 0.75);
		cold.addColorStop(0, `rgba(125, 211, 252, ${0.18 * ic.alphaMul})`);
		cold.addColorStop(1, 'rgba(125, 211, 252, 0)');
		ctx.fillStyle = cold;
		ctx.fillRect(0, 0, w, h);
		ctx.restore();

		for (const p of this.particles) {
			p.x += (p.vx + Math.sin(this.t * 1.1 + p.phase) * 18) * dt * ic.speedMul;
			p.y += p.vy * dt * ic.speedMul;
			p.rot += p.vrot * dt;
			if (p.y > h + 30) { p.y = -30; p.x = Math.random() * w; }
			if (p.x < -30) p.x = w + 30;
			if (p.x > w + 30) p.x = -30;

			ctx.save();
			if (p.kind === 'bokeh') {
				ctx.globalAlpha = Math.min(0.6, 0.34 * ic.alphaMul);
				const rg = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.r);
				rg.addColorStop(0, '#ffffff');
				rg.addColorStop(0.45, 'rgba(125, 211, 252, 0.55)');
				rg.addColorStop(1, 'rgba(56, 189, 248, 0)');
				ctx.fillStyle = rg;
				ctx.beginPath();
				ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
				ctx.fill();
			} else if (p.kind === 'crystal') {
				ctx.globalAlpha = Math.min(0.95, 0.9 * ic.alphaMul);
				ctx.translate(p.x, p.y);
				ctx.rotate(p.rot);
				drawSnowCrystalDual(ctx, p.r);
			} else {
				ctx.globalAlpha = Math.min(0.94, 0.85 * ic.alphaMul);
				ctx.shadowColor = 'rgba(56, 152, 236, 0.6)';
				ctx.shadowBlur = 4;
				ctx.fillStyle = '#ffffff';
				ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
				ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
				ctx.fill();
				ctx.stroke();
			}
			ctx.restore();
		}
	}

	private drawRainRipples(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, ic: IntensityTuning): void {
		ctx.fillStyle = `rgba(15, 35, 68, ${0.12 * ic.alphaMul})`;
		ctx.fillRect(0, 0, w, h);

		ctx.lineCap = 'round';
		for (const p of this.particles) {
			p.x -= p.vy * 0.22 * dt * ic.speedMul;
			p.y += p.vy * dt * ic.speedMul;
			if (p.y > h + 20 || p.x < -20) {
				if (p.y > h && Math.random() < 0.24 && this.ripples.length < 40) {
					this.ripples.push({
						kind: 'ripple',
						x: p.x,
						y: h - 4 - Math.random() * 14,
						r: 0,
						vy: 0,
						age: 0,
						life: 0.55,
						maxR: (14 + Math.random() * 16) * ic.sizeMul,
					});
				}
				p.y = -20 - Math.random() * 40;
				p.x = Math.random() * (w + 120);
			}
			ctx.globalAlpha = Math.min(0.9, p.alpha * ic.alphaMul);
			ctx.strokeStyle = 'rgba(56, 128, 198, 0.72)';
			ctx.lineWidth = this.mode === 'lightbox' ? 2.2 : 1.6;
			ctx.beginPath();
			ctx.moveTo(p.x, p.y);
			ctx.lineTo(p.x + p.len * 0.22, p.y - p.len);
			ctx.stroke();

			ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
			ctx.lineWidth = this.mode === 'lightbox' ? 1.0 : 0.75;
			ctx.stroke();
		}

		for (let i = this.ripples.length - 1; i >= 0; i--) {
			const r = this.ripples[i];
			if (r.kind === 'drop') {
				r.y += r.vy * dt * ic.speedMul;
				if (r.y > h + 10) { r.y = -8; r.x = Math.random() * w; }
				ctx.save();
				ctx.globalAlpha = Math.min(0.82, 0.62 * ic.alphaMul);
				const dg = ctx.createRadialGradient(r.x - r.r * 0.3, r.y - r.r * 0.3, 0.5, r.x, r.y, r.r);
				dg.addColorStop(0, '#ffffff');
				dg.addColorStop(0.55, 'rgba(125, 211, 252, 0.4)');
				dg.addColorStop(1, 'rgba(2, 132, 199, 0.75)');
				ctx.fillStyle = dg;
				ctx.strokeStyle = 'rgba(12, 74, 110, 0.35)';
				ctx.lineWidth = 0.8;
				ctx.beginPath();
				ctx.ellipse(r.x, r.y, r.r * 0.85, r.r * 1.15, 0, 0, Math.PI * 2);
				ctx.fill();
				ctx.stroke();
				ctx.restore();
			} else {
				r.age += dt;
				if (r.age >= r.life) {
					this.ripples.splice(i, 1);
					continue;
				}
				const pr = r.age / r.life;
				ctx.globalAlpha = (1 - pr) * 0.65 * ic.alphaMul;
				ctx.strokeStyle = '#38bdf8';
				ctx.lineWidth = 1.4;
				ctx.beginPath();
				ctx.ellipse(r.x, r.y, r.maxR * pr, r.maxR * pr * 0.28, 0, 0, Math.PI * 2);
				ctx.stroke();
			}
		}
	}

	private drawEmberFlame(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, ic: IntensityTuning): void {
		const flicker = 0.85 + 0.15 * Math.sin(this.t * 8.5);
		const g = ctx.createLinearGradient(0, h, 0, h * 0.45);
		g.addColorStop(0, `rgba(239, 68, 68, ${0.34 * flicker * ic.alphaMul})`);
		g.addColorStop(0.45, `rgba(249, 115, 22, ${0.16 * flicker * ic.alphaMul})`);
		g.addColorStop(1, 'rgba(249, 115, 22, 0)');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, w, h);

		for (const p of this.particles) {
			p.x += (p.vx + Math.sin(this.t * 4.5 + p.phase) * 34) * dt * ic.speedMul;
			p.y += p.vy * dt * ic.speedMul;
			if (p.y < -15) { p.y = h + 10; p.x = Math.random() * w; }
			const ratio = Math.max(0, Math.min(1, p.y / h));
			ctx.save();
			ctx.globalAlpha = Math.min(0.95, (0.25 + ratio * 0.75) * ic.alphaMul);

			const rg = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, p.r * 2.4);
			rg.addColorStop(0, p.base);
			rg.addColorStop(0.5, `${p.deep}bb`);
			rg.addColorStop(1, 'rgba(220, 38, 38, 0)');
			ctx.fillStyle = rg;
			ctx.beginPath();
			ctx.arc(p.x, p.y, p.r * 2.4, 0, Math.PI * 2);
			ctx.fill();

			ctx.globalCompositeOperation = 'lighter';
			ctx.fillStyle = '#fffbeb';
			ctx.beginPath();
			ctx.arc(p.x, p.y, p.r * 0.7, 0, Math.PI * 2);
			ctx.fill();
			ctx.restore();
		}
	}

	private drawShootingStars(ctx: CanvasRenderingContext2D, _w: number, _h: number, dt: number, ic: IntensityTuning): void {
		for (const s of this.stars) {
			const tw = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(this.t * s.spd + s.phase));
			ctx.save();
			ctx.globalAlpha = Math.min(0.95, tw * 0.86 * ic.alphaMul);
			if (s.r > 2.5) {
				drawSparkleDual(ctx, s.x, s.y, s.r * 1.9, s.base, s.glow);
			} else {
				ctx.fillStyle = s.base;
				ctx.beginPath();
				ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
				ctx.fill();
				ctx.globalCompositeOperation = 'lighter';
				ctx.fillStyle = '#ffffff';
				ctx.beginPath();
				ctx.arc(s.x, s.y, s.r * 0.55, 0, Math.PI * 2);
				ctx.fill();
			}
			ctx.restore();
		}

		this.cooldown -= dt * ic.speedMul;
		if (this.cooldown <= 0 && this.shoots.length < (this.mode === 'lightbox' ? 4 : 2)) {
			this.spawnShootingStar();
			this.cooldown = (this.mode === 'lightbox' ? 0.55 : 0.95) + Math.random() * 0.9;
		}

		for (let i = this.shoots.length - 1; i >= 0; i--) {
			const st = this.shoots[i];
			st.age += dt;
			if (st.age >= st.life) {
				this.shoots.splice(i, 1);
				continue;
			}
			st.x += st.vx * dt;
			st.y += st.vy * dt;
			const pr = st.age / st.life;
			const a = (pr < 0.2 ? pr / 0.2 : 1 - (pr - 0.2) / 0.8) * Math.min(1, ic.alphaMul);
			const norm = Math.hypot(st.vx, st.vy) || 1;
			const tx = st.x - (st.vx / norm) * st.len;
			const ty = st.y - (st.vy / norm) * st.len;

			ctx.save();
			const lgBase = ctx.createLinearGradient(st.x, st.y, tx, ty);
			lgBase.addColorStop(0, st.base);
			lgBase.addColorStop(1, 'rgba(255, 255, 255, 0)');
			ctx.globalAlpha = a * 0.85;
			ctx.strokeStyle = lgBase;
			ctx.lineWidth = this.mode === 'lightbox' ? 4.2 : 2.8;
			ctx.lineCap = 'round';
			ctx.beginPath();
			ctx.moveTo(st.x, st.y);
			ctx.lineTo(tx, ty);
			ctx.stroke();

			ctx.globalCompositeOperation = 'lighter';
			const lgGlow = ctx.createLinearGradient(st.x, st.y, tx, ty);
			lgGlow.addColorStop(0, '#ffffff');
			lgGlow.addColorStop(0.4, st.bright);
			lgGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
			ctx.strokeStyle = lgGlow;
			ctx.lineWidth = this.mode === 'lightbox' ? 2.0 : 1.3;
			ctx.stroke();
			ctx.restore();

			ctx.save();
			ctx.globalAlpha = a;
			drawSparkleDual(ctx, st.x, st.y, this.mode === 'lightbox' ? 9 : 5.5, st.bright, st.base);
			ctx.restore();
		}
	}

	private drawSpeedLines(ctx: CanvasRenderingContext2D, w: number, h: number, _dt: number, ic: IntensityTuning): void {
		const cx = w / 2;
		const cy = h / 2;
		const maxR = Math.hypot(cx, cy) * 1.15;
		const burstBoost = this.burstAge < 0.35 ? (1 - this.burstAge / 0.35) * 0.16 : 0;

		for (const p of this.particles) {
			const pulse = Math.sin(this.t * p.spd + p.phase);
			const innerR = Math.min(w, h) * (p.innerRatio - burstBoost + pulse * 0.045);
			const a1 = p.angle - 0.008 * p.width;
			const a2 = p.angle + 0.008 * p.width;

			ctx.beginPath();
			ctx.moveTo(cx + Math.cos(p.angle) * innerR, cy + Math.sin(p.angle) * innerR);
			ctx.lineTo(cx + Math.cos(a1) * maxR, cy + Math.sin(a1) * maxR);
			ctx.lineTo(cx + Math.cos(a2) * maxR, cy + Math.sin(a2) * maxR);
			ctx.closePath();

			ctx.fillStyle = p.accent
				? `rgba(255, 255, 255, ${Math.min(0.88, 0.6 * ic.alphaMul)})`
				: `rgba(15, 23, 42, ${Math.min(0.76, 0.48 * ic.alphaMul)})`;
			ctx.fill();
		}
	}

	private drawCyberNeon(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, ic: IntensityTuning): void {
		ctx.fillStyle = `rgba(6, 182, 212, ${0.07 * ic.alphaMul})`;
		for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 1);

		const beamY = ((this.t * 90) % (h + 120)) - 60;
		const bg = ctx.createLinearGradient(0, beamY - 36, 0, beamY + 36);
		bg.addColorStop(0, 'rgba(6, 182, 212, 0)');
		bg.addColorStop(0.5, `rgba(6, 182, 212, ${0.24 * ic.alphaMul})`);
		bg.addColorStop(1, 'rgba(217, 70, 239, 0)');
		ctx.fillStyle = bg;
		ctx.fillRect(0, beamY - 36, w, 72);

		const pad = this.mode === 'lightbox' ? 14 : 8;
		const len = Math.min(w, h) * 0.14;
		ctx.lineWidth = this.mode === 'lightbox' ? 3.2 : 2.2;
		ctx.strokeStyle = `rgba(6, 182, 212, ${0.9 * ic.alphaMul})`;
		ctx.shadowColor = '#06b6d4';
		ctx.shadowBlur = 10;
		ctx.beginPath();
		ctx.moveTo(pad, pad + len); ctx.lineTo(pad, pad); ctx.lineTo(pad + len, pad);
		ctx.moveTo(w - pad - len, h - pad); ctx.lineTo(w - pad, h - pad); ctx.lineTo(w - pad, h - pad - len);
		ctx.stroke();

		ctx.strokeStyle = `rgba(217, 70, 239, ${0.9 * ic.alphaMul})`;
		ctx.shadowColor = '#d946ef';
		ctx.beginPath();
		ctx.moveTo(w - pad - len, pad); ctx.lineTo(w - pad, pad); ctx.lineTo(w - pad, pad + len);
		ctx.moveTo(pad, h - pad - len); ctx.lineTo(pad, h - pad); ctx.lineTo(pad + len, h - pad);
		ctx.stroke();
		ctx.shadowBlur = 0;

		for (const p of this.particles) {
			p.y += p.vy * dt * ic.speedMul;
			if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
			const blink = 0.42 + 0.58 * Math.sin(this.t * 5 + p.phase);
			ctx.globalAlpha = Math.min(0.95, blink * 0.88 * ic.alphaMul);
			ctx.fillStyle = p.cyan ? '#06b6d4' : '#d946ef';
			ctx.fillRect(p.x, p.y, p.size, p.size);
		}
	}

	private drawLightning(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, ic: IntensityTuning): void {
		this.cooldown -= dt * ic.speedMul;
		if (this.cooldown <= 0 && this.bolts.length < (this.mode === 'lightbox' ? 4 : 2)) {
			this.spawnBolt(false);
			this.cooldown = (this.mode === 'lightbox' ? 0.35 : 0.65) + Math.random() * 0.55;
		}

		for (const p of this.particles) {
			p.x += p.vx * dt * ic.speedMul;
			p.y += p.vy * dt * ic.speedMul;
			if (p.x < 0 || p.x > w) p.vx *= -1;
			if (p.y < 0 || p.y > h) p.vy *= -1;
			const f = 0.38 + 0.62 * Math.abs(Math.sin(this.t * 10 + p.phase));
			ctx.globalAlpha = Math.min(0.92, f * 0.82 * ic.alphaMul);
			ctx.fillStyle = '#0284c7';
			ctx.beginPath();
			ctx.arc(p.x, p.y, p.r * 1.1, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = '#e0f2fe';
			ctx.beginPath();
			ctx.arc(p.x, p.y, p.r * 0.55, 0, Math.PI * 2);
			ctx.fill();
		}

		for (let i = this.bolts.length - 1; i >= 0; i--) {
			const b = this.bolts[i];
			b.age += dt;
			if (b.age >= b.life) {
				this.bolts.splice(i, 1);
				continue;
			}
			const a = (1 - b.age / b.life) * Math.min(1, ic.alphaMul);
			ctx.save();
			ctx.globalAlpha = a;
			ctx.lineJoin = 'round';
			ctx.lineCap = 'round';

			ctx.strokeStyle = '#0284c7';
			ctx.shadowColor = '#38bdf8';
			ctx.shadowBlur = 14;
			ctx.lineWidth = b.width * 2.4;
			ctx.beginPath();
			b.pts.forEach((pt, idx) => {
				if (idx === 0) ctx.moveTo(pt.x, pt.y);
				else ctx.lineTo(pt.x, pt.y);
			});
			ctx.stroke();

			ctx.strokeStyle = '#38bdf8';
			ctx.shadowBlur = 6;
			ctx.lineWidth = b.width * 1.3;
			ctx.stroke();

			ctx.strokeStyle = '#ffffff';
			ctx.shadowBlur = 0;
			ctx.lineWidth = b.width * 0.65;
			ctx.stroke();
			ctx.restore();
		}
	}

	private drawNekoBlue(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, ic: IntensityTuning): void {
		ctx.save();
		const g = ctx.createRadialGradient(w * 0.2, h * 0.85, 10, w * 0.2, h * 0.85, Math.max(w, h) * 0.68);
		g.addColorStop(0, `rgba(14, 165, 233, ${0.2 * ic.alphaMul})`);
		g.addColorStop(1, 'rgba(14, 165, 233, 0)');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, w, h);
		ctx.restore();

		for (const p of this.particles) {
			p.y += p.vy * dt * ic.speedMul;
			if (p.y < -36) { p.y = h + 36; p.x = Math.random() * w; }
			const sx = p.x + Math.sin(this.t * p.swayFreq + p.phase) * p.swayAmp;
			const fade = Math.sin(Math.max(0, Math.min(1, p.y / h)) * Math.PI);

			ctx.save();
			ctx.translate(sx, p.y);
			ctx.globalAlpha = Math.min(0.95, (0.34 + fade * 0.62) * ic.alphaMul);
			if (p.kind === 'paw') {
				ctx.rotate(p.rot + Math.sin(this.t * 1.4 + p.phase) * 0.16);
				drawBluePaw(ctx, p.r);
			} else if (p.kind === 'bubble') {
				ctx.strokeStyle = 'rgba(2, 132, 199, 0.72)';
				ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
				ctx.lineWidth = 1.5;
				ctx.beginPath();
				ctx.arc(0, 0, p.r, 0, Math.PI * 2);
				ctx.fill();
				ctx.stroke();
				ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
				ctx.beginPath();
				ctx.arc(-p.r * 0.3, -p.r * 0.3, p.r * 0.26, 0, Math.PI * 2);
				ctx.fill();
			} else {
				drawSparkleDual(ctx, 0, 0, p.r, '#38bdf8', '#0284c7');
			}
			ctx.restore();
		}
	}

	private drawWhiteSplashEffect(ctx: CanvasRenderingContext2D, _w: number, _h: number, dt: number, ic: IntensityTuning): void {
		const maxSplashes = Math.max(3, Math.round((this.mode === 'lightbox' ? 8 : 5) * ic.countMul));
		this.cooldown -= dt * ic.speedMul;
		if (this.cooldown <= 0 && this.splashes.length < maxSplashes) {
			this.spawnWhiteSplash();
			const baseGap = this.mode === 'lightbox' ? 0.55 : 0.72;
			this.cooldown = (baseGap / ic.countMul) * (0.65 + Math.random() * 0.7);
		}

		for (let i = this.splashes.length - 1; i >= 0; i--) {
			const s = this.splashes[i];
			s.age += dt;
			if (s.age >= s.life) {
				this.splashes.splice(i, 1);
				continue;
			}
			const prog = s.age / s.life;
			const popT = Math.min(1, s.age / 0.15);
			const popScale = popT < 0.7
				? 0.25 + (popT / 0.7) * 0.83
				: 1.08 - ((popT - 0.7) / 0.3) * 0.08;
			const spreadProg = 1 - Math.pow(1 - popT, 3);
			if (s.age > 0.14) {
				s.slideY += s.slideSpd * dt * (1 - prog * 0.5);
			}
			const peakAlpha = 0.66;
			const alpha = prog < 0.48
				? peakAlpha * (0.38 + popT * 0.62)
				: Math.max(0, (1 - (prog - 0.48) / 0.52) * peakAlpha);

			ctx.save();
			ctx.globalAlpha = alpha;
			drawWhiteSplash(ctx, s, popScale, spreadProg);
			ctx.restore();
		}
	}

	private getSpotlightRandomStepPalette(): SpotlightPalette {
		const pPrev = SPOTLIGHT_FIXED_PALETTES[SPOTLIGHT_CYCLE_COLORS[this.spotRandomPrevIdx]];
		const pCurr = SPOTLIGHT_FIXED_PALETTES[SPOTLIGHT_CYCLE_COLORS[this.spotRandomCurrIdx]];
		if (this.spotRandomTimer >= SPOTLIGHT_RANDOM_FADE_SECONDS) return pCurr;
		const raw = Math.min(1, this.spotRandomTimer / SPOTLIGHT_RANDOM_FADE_SECONDS);
		const ease = 1 - Math.pow(1 - raw, 3);
		return lerpSpotlightPalette(pPrev, pCurr, ease);
	}

	private drawPinkSpotlight(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, ic: IntensityTuning): void {
		const colorMode: MediaEffectSpotlightColor = this.effect?.spotlightColor ?? 'pink';
		const isLive = colorMode === 'live';
		const isRandom = colorMode === 'random';

		if (isRandom) {
			this.spotRandomTimer += dt;
			if (this.spotRandomTimer >= SPOTLIGHT_RANDOM_HOLD_SECONDS) {
				this.spotRandomTimer = 0;
				this.spotRandomPrevIdx = this.spotRandomCurrIdx;
				const step = 1 + Math.floor(Math.random() * (SPOTLIGHT_CYCLE_COLORS.length - 1));
				this.spotRandomCurrIdx = (this.spotRandomCurrIdx + step) % SPOTLIGHT_CYCLE_COLORS.length;
			}
		}

		const fixedPal: SpotlightPalette = colorMode === 'live'
			? sampleLiveSpotlightPalette(this.t * 0.42 + 1.3)
			: colorMode === 'random'
				? this.getSpotlightRandomStepPalette()
				: SPOTLIGHT_FIXED_PALETTES[colorMode];
		const whiteCoreMul = fixedPal.isWhite === true ? 1.18 : 1.0;

		const burstBoost = this.burstAge < 0.85 ? (1 - this.burstAge / 0.85) * 0.35 : 0;
		const diag = Math.hypot(w, h);

		ctx.save();
		const topPal = isLive ? sampleLiveSpotlightPalette(this.t * 0.42 + 1.3) : fixedPal;
		const topWash = ctx.createLinearGradient(0, 0, 0, h * 0.75);
		topWash.addColorStop(0, rgbaTuple(topPal.main, Math.min(0.42, (0.2 + burstBoost * 0.4) * ic.alphaMul)));
		topWash.addColorStop(0.55, rgbaTuple(topPal.soft, Math.min(0.18, 0.08 * ic.alphaMul)));
		topWash.addColorStop(1, rgbaTuple(topPal.soft, 0));
		ctx.fillStyle = topWash;
		ctx.fillRect(0, 0, w, h);

		for (let i = 0; i < this.spotBeams.length; i++) {
			const b = this.spotBeams[i];
			const pal = isLive ? sampleLiveSpotlightPalette(this.t * 0.42 + i * 2.6) : fixedPal;
			const sx = w * b.anchorX;
			const sy = -h * 0.06;
			const angle = Math.PI * 0.5 + b.baseAngle + Math.sin(this.t * b.freq + b.phase) * b.amp;
			const beamLen = diag * 1.18;
			const halfSpread = b.spread;
			const ex = sx + Math.cos(angle) * beamLen;
			const ey = sy + Math.sin(angle) * beamLen;
			const xL = sx + Math.cos(angle - halfSpread) * beamLen;
			const yL = sy + Math.sin(angle - halfSpread) * beamLen;
			const xR = sx + Math.cos(angle + halfSpread) * beamLen;
			const yR = sy + Math.sin(angle + halfSpread) * beamLen;

			const gBase = ctx.createLinearGradient(sx, sy, ex, ey);
			gBase.addColorStop(0, rgbaTuple(pal.deep, Math.min(0.62, (0.34 + burstBoost) * ic.alphaMul)));
			gBase.addColorStop(0.45, rgbaTuple(pal.main, Math.min(0.42, (0.2 + burstBoost * 0.6) * ic.alphaMul)));
			gBase.addColorStop(0.85, rgbaTuple(pal.soft, Math.min(0.16, 0.06 * ic.alphaMul)));
			gBase.addColorStop(1, rgbaTuple(pal.soft, 0));
			ctx.fillStyle = gBase;
			ctx.beginPath();
			ctx.moveTo(sx, sy);
			ctx.lineTo(xL, yL);
			ctx.lineTo(xR, yR);
			ctx.closePath();
			ctx.fill();

			ctx.save();
			ctx.globalCompositeOperation = 'lighter';
			const coreSpread = halfSpread * 0.45;
			const cxL = sx + Math.cos(angle - coreSpread) * beamLen;
			const cyL = sy + Math.sin(angle - coreSpread) * beamLen;
			const cxR = sx + Math.cos(angle + coreSpread) * beamLen;
			const cyR = sy + Math.sin(angle + coreSpread) * beamLen;
			const gCore = ctx.createLinearGradient(sx, sy, ex, ey);
			gCore.addColorStop(0, rgbaTuple(pal.tint, Math.min(0.65, (0.32 + burstBoost) * ic.alphaMul * whiteCoreMul)));
			gCore.addColorStop(0.5, rgbaTuple(pal.coreMid, Math.min(0.32, 0.14 * ic.alphaMul * whiteCoreMul)));
			gCore.addColorStop(1, rgbaTuple(pal.coreMid, 0));
			ctx.fillStyle = gCore;
			ctx.beginPath();
			ctx.moveTo(sx, sy);
			ctx.lineTo(cxL, cyL);
			ctx.lineTo(cxR, cyR);
			ctx.closePath();
			ctx.fill();
			ctx.restore();

			const lampY = Math.max(4, h * 0.015);
			const lampR = Math.min(w, h) * 0.075 * ic.sizeMul;
			const gLamp = ctx.createRadialGradient(sx, lampY, 1, sx, lampY, lampR);
			gLamp.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.95, 0.85 * ic.alphaMul)})`);
			gLamp.addColorStop(0.35, rgbaTuple(pal.soft, Math.min(0.75, 0.52 * ic.alphaMul)));
			gLamp.addColorStop(1, rgbaTuple(pal.main, 0));
			ctx.fillStyle = gLamp;
			ctx.beginPath();
			ctx.arc(sx, lampY, lampR, 0, Math.PI * 2);
			ctx.fill();
		}

		const spots: { cx: number; cy: number; r: number }[] = [];
		for (let i = 0; i < this.spotCircles.length; i++) {
			const sc = this.spotCircles[i];
			const pal = isLive ? sampleLiveSpotlightPalette(this.t * 0.42 + i * 3.1 + 1.4) : fixedPal;
			const cx = w * (0.5 + 0.32 * Math.sin(this.t * sc.fx + sc.px));
			const cy = h * (0.52 + 0.28 * Math.cos(this.t * sc.fy + sc.py));
			const r = Math.min(w, h) * sc.rFrac;
			spots.push({ cx, cy, r });

			const gPool = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
			gPool.addColorStop(0, rgbaTuple(pal.tint, Math.min(0.45, (0.24 + burstBoost * 0.5) * ic.alphaMul)));
			gPool.addColorStop(0.58, rgbaTuple(pal.main, Math.min(0.36, (0.2 + burstBoost * 0.4) * ic.alphaMul)));
			gPool.addColorStop(0.84, rgbaTuple(pal.deep, Math.min(0.26, 0.14 * ic.alphaMul)));
			gPool.addColorStop(1, rgbaTuple(pal.deep, 0));
			ctx.fillStyle = gPool;
			ctx.beginPath();
			ctx.arc(cx, cy, r, 0, Math.PI * 2);
			ctx.fill();

			ctx.strokeStyle = rgbaTuple(
				pal.isWhite === true ? pal.deep : pal.soft,
				Math.min(0.52, (pal.isWhite === true ? 0.34 : 0.3) * ic.alphaMul),
			);
			ctx.lineWidth = this.mode === 'lightbox' ? 2.2 : 1.5;
			ctx.beginPath();
			ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
			ctx.stroke();

			ctx.save();
			ctx.globalCompositeOperation = 'lighter';
			const gInner = ctx.createRadialGradient(cx, cy, 1, cx, cy, r * 0.72);
			gInner.addColorStop(0, rgbaTuple(pal.tint, Math.min(0.5, (0.22 + burstBoost * 0.5) * ic.alphaMul * whiteCoreMul)));
			gInner.addColorStop(0.6, rgbaTuple(pal.soft, Math.min(0.25, 0.11 * ic.alphaMul * whiteCoreMul)));
			gInner.addColorStop(1, rgbaTuple(pal.soft, 0));
			ctx.fillStyle = gInner;
			ctx.beginPath();
			ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
			ctx.fill();
			ctx.restore();
		}

		for (const p of this.particles) {
			p.x += (p.vx + Math.sin(this.t * 1.3 + p.phase) * 10) * dt * ic.speedMul;
			p.y += p.vy * dt * ic.speedMul;
			if (p.y < -12) {
				p.y = h + 12;
				p.x = Math.random() * w;
			}
			if (p.x < -12) p.x = w + 12;
			if (p.x > w + 12) p.x = -12;

			let lit = 0.5;
			for (const sp of spots) {
				const dist = Math.hypot(p.x - sp.cx, p.y - sp.cy);
				if (dist < sp.r * 1.15) lit = Math.max(lit, 1.0);
			}
			const pal = isLive ? sampleLiveSpotlightPalette(this.t * 0.42 + p.phase) : fixedPal;
			const twinkle = 0.45 + 0.55 * Math.sin(this.t * 3.8 + p.phase);
			ctx.globalAlpha = Math.min(0.95, twinkle * lit * 0.75 * ic.alphaMul);
			ctx.fillStyle = rgbTuple(p.deep || pal.isWhite === true ? pal.deep : pal.soft);
			ctx.beginPath();
			ctx.arc(p.x, p.y, p.r * 1.15, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = rgbTuple(pal.sparkCore);
			ctx.beginPath();
			ctx.arc(p.x, p.y, p.r * 0.52, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.restore();
	}

	private drawFlashText(ctx: CanvasRenderingContext2D, _w: number, _h: number, dt: number, ic: IntensityTuning): void {
		if (this.effect == null) return;
		const speedCfg = FLASH_TEXT_SPEED_TUNING[this.effect.textSpeed ?? 'normal'];
		const maxConcurrent = this.effect.intensity === 'subtle' ? 2 : this.effect.intensity === 'vivid' ? 5 : 3;
		this.cooldown -= dt * ic.speedMul;
		if (this.cooldown <= 0 && this.flashWords.length < maxConcurrent) {
			this.spawnFlashWord(false);
			const baseInterval = (this.effect.intensity === 'subtle' ? 0.58 : this.effect.intensity === 'vivid' ? 0.24 : 0.38) * speedCfg.intervalMul;
			this.cooldown = baseInterval * (0.7 + Math.random() * 0.65);
		}

		for (let i = this.flashWords.length - 1; i >= 0; i--) {
			const item = this.flashWords[i];
			item.age += dt;
			if (item.age >= item.life) {
				this.flashWords.splice(i, 1);
				continue;
			}
			const prog = item.age / item.life;
			let scale = 1;
			let alpha = 1;
			if (prog < 0.14) {
				const k = prog / 0.14;
				scale = 0.64 + k * 0.48;
				alpha = Math.min(1, k * 1.25);
			} else if (prog < 0.24) {
				const k = (prog - 0.14) / 0.1;
				scale = 1.12 - k * 0.12;
			} else if (prog > 0.68) {
				const k = (prog - 0.68) / 0.32;
				alpha = Math.max(0, 1 - k * k);
				scale = item.style === 'horror' ? 1 + k * 0.06 : 1 - k * 0.12;
			}

			ctx.save();
			let jx = 0;
			let jy = 0;
			if (item.style === 'horror') {
				jx = Math.sin(this.t * 52 + item.seed) * 2.2;
				jy = Math.cos(this.t * 47 + item.seed) * 1.8;
			}
			ctx.translate(item.x + jx, item.y + jy);
			ctx.rotate(item.angle);
			ctx.scale(scale, scale);
			ctx.globalAlpha = Math.min(0.98, alpha * Math.min(1.08, ic.alphaMul));
			ctx.font = this.getFlashFont(item.style, item.fontSize);
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.lineJoin = 'round';

			if (item.style === 'pop') {
				ctx.shadowColor = 'rgba(219, 39, 119, 0.55)';
				ctx.shadowBlur = 10;
				ctx.shadowOffsetY = 3;
				ctx.strokeStyle = '#ffffff';
				ctx.lineWidth = Math.max(5, item.fontSize * 0.2);
				ctx.strokeText(item.word, 0, 0);
				ctx.shadowBlur = 0;
				ctx.shadowOffsetY = 0;
				const tg = ctx.createLinearGradient(0, -item.fontSize * 0.5, 0, item.fontSize * 0.5);
				tg.addColorStop(0, item.c1);
				tg.addColorStop(1, item.c2);
				ctx.fillStyle = tg;
				ctx.fillText(item.word, 0, 0);
				for (const sp of item.sparks) {
					drawSparkleDual(ctx, sp.ox, sp.oy, sp.r * (0.7 + 0.3 * Math.sin(prog * Math.PI)), item.c1, item.c2);
				}
			} else if (item.style === 'comic') {
				ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
				ctx.fillText(item.word, 4, 4);
				ctx.strokeStyle = '#0f172a';
				ctx.lineWidth = Math.max(5, item.fontSize * 0.22);
				ctx.strokeText(item.word, 0, 0);
				ctx.fillStyle = item.c1;
				ctx.fillText(item.word, 0, 0);
				ctx.strokeStyle = item.c2;
				ctx.lineWidth = Math.max(1.5, item.fontSize * 0.055);
				ctx.strokeText(item.word, 0, 0);
			} else if (item.style === 'neon') {
				ctx.save();
				ctx.globalAlpha *= 0.55;
				ctx.fillStyle = '#06b6d4';
				ctx.fillText(item.word, -2.2, 0);
				ctx.fillStyle = '#ec4899';
				ctx.fillText(item.word, 2.2, 0);
				ctx.restore();
				ctx.shadowColor = item.c1;
				ctx.shadowBlur = 16;
				ctx.strokeStyle = item.c2;
				ctx.lineWidth = Math.max(3.8, item.fontSize * 0.14);
				ctx.strokeText(item.word, 0, 0);
				ctx.shadowBlur = 8;
				ctx.fillStyle = '#ffffff';
				ctx.fillText(item.word, 0, 0);
			} else {
				ctx.shadowColor = 'rgba(185, 28, 28, 0.85)';
				ctx.shadowBlur = 14;
				ctx.strokeStyle = 'rgba(15, 10, 14, 0.92)';
				ctx.lineWidth = Math.max(3.5, item.fontSize * 0.12);
				ctx.strokeText(item.word, 0, 0);
				ctx.fillStyle = '#fef2f2';
				ctx.fillText(item.word, 0, 0);
				ctx.shadowBlur = 0;
				ctx.fillStyle = 'rgba(220, 38, 38, 0.45)';
				ctx.fillRect(-item.fontSize * 1.4, (Math.sin(item.seed) * 0.3) * item.fontSize, item.fontSize * 2.8, 1.5);
			}
			ctx.restore();
		}
	}

	private drawSeasonalLimited(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, ic: IntensityTuning): void {
		const seasonalId = this.effect?.seasonalId;
		if (seasonalId == null) return;
		const evMeta = getMediaEffectSeasonalMeta(seasonalId);

		// 1. Soft seasonal ambient glow
		ctx.save();
		const gTop = ctx.createRadialGradient(w * 0.84, h * 0.14, 8, w * 0.84, h * 0.14, Math.max(w, h) * 0.65);
		gTop.addColorStop(0, evMeta.glow[0]);
		gTop.addColorStop(1, 'rgba(0, 0, 0, 0)');
		ctx.globalAlpha = Math.min(1, ic.alphaMul);
		ctx.fillStyle = gTop;
		ctx.fillRect(0, 0, w, h);

		const gBot = ctx.createRadialGradient(w * 0.16, h * 0.88, 8, w * 0.16, h * 0.88, Math.max(w, h) * 0.55);
		gBot.addColorStop(0, evMeta.glow[1]);
		gBot.addColorStop(1, 'rgba(0, 0, 0, 0)');
		ctx.fillStyle = gBot;
		ctx.fillRect(0, 0, w, h);
		ctx.restore();

		// 2. Twinkling seasonal sparkles & bokeh
		for (const s of this.seasonalSparkles) {
			s.x += (s.vx + Math.sin(this.t * 1.1 + s.phase) * 8) * dt * ic.speedMul;
			s.y += s.vy * dt * ic.speedMul;
			if (s.y < -16) {
				s.y = h + 16;
				s.x = Math.random() * w;
			}
			if (s.x < -16) s.x = w + 16;
			if (s.x > w + 16) s.x = -16;

			const tw = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(this.t * s.spd + s.phase));
			ctx.save();
			if (s.bokeh) {
				ctx.globalAlpha = Math.min(0.55, tw * 0.36 * ic.alphaMul);
				const rg = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, s.r * 1.8);
				rg.addColorStop(0, '#ffffff');
				rg.addColorStop(0.45, s.color);
				rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
				ctx.fillStyle = rg;
				ctx.beginPath();
				ctx.arc(s.x, s.y, s.r * 1.8, 0, Math.PI * 2);
				ctx.fill();
			} else {
				ctx.globalAlpha = Math.min(0.95, tw * 0.85 * ic.alphaMul);
				drawSparkleDual(ctx, s.x, s.y, s.r * (0.75 + 0.35 * tw), s.color, s.color);
			}
			ctx.restore();
		}

		// 3. Large, crisp 3-layer seasonal motifs
		const asset = seasonalMediaAssetCache.get(seasonalId);
		const sprites = asset?.sprites ?? null;
		const speedScale = 1.2 * ic.speedMul;

		for (const p of this.seasonalMotifs) {
			const m = p.motif;
			if (m.motion === 'breeze') {
				const bob = Math.sin(this.t * p.swayFreq * 1.4 + p.swayPhase) * p.swayAmp;
				p.x += p.vx * dt * speedScale;
				p.y += (p.vy + bob) * dt * speedScale;
				p.angle = Math.sin(this.t * p.swayFreq + p.swayPhase) * 0.16;
			} else if (m.motion === 'shoot') {
				p.x += p.vx * dt * speedScale;
				p.y += p.vy * dt * speedScale;
			} else {
				const sway = Math.cos(this.t * p.swayFreq + p.swayPhase) * p.swayAmp;
				p.x += sway * dt * speedScale;
				p.y += p.vy * dt * speedScale;
				p.angle += p.spin * dt * speedScale;
			}

			const margin = p.size * 0.75 + 22;
			if (m.motion === 'rise') {
				if (p.y < -margin) {
					p.y = h + margin;
					p.x = Math.random() * (w + 60) - 30;
				}
			} else if (m.motion === 'breeze' || m.motion === 'shoot') {
				if (p.x > w + margin || p.y > h + margin || p.y < -margin) {
					p.x = -margin;
					p.y = m.motion === 'shoot' ? Math.random() * h * 0.55 : Math.random() * h;
				}
			} else if (p.y > h + margin) {
				p.y = -margin;
				p.x = Math.random() * (w + 60) - 30;
			}

			if (m.motion !== 'breeze' && m.motion !== 'shoot') {
				if (p.x > w + margin) p.x = -margin;
				else if (p.x < -margin) p.x = w + margin;
			}

			let alpha = p.alpha;
			let pulse = 1;
			if (m.twinkle) {
				const wave = 0.5 + 0.5 * Math.sin(this.t * p.twinkleSpeed + p.twinklePhase);
				alpha *= 0.8 + 0.3 * wave;
				pulse = 0.94 + 0.14 * wave;
			}

			const sprite = sprites?.get(m.id);
			if (sprite == null) continue;
			const drawSize = p.size * pulse;
			ctx.save();
			ctx.globalAlpha = Math.max(0.15, Math.min(0.98, alpha));
			ctx.translate(p.x, p.y);
			ctx.rotate(p.angle);
			ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
			ctx.restore();
		}

		// 4. Festive opening burst
		for (let i = this.seasonalBurst.length - 1; i >= 0; i--) {
			const b = this.seasonalBurst[i];
			b.age += dt;
			if (b.age >= b.life) {
				this.seasonalBurst.splice(i, 1);
				continue;
			}
			const prog = b.age / b.life;
			b.x += b.vx * dt;
			b.y += b.vy * dt;
			b.vx *= Math.pow(0.28, dt);
			b.vy = b.vy * Math.pow(0.32, dt) + 55 * dt;
			b.rot += b.vrot * dt;

			const alpha = prog < 0.14 ? prog / 0.14 : 1 - (prog - 0.14) / 0.86;
			const sc = 0.72 + 0.4 * Math.sin(Math.min(1, prog * 2) * Math.PI * 0.5);
			ctx.save();
			ctx.globalAlpha = Math.max(0, Math.min(0.98, alpha));
			if (b.isSpark || b.motif == null) {
				drawSparkleDual(ctx, b.x, b.y, b.size * sc, b.sparkColor, b.sparkColor);
			} else {
				const sprite = sprites?.get(b.motif.id);
				if (sprite != null) {
					const drawSize = b.size * sc;
					ctx.translate(b.x, b.y);
					ctx.rotate(b.rot);
					ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
				}
			}
			ctx.restore();
		}
	}
}

// ===== Single Shared Animation Loop (30fps timeline throttle / 60fps lightbox & modal) =====

class MediaEffectSharedTicker {
	private renderers = new Set<MediaEffectCanvasRenderer>();
	private raf = 0;
	private lastTs = 0;
	private tlAccum = 0;
	private visibilityBound = false;

	private handleVisibilityChange = (): void => {
		this.syncLoop();
	};

	private ensureVisibilityListener(): void {
		if (this.visibilityBound || typeof window === 'undefined' || window.document == null) return;
		window.document.addEventListener('visibilitychange', this.handleVisibilityChange, { passive: true });
		this.visibilityBound = true;
	}

	public register(renderer: MediaEffectCanvasRenderer): void {
		this.renderers.add(renderer);
		this.ensureVisibilityListener();
		this.syncLoop();
	}

	public unregister(renderer: MediaEffectCanvasRenderer): void {
		this.renderers.delete(renderer);
		this.syncLoop();
	}

	public syncLoop(): void {
		const hidden = typeof window !== 'undefined' && window.document?.visibilityState === 'hidden';
		let hasRunning = false;
		if (!hidden) {
			for (const r of this.renderers) {
				if (r.isRunning()) {
					hasRunning = true;
					break;
				}
			}
		}

		if (hasRunning && this.raf === 0 && typeof window !== 'undefined') {
			this.lastTs = window.performance.now();
			this.tlAccum = 0;
			this.raf = window.requestAnimationFrame(this.tick);
		} else if (!hasRunning && this.raf !== 0 && typeof window !== 'undefined') {
			window.cancelAnimationFrame(this.raf);
			this.raf = 0;
		}
	}

	private tick = (now: number): void => {
		this.raf = 0;
		if (typeof window === 'undefined' || window.document?.visibilityState === 'hidden') {
			return;
		}

		const dt = Math.min(0.05, Math.max(0, (now - this.lastTs) / 1000));
		this.lastTs = now;
		this.tlAccum += dt;
		const runTimeline = this.tlAccum >= 1 / 32;
		const tlStep = runTimeline ? Math.min(0.05, this.tlAccum) : 0;
		if (runTimeline) this.tlAccum = 0;

		let hasRunning = false;
		let hasForeground = false;
		for (const r of this.renderers) {
			if (r.isRunning() && (r.mode === 'lightbox' || r.mode === 'modal')) {
				hasForeground = true;
				break;
			}
		}

		for (const r of this.renderers) {
			if (!r.isRunning()) continue;
			hasRunning = true;
			if (r.mode === 'timeline') {
				// Pause timeline painting while a Lightbox or Editor Modal is active on top
				if (!hasForeground && runTimeline) {
					r.updateAndDraw(tlStep);
				}
			} else {
				r.updateAndDraw(dt);
			}
		}

		if (hasRunning) {
			this.raf = window.requestAnimationFrame(this.tick);
		}
	};
}

const sharedTicker = new MediaEffectSharedTicker();

export type MediaEffectAttachment = {
	setEffect: (effect: MediaEffectConfig | null) => void;
	setActive: (active: boolean) => void;
	triggerBurst: () => void;
	resize: () => void;
	resync: () => void;
	dispose: () => void;
};

export function attachMediaEffectCanvas(
	canvas: HTMLCanvasElement,
	options: {
		mode: MediaEffectRenderMode;
		effect: MediaEffectConfig | null;
		active: boolean;
	},
): MediaEffectAttachment {
	const renderer = new MediaEffectCanvasRenderer(canvas, {
		mode: options.mode,
		effect: options.effect,
	});
	sharedTicker.register(renderer);
	renderer.setActive(options.active);

	let resizeObserver: ResizeObserver | null = null;
	if (typeof ResizeObserver !== 'undefined') {
		resizeObserver = new ResizeObserver(() => {
			renderer.resize();
		});
		resizeObserver.observe(canvas);
	}

	let intersectionObserver: IntersectionObserver | null = null;
	if (options.mode === 'timeline' && typeof IntersectionObserver !== 'undefined') {
		intersectionObserver = new IntersectionObserver((entries) => {
			for (const entry of entries) {
				if (entry.target === canvas) {
					if (entry.isIntersecting) {
						renderer.resize();
					}
					renderer.setInView(entry.isIntersecting);
				}
			}
		}, { threshold: 0 });
		intersectionObserver.observe(canvas);
	}

	return {
		setEffect: (effect) => renderer.setEffect(effect),
		setActive: (active) => renderer.setActive(active),
		triggerBurst: () => renderer.triggerBurst(),
		resize: () => renderer.resize(),
		resync: () => {
			if (canvas.isConnected === false) return;
			if (resizeObserver != null) {
				resizeObserver.unobserve(canvas);
				resizeObserver.observe(canvas);
			}
			if (intersectionObserver != null) {
				const rect = canvas.getBoundingClientRect();
				const vh = typeof window !== 'undefined' ? window.innerHeight : 0;
				const vw = typeof window !== 'undefined' ? window.innerWidth : 0;
				const visibleNow =
					rect.width > 0 &&
					rect.height > 0 &&
					rect.bottom > 0 &&
					rect.top < vh &&
					rect.right > 0 &&
					rect.left < vw;
				if (visibleNow) {
					renderer.setInView(true);
				}
				intersectionObserver.unobserve(canvas);
				intersectionObserver.observe(canvas);
			}
			renderer.resize();
			sharedTicker.syncLoop();
		},
		dispose: () => {
			resizeObserver?.disconnect();
			intersectionObserver?.disconnect();
			renderer.dispose();
		},
	};
}
