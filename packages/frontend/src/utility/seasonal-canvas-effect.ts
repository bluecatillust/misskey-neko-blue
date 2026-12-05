/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import type { SeasonalCanvasEffectKind } from './seasonal-effect.js';

export type SeasonalMotionKind = 'fall' | 'flutter' | 'rain' | 'rise' | 'breeze' | 'shoot';

export type SeasonalMotifDrawer = (ctx: CanvasRenderingContext2D, isDark: boolean) => void;

export type SeasonalMotifSpec = {
	readonly id: string;
	readonly motion: SeasonalMotionKind;
	readonly weight: number;
	readonly sizeScale: number;
	readonly spinScale: number;
	readonly twinkle?: boolean;
	readonly rare?: boolean;
	readonly draw: SeasonalMotifDrawer;
};

export type SeasonalEffectPreset = {
	readonly id: SeasonalCanvasEffectKind;
	readonly baseCount: number;
	readonly minCount: number;
	readonly maxCount: number;
	readonly special?: boolean;
	readonly fireworks?: boolean;
	readonly motifs: readonly SeasonalMotifSpec[];
};

export const SEASONAL_EFFECT_TUNING = {
	densityScale: 2.0,
	sizeScale: 1.0,
	opacityScale: 0.6,
	speedScale: 1.5,
	referenceViewportArea: 1440 * 900,
} as const;

export function pickWeightedSeasonalMotif(
	motifs: readonly SeasonalMotifSpec[],
	randomValue: number = Math.random(),
): SeasonalMotifSpec {
	const total = motifs.reduce((sum, item) => sum + item.weight, 0);
	let threshold = Math.max(0, Math.min(1, randomValue)) * total;
	for (const item of motifs) {
		threshold -= item.weight;
		if (threshold <= 0) return item;
	}
	return motifs[motifs.length - 1];
}

export function computeSeasonalParticleCount(
	vw: number,
	vh: number,
	preset: Pick<SeasonalEffectPreset, 'baseCount' | 'minCount' | 'maxCount'>,
): number {
	const safeWidth = Math.max(1, vw);
	const safeHeight = Math.max(1, vh);
	const areaRatio = (safeWidth * safeHeight) / SEASONAL_EFFECT_TUNING.referenceViewportArea;
	const scaled = areaRatio * preset.baseCount * SEASONAL_EFFECT_TUNING.densityScale;
	return Math.max(preset.minCount, Math.min(preset.maxCount, Math.round(scaled)));
}

// ===== Shared Vector Drawing Primitives =====

export function drawRoundRect(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	w: number,
	h: number,
	r: number,
): void {
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.lineTo(x + w - r, y);
	ctx.quadraticCurveTo(x + w, y, x + w, y + r);
	ctx.lineTo(x + w, y + h - r);
	ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
	ctx.lineTo(x + r, y + h);
	ctx.quadraticCurveTo(x, y + h, x, y + h - r);
	ctx.lineTo(x, y + r);
	ctx.quadraticCurveTo(x, y, x + r, y);
	ctx.closePath();
}

export function drawStar5(
	ctx: CanvasRenderingContext2D,
	outerR: number,
	innerR: number,
	colors: readonly [string, string, string, string, string],
	isDark: boolean,
): void {
	ctx.beginPath();
	for (let i = 0; i < 10; i++) {
		const radius = i % 2 === 0 ? outerR : innerR;
		const angle = (i * Math.PI) / 5 - Math.PI / 2;
		const px = Math.cos(angle) * radius;
		const py = Math.sin(angle) * radius;
		if (i === 0) ctx.moveTo(px, py);
		else ctx.lineTo(px, py);
	}
	ctx.closePath();

	const grad = ctx.createRadialGradient(-5, -7, 3, 0, 0, outerR);
	grad.addColorStop(0, colors[0]);
	grad.addColorStop(0.55, colors[1]);
	grad.addColorStop(1, colors[2]);
	ctx.shadowColor = isDark ? colors[3] : 'rgba(0, 0, 0, 0.14)';
	ctx.shadowBlur = isDark ? 10 : 4;
	ctx.lineJoin = 'round';
	ctx.lineWidth = 4.5;
	ctx.strokeStyle = colors[4];
	ctx.stroke();
	ctx.fillStyle = grad;
	ctx.fill();

	ctx.shadowBlur = 0;
	ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
	ctx.beginPath();
	ctx.arc(-6, -7, 4.5, 0, Math.PI * 2);
	ctx.fill();
}

export function drawGoldStar(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawStar5(
		ctx,
		42,
		18.5,
		isDark
			? ['#fff9d6', '#ffd966', '#efa920', 'rgba(255, 214, 92, 0.65)', '#f6ba33']
			: ['#fff1a6', '#f0b429', '#cf860c', 'rgba(204, 134, 12, 0.25)', '#c6820e'],
		isDark,
	);
}

export function drawSkyStar(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawStar5(
		ctx,
		38,
		17,
		isDark
			? ['#e8faff', '#85dcff', '#2ea3f2', 'rgba(133, 220, 255, 0.65)', '#58c4ff']
			: ['#ccefff', '#4db8fa', '#1a7cd1', 'rgba(26, 124, 209, 0.25)', '#1e78c8'],
		isDark,
	);
}

export function drawSparkle4(
	ctx: CanvasRenderingContext2D,
	radius: number,
	fill: string,
	glow: string,
	isDark: boolean,
): void {
	ctx.beginPath();
	for (let i = 0; i < 8; i++) {
		const r = i % 2 === 0 ? radius : radius * 0.28;
		const angle = (i * Math.PI) / 4;
		const px = Math.cos(angle) * r;
		const py = Math.sin(angle) * r;
		if (i === 0) ctx.moveTo(px, py);
		else ctx.lineTo(px, py);
	}
	ctx.closePath();
	ctx.shadowColor = glow;
	ctx.shadowBlur = isDark ? 12 : 4;
	ctx.fillStyle = fill;
	ctx.fill();
	ctx.shadowBlur = 0;
}

export function drawPawBase(
	ctx: CanvasRenderingContext2D,
	stops: readonly [string, string, string],
	stroke: string,
	glow: string,
	isDark: boolean,
): void {
	ctx.save();
	ctx.translate(0, 4);

	const grad = ctx.createRadialGradient(-8, -10, 4, 0, 10, 46);
	grad.addColorStop(0, stops[0]);
	grad.addColorStop(0.5, stops[1]);
	grad.addColorStop(1, stops[2]);
	ctx.shadowColor = glow;
	ctx.shadowBlur = isDark ? 10 : 5;
	ctx.fillStyle = grad;
	ctx.strokeStyle = stroke;
	ctx.lineWidth = 2.2;

	ctx.beginPath();
	ctx.moveTo(0, -6);
	ctx.bezierCurveTo(16, -6, 28, 12, 24, 25);
	ctx.bezierCurveTo(20, 35, 8, 34, 0, 29);
	ctx.bezierCurveTo(-8, 34, -20, 35, -24, 25);
	ctx.bezierCurveTo(-28, 12, -16, -6, 0, -6);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();

	const toes = [
		{ x: -30, y: -6, rx: 9.5, ry: 13, rot: -0.42 },
		{ x: -11, y: -24, rx: 9.5, ry: 13.5, rot: -0.14 },
		{ x: 11, y: -24, rx: 9.5, ry: 13.5, rot: 0.14 },
		{ x: 30, y: -6, rx: 9.5, ry: 13, rot: 0.42 },
	];
	for (const toe of toes) {
		ctx.save();
		ctx.translate(toe.x, toe.y);
		ctx.rotate(toe.rot);
		ctx.beginPath();
		ctx.ellipse(0, 0, toe.rx, toe.ry, 0, 0, Math.PI * 2);
		ctx.fillStyle = grad;
		ctx.fill();
		ctx.stroke();
		ctx.shadowBlur = 0;
		ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
		ctx.beginPath();
		ctx.ellipse(-2.5, -4, 3, 4.5, -0.2, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
	}

	ctx.shadowBlur = 0;
	ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
	ctx.beginPath();
	ctx.ellipse(-8, 8, 7.5, 4.5, -0.5, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

export function drawBluePaw(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawPawBase(
		ctx,
		isDark ? ['#9be3ff', '#4fc0ff', '#1e86de'] : ['#6bc8ff', '#2b9cf0', '#166ec2'],
		isDark ? 'rgba(215, 244, 255, 0.55)' : 'rgba(18, 92, 166, 0.4)',
		isDark ? 'rgba(79, 192, 255, 0.6)' : 'rgba(22, 110, 194, 0.24)',
		isDark,
	);
}

export function drawBlossom5(
	ctx: CanvasRenderingContext2D,
	petalStops: readonly [string, string],
	centerColor: string,
	strokeColor: string,
	isDark: boolean,
): void {
	ctx.save();
	ctx.shadowColor = isDark ? 'rgba(255, 210, 230, 0.35)' : 'rgba(160, 90, 120, 0.16)';
	ctx.shadowBlur = isDark ? 8 : 3;

	for (let i = 0; i < 5; i++) {
		ctx.save();
		ctx.rotate((i * Math.PI * 2) / 5);
		const grad = ctx.createRadialGradient(0, -10, 3, 0, -24, 24);
		grad.addColorStop(0, petalStops[0]);
		grad.addColorStop(1, petalStops[1]);
		ctx.fillStyle = grad;
		ctx.strokeStyle = strokeColor;
		ctx.lineWidth = 1.8;
		ctx.beginPath();
		ctx.moveTo(0, -4);
		ctx.bezierCurveTo(-19, -12, -19, -40, 0, -41);
		ctx.bezierCurveTo(19, -40, 19, -12, 0, -4);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
		ctx.restore();
	}

	ctx.shadowBlur = 0;
	ctx.fillStyle = centerColor;
	ctx.beginPath();
	ctx.arc(0, 0, 8, 0, Math.PI * 2);
	ctx.fill();
	for (let i = 0; i < 6; i++) {
		const angle = (i * Math.PI) / 3;
		ctx.fillStyle = '#fff5b8';
		ctx.beginPath();
		ctx.arc(Math.cos(angle) * 11, Math.sin(angle) * 11, 2.2, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
}

export function drawHeartShape(
	ctx: CanvasRenderingContext2D,
	scale: number,
	stops: readonly [string, string, string],
	stroke: string,
	glow: string,
	isDark: boolean,
): void {
	ctx.save();
	ctx.scale(scale, scale);
	ctx.translate(0, 4);

	const grad = ctx.createRadialGradient(-10, -14, 4, 0, 0, 44);
	grad.addColorStop(0, stops[0]);
	grad.addColorStop(0.55, stops[1]);
	grad.addColorStop(1, stops[2]);
	ctx.shadowColor = glow;
	ctx.shadowBlur = isDark ? 9 : 4;

	ctx.beginPath();
	ctx.moveTo(0, 32);
	ctx.bezierCurveTo(-44, 6, -42, -32, -18, -32);
	ctx.bezierCurveTo(-6, -32, 0, -21, 0, -16);
	ctx.bezierCurveTo(0, -21, 6, -32, 18, -32);
	ctx.bezierCurveTo(42, -32, 44, 6, 0, 32);
	ctx.closePath();
	ctx.fillStyle = grad;
	ctx.fill();
	ctx.shadowBlur = 0;
	ctx.strokeStyle = stroke;
	ctx.lineWidth = 2;
	ctx.stroke();

	ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
	ctx.beginPath();
	ctx.ellipse(-15, -14, 8, 5, -0.5, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

// ===== Shared Canvas 2D Seasonal Particle & Mini-Firework Renderer =====

const SPRITE_SIZE = 128;

const FIREWORK_PALETTES: Record<'dark' | 'light', readonly (readonly [string, string, string])[]> = {
	dark: [
		['#fff5b8', '#ffd452', '#ff8c42'],
		['#ffd1e6', '#ff6ea8', '#c46bff'],
		['#c2f0ff', '#52c4ff', '#6b8cff'],
		['#d1ffe0', '#5ee89b', '#ffe066'],
	],
	light: [
		['#f5b820', '#eb7a1a', '#d9483b'],
		['#eb5490', '#a64ce6', '#f28544'],
		['#2694e6', '#1c6ec7', '#42b8e8'],
		['#2ba85c', '#e6a017', '#3899e0'],
	],
};

type SeasonalParticle = {
	motif: SeasonalMotifSpec;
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

type FireworkSpark = {
	ang: number;
	distMul: number;
	color: string;
	size: number;
};

type MiniFirework = {
	x: number;
	y: number;
	age: number;
	duration: number;
	maxR: number;
	sparks: FireworkSpark[];
};

function createMotifSprite(motif: SeasonalMotifSpec, isDark: boolean): HTMLCanvasElement {
	const spriteCanvas = window.document.createElement('canvas');
	spriteCanvas.width = SPRITE_SIZE;
	spriteCanvas.height = SPRITE_SIZE;
	const spriteCtx = spriteCanvas.getContext('2d');
	if (spriteCtx == null) {
		throw new Error('Failed to get 2D canvas context for seasonal motif sprite');
	}

	spriteCtx.save();
	spriteCtx.translate(SPRITE_SIZE / 2, SPRITE_SIZE / 2);
	motif.draw(spriteCtx, isDark);
	spriteCtx.restore();
	return spriteCanvas;
}

export class SeasonalCanvasEffect {
	private preset: SeasonalEffectPreset;
	private canvas: HTMLCanvasElement;
	private ctx: CanvasRenderingContext2D;
	private isDark: boolean;
	private sprites: {
		dark?: Map<string, HTMLCanvasElement>;
		light?: Map<string, HTMLCanvasElement>;
	} = {};
	private particles: SeasonalParticle[] = [];
	private fireworks: MiniFirework[] = [];
	private fireworkCooldown = 0.6;
	private vw = 0;
	private vh = 0;
	private wind = {
		current: 6,
		target: 10,
	};
	private elapsed = 0;
	private lastTimestamp = 0;
	private raf = 0;
	private paused = false;
	private disposed = false;

	/**
	 * @throws {Error} - Thrown when it fails to get 2D context for the canvas
	 */
	constructor(
		preset: SeasonalEffectPreset,
		options: {
			isDark?: boolean;
		} = {},
	) {
		this.preset = preset;
		this.isDark = options.isDark ?? false;

		const canvas = this.initCanvas();
		const ctx = canvas.getContext('2d');
		if (ctx == null) {
			throw new Error('Failed to get 2D canvas context');
		}

		window.document.body.append(canvas);

		this.canvas = canvas;
		this.ctx = ctx;

		this.handleResize = this.handleResize.bind(this);
		this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
		this.update = this.update.bind(this);

		window.addEventListener('resize', this.handleResize, { passive: true });
		window.document.addEventListener('visibilitychange', this.handleVisibilityChange, { passive: true });
	}

	private initCanvas(): HTMLCanvasElement {
		const canvas = window.document.createElement('canvas');

		Object.assign(canvas.style, {
			position: 'fixed',
			top: '0',
			left: '0',
			width: '100vw',
			height: '100vh',
			background: 'transparent',
			pointerEvents: 'none',
			zIndex: '2147483647',
			opacity: '1',
			transition: 'opacity 0.25s ease',
		});

		return canvas;
	}

	private getActiveSprites(): Map<string, HTMLCanvasElement> {
		if (this.isDark) {
			if (this.sprites.dark == null) {
				const cache = new Map<string, HTMLCanvasElement>();
				for (const motif of this.preset.motifs) {
					cache.set(motif.id, createMotifSprite(motif, true));
				}
				this.sprites.dark = cache;
			}
			return this.sprites.dark;
		}

		if (this.sprites.light == null) {
			const cache = new Map<string, HTMLCanvasElement>();
			for (const motif of this.preset.motifs) {
				cache.set(motif.id, createMotifSprite(motif, false));
			}
			this.sprites.light = cache;
		}
		return this.sprites.light;
	}

	private createParticle(randomPos: boolean): SeasonalParticle {
		const motif = pickWeightedSeasonalMotif(this.preset.motifs);
		const depth = 0.35 + Math.random() * 0.65;
		const specialSizeMul = this.preset.special ? 1.04 : 1.0;
		const specialAlphaMul = this.preset.special ? 1.06 : 1.0;

		let size = (13 + depth * 14) * motif.sizeScale * specialSizeMul * SEASONAL_EFFECT_TUNING.sizeScale;
		let alpha = (0.26 + depth * 0.44) * specialAlphaMul * SEASONAL_EFFECT_TUNING.opacityScale;
		let vy = (22 + depth * 36) * (0.85 + Math.random() * 0.35);
		let vx = 0;
		let swayAmp = (10 + depth * 22) * 1.05;
		let swayFreq = 0.45 + Math.random() * 0.65;
		let angle = Math.random() * Math.PI * 2;
		let spin = (Math.random() > 0.5 ? 1 : -1) * (0.25 + Math.random() * 0.7) * motif.spinScale;

		if (motif.motion === 'flutter') {
			vy *= 0.78;
			swayAmp *= 1.65;
			swayFreq *= 1.15;
			spin *= 1.25;
		} else if (motif.motion === 'rain') {
			size *= 0.85;
			alpha *= 0.92;
			vy = 180 + depth * 140;
			vx = -vy * 0.24;
			swayAmp = 0;
			angle = 0.24;
			spin = 0;
		} else if (motif.motion === 'rise') {
			vy = -(16 + depth * 28) * (0.85 + Math.random() * 0.35);
			swayAmp *= 0.9;
			spin *= 0.5;
		} else if (motif.motion === 'breeze') {
			vx = 28 + depth * 42;
			vy = (6 + depth * 14) * (Math.random() > 0.5 ? 1 : -0.4);
			swayAmp = 8 + depth * 14;
			angle = (Math.random() - 0.5) * 0.28;
			spin = (Math.random() > 0.5 ? 1 : -1) * 0.14 * motif.spinScale;
		} else if (motif.motion === 'shoot') {
			vx = 135 + depth * 95;
			vy = 62 + depth * 44;
			swayAmp = 0;
			angle = 0;
			spin = 0;
			alpha *= 1.25;
		}

		let x = Math.random() * (this.vw + 80) - 40;
		let y = Math.random() * (this.vh + 80) - 40;
		if (!randomPos) {
			if (motif.motion === 'rise') {
				y = this.vh + 40 + Math.random() * 40;
			} else if (motif.motion === 'breeze' || motif.motion === 'shoot') {
				x = -40 - Math.random() * 40;
			} else {
				y = -40 - Math.random() * 40;
			}
		}

		return {
			motif,
			depth,
			x,
			y,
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
			twinkleSpeed: 1.8 + Math.random() * 1.8,
		};
	}

	private spawnMiniFirework(): void {
		const palettes = this.isDark ? FIREWORK_PALETTES.dark : FIREWORK_PALETTES.light;
		const palette = palettes[Math.floor(Math.random() * palettes.length)];
		const sparkCount = 16 + Math.floor(Math.random() * 8);
		const maxR = 42 + Math.random() * 46;
		const sparks: FireworkSpark[] = [];

		for (let i = 0; i < sparkCount; i++) {
			const ang = (i / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
			sparks.push({
				ang,
				distMul: 0.78 + Math.random() * 0.34,
				color: palette[i % palette.length],
				size: 1.8 + Math.random() * 1.5,
			});
		}

		this.fireworks.push({
			x: this.vw * (0.12 + Math.random() * 0.76),
			y: this.vh * (0.12 + Math.random() * 0.44),
			age: 0,
			duration: 1.55 + Math.random() * 0.65,
			maxR,
			sparks,
		});
	}

	private updateAndDrawFireworks(dt: number): void {
		this.fireworkCooldown -= dt;
		if (this.fireworkCooldown <= 0 && this.fireworks.length < 4) {
			this.spawnMiniFirework();
			this.fireworkCooldown = 1.2 + Math.random() * 1.4;
		}

		const { ctx } = this;
		for (let i = this.fireworks.length - 1; i >= 0; i--) {
			const fw = this.fireworks[i];
			fw.age += dt;
			const progress = fw.age / fw.duration;
			if (progress >= 1) {
				this.fireworks.splice(i, 1);
				continue;
			}

			const easeOut = 1 - Math.pow(1 - progress, 3);
			const fade = progress < 0.2 ? (progress / 0.2) : (1 - (progress - 0.2) / 0.8);
			const fwAlpha = Math.max(0, Math.min(0.85, fade * 0.52));
			const gravityDrop = progress * progress * 24;

			ctx.save();
			for (const spark of fw.sparks) {
				const dist = fw.maxR * spark.distMul * easeOut;
				const sx = fw.x + Math.cos(spark.ang) * dist;
				const sy = fw.y + Math.sin(spark.ang) * dist + gravityDrop;
				const tailDist = Math.max(0, dist - 10 * (1 - progress));
				const tx = fw.x + Math.cos(spark.ang) * tailDist;
				const ty = fw.y + Math.sin(spark.ang) * tailDist + gravityDrop * 0.85;

				ctx.globalAlpha = fwAlpha * 0.55;
				ctx.strokeStyle = spark.color;
				ctx.lineWidth = spark.size * 0.75;
				ctx.lineCap = 'round';
				ctx.beginPath();
				ctx.moveTo(tx, ty);
				ctx.lineTo(sx, sy);
				ctx.stroke();

				ctx.globalAlpha = fwAlpha;
				ctx.fillStyle = spark.color;
				ctx.beginPath();
				ctx.arc(sx, sy, spark.size, 0, Math.PI * 2);
				ctx.fill();
			}
			ctx.restore();
		}
	}

	private rebuildParticles(): void {
		const count = computeSeasonalParticleCount(this.vw, this.vh, this.preset);
		const nextParticles: SeasonalParticle[] = [];
		for (let i = 0; i < count; i++) {
			nextParticles.push(this.createParticle(true));
		}
		nextParticles.sort((a, b) => a.depth - b.depth);
		this.particles = nextParticles;
		this.fireworks = [];
		this.fireworkCooldown = 0.4;
	}

	private handleResize(): void {
		const vw = this.canvas.offsetWidth || window.innerWidth;
		const vh = this.canvas.offsetHeight || window.innerHeight;
		const dpr = Math.min(window.devicePixelRatio || 1, 2);

		this.vw = vw;
		this.vh = vh;
		this.canvas.width = Math.round(vw * dpr);
		this.canvas.height = Math.round(vh * dpr);
		this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

		this.rebuildParticles();
	}

	private handleVisibilityChange(): void {
		if (this.disposed) return;

		if (window.document.visibilityState === 'hidden') {
			if (this.raf) {
				window.cancelAnimationFrame(this.raf);
				this.raf = 0;
			}
		} else if (!this.paused && !this.raf) {
			this.lastTimestamp = window.performance.now();
			this.raf = window.requestAnimationFrame(this.update);
		}
	}

	public setPaused(paused: boolean): void {
		if (this.disposed || this.paused === paused) return;
		this.paused = paused;
		this.canvas.style.opacity = paused ? '0' : '1';

		if (paused) {
			if (this.raf) {
				window.cancelAnimationFrame(this.raf);
				this.raf = 0;
			}
		} else if (!this.raf && window.document.visibilityState !== 'hidden') {
			this.lastTimestamp = window.performance.now();
			this.raf = window.requestAnimationFrame(this.update);
		}
	}

	public setDarkMode(isDark: boolean): void {
		this.isDark = isDark;
	}

	public render(): this {
		if (this.disposed) return this;

		this.handleResize();
		this.lastTimestamp = window.performance.now();

		if (this.raf) {
			window.cancelAnimationFrame(this.raf);
			this.raf = 0;
		}
		if (window.document.visibilityState !== 'hidden' && !this.paused) {
			this.raf = window.requestAnimationFrame(this.update);
		}

		return this;
	}

	public dispose(): void {
		if (this.disposed) return;
		this.disposed = true;

		if (this.raf) {
			window.cancelAnimationFrame(this.raf);
			this.raf = 0;
		}
		window.removeEventListener('resize', this.handleResize);
		window.document.removeEventListener('visibilitychange', this.handleVisibilityChange);
		this.canvas.remove();
	}

	private update(timestamp: number): void {
		if (this.disposed) return;

		const dt = Math.max(0, Math.min((timestamp - this.lastTimestamp) / 1000, 0.05));
		this.lastTimestamp = timestamp;
		this.elapsed += dt;

		if (Math.random() < 0.006) {
			this.wind.target = (Math.random() * 2 - 1) * 18;
		}
		this.wind.current += (this.wind.target - this.wind.current) * dt * 0.45;

		const { ctx, vw, vh } = this;
		ctx.clearRect(0, 0, vw, vh);

		if (this.preset.fireworks) {
			this.updateAndDrawFireworks(dt);
		}

		const spriteSet = this.getActiveSprites();
		const speedScale = SEASONAL_EFFECT_TUNING.speedScale;

		for (const particle of this.particles) {
			const motif = particle.motif;

			if (motif.motion === 'rain') {
				particle.x += particle.vx * dt * speedScale;
				particle.y += particle.vy * dt * speedScale;
			} else if (motif.motion === 'breeze') {
				const bobVy = Math.sin(this.elapsed * particle.swayFreq * 1.4 + particle.swayPhase) * particle.swayAmp;
				particle.x += (particle.vx + Math.abs(this.wind.current) * 0.4) * dt * speedScale;
				particle.y += (particle.vy + bobVy) * dt * speedScale;
				particle.angle = Math.sin(this.elapsed * particle.swayFreq + particle.swayPhase) * 0.16;
			} else if (motif.motion === 'shoot') {
				particle.x += particle.vx * dt * speedScale;
				particle.y += particle.vy * dt * speedScale;
			} else {
				const swayVx = Math.cos(this.elapsed * particle.swayFreq + particle.swayPhase) * particle.swayAmp;
				particle.x += (this.wind.current * particle.depth + swayVx) * dt * speedScale;
				particle.y += particle.vy * dt * speedScale;
				particle.angle += particle.spin * dt * speedScale;
			}

			const margin = particle.size + 28;
			if (motif.motion === 'rise') {
				if (particle.y < -margin) {
					particle.y = vh + margin;
					particle.x = Math.random() * (vw + 80) - 40;
				}
			} else if (motif.motion === 'breeze' || motif.motion === 'shoot') {
				if (particle.x > vw + margin || particle.y > vh + margin || particle.y < -margin) {
					particle.x = -margin;
					particle.y = motif.motion === 'shoot' ? Math.random() * vh * 0.55 : Math.random() * vh;
				}
			} else if (particle.y > vh + margin) {
				particle.y = -margin;
				particle.x = Math.random() * (vw + 80) - 40;
			}

			if (motif.motion !== 'breeze' && motif.motion !== 'shoot') {
				if (particle.x > vw + margin) {
					particle.x = -margin;
				} else if (particle.x < -margin) {
					particle.x = vw + margin;
				}
			}

			let alpha = particle.alpha;
			let scalePulse = 1;
			if (motif.twinkle) {
				const wave = 0.5 + 0.5 * Math.sin(this.elapsed * particle.twinkleSpeed + particle.twinklePhase);
				const boost = this.preset.special ? 0.28 : 0.18;
				alpha *= (1 - boost) + boost * 1.45 * wave;
				scalePulse = 0.94 + 0.12 * wave;
			}
			alpha = Math.max(0.05, Math.min(0.95, alpha));

			const sprite = spriteSet.get(motif.id);
			if (sprite == null) continue;
			const drawSize = particle.size * scalePulse;

			ctx.save();
			ctx.globalAlpha = alpha;
			ctx.translate(particle.x, particle.y);
			ctx.rotate(particle.angle);
			ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
			ctx.restore();
		}

		this.raf = window.requestAnimationFrame(this.update);
	}
}
