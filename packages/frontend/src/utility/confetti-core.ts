/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

export const CONFETTI_PREVIEW_QUERY_PARAM = 'confetti';
export const DEFAULT_CONFETTI_DURATION_MS = 9000;
export const CONFETTI_MAX_DT_SECONDS = 0.05;

export type ConfettiPreviewMode = 'confetti' | 'updated';
export type ConfettiShape = 'rect' | 'ribbon' | 'metallic';
export type ConfettiBurstKind = 'cracker-left' | 'cracker-right' | 'radial';

export type ConfettiViewportTuning = {
	readonly densityScale: number;
	readonly maxParticles: number;
	readonly maxDpr: number;
	readonly sizeScale: number;
	readonly speedScale: number;
};

export type ConfettiBurstEvent = {
	readonly delayMs: number;
	readonly kind: ConfettiBurstKind;
	readonly xRatio: number;
	readonly yRatio: number;
	readonly count: number;
	readonly power: number;
};

export type ConfettiParticle = {
	x: number;
	y: number;
	vx: number;
	vy: number;
	w: number;
	h: number;
	color: string;
	accentColor: string;
	shape: ConfettiShape;
	rot: number;
	vrot: number;
	flip: number;
	vflip: number;
	swayPhase: number;
	swayFreq: number;
	swayAmp: number;
	gravity: number;
	terminalVy: number;
	drag: number;
	life: number;
	age: number;
	curlAmp: number;
	curlFreq: number;
};

export const CONFETTI_BASE_PALETTE: readonly string[] = [
	'#f43f5e',
	'#f59e0b',
	'#0ea5e9',
	'#10b981',
	'#a855f7',
	'#fb7185',
	'#facc15',
	'#f97316',
];

const METALLIC_PALETTE: readonly { readonly base: string; readonly highlight: string }[] = [
	{ base: '#f59e0b', highlight: '#fef08a' },
	{ base: '#eab308', highlight: '#fef9c3' },
	{ base: '#94a3b8', highlight: '#f8fafc' },
	{ base: '#cbd5e1', highlight: '#ffffff' },
];

const PREVIEW_TRUTHY_VALUES = new Set(['1', 'true', 'yes']);

export function parseConfettiPreviewQuery(
	search: string | URLSearchParams | null | undefined,
): ConfettiPreviewMode | null {
	if (search == null) return null;

	const params = typeof search === 'string' ? new URLSearchParams(search) : search;
	const raw = params.get(CONFETTI_PREVIEW_QUERY_PARAM);
	if (raw == null) return null;

	const normalized = raw.trim().toLowerCase();
	if (PREVIEW_TRUTHY_VALUES.has(normalized)) {
		return 'confetti';
	}
	if (normalized === 'updated') {
		return 'updated';
	}

	return null;
}

export function computeConfettiViewportTuning(width: number, height: number): ConfettiViewportTuning {
	const safeW = Math.max(1, width);
	const safeH = Math.max(1, height);
	const minDim = Math.min(safeW, safeH);

	if (safeW < 640) {
		return {
			densityScale: 0.62,
			maxParticles: 1520,
			maxDpr: 1.5,
			sizeScale: 0.92,
			speedScale: 0.84,
		};
	}

	if (safeW < 1024 || minDim < 620) {
		return {
			densityScale: 0.8,
			maxParticles: 2160,
			maxDpr: 1.75,
			sizeScale: 0.98,
			speedScale: 0.93,
		};
	}

	return {
		densityScale: 1.0,
		maxParticles: 2800,
		maxDpr: 2,
		sizeScale: 1.05,
		speedScale: 1.0,
	};
}

export function buildCelebrationSchedule(
	durationMs: number = DEFAULT_CONFETTI_DURATION_MS,
	random: () => number = Math.random,
): ConfettiBurstEvent[] {
	const safeDuration = Math.max(1200, Math.round(durationMs));
	const events: ConfettiBurstEvent[] = [];

	// Opening dual-side mega crackers (exceeds media-effect vivid burst right from t=0)
	events.push(
		{ delayMs: 0, kind: 'cracker-left', xRatio: 0.03, yRatio: 0.84, count: 192, power: 1.18 },
		{ delayMs: 0, kind: 'cracker-right', xRatio: 0.97, yRatio: 0.84, count: 192, power: 1.18 },
		{ delayMs: 180, kind: 'cracker-left', xRatio: 0.02, yRatio: 0.56, count: 112, power: 1.04 },
		{ delayMs: 180, kind: 'cracker-right', xRatio: 0.98, yRatio: 0.56, count: 112, power: 1.04 },
	);

	// Aria-inspired multi-point staggered radial explosions (12 emitters x 2 waves)
	const emitterCount = 12;
	const firstWaveSpanMs = Math.max(800, safeDuration * 0.48);
	const secondWaveBaseOffsetMs = Math.min(1100, safeDuration * 0.14);

	for (let i = 0; i < emitterCount; i++) {
		const sideSign = (i % 2 === 0 ? -1 : 1) * (random() < 0.85 ? 1 : -1);
		const sideOffset = 0.16 + random() * 0.28;
		const xRatio = Math.max(0.08, Math.min(0.92, 0.5 + sideSign * sideOffset));
		const yRatio = 0.09 + Math.pow(random(), 1.45) * 0.72;

		let firstDelayMs: number;
		if (i === 0) {
			firstDelayMs = Math.min(340, safeDuration * 0.1);
		} else if (i === emitterCount - 1) {
			firstDelayMs = Math.round(firstWaveSpanMs);
		} else {
			const skewed = Math.min(random(), random());
			firstDelayMs = Math.round(360 + skewed * (firstWaveSpanMs - 360));
		}

		const countWave1 = 96 + Math.round(random() * 28);
		events.push({
			delayMs: firstDelayMs,
			kind: 'radial',
			xRatio,
			yRatio,
			count: countWave1,
			power: 0.96 + random() * 0.26,
		});

		const secondDelayMs = Math.round(firstDelayMs * 1.82 + secondWaveBaseOffsetMs);
		if (secondDelayMs <= safeDuration - 120) {
			const countWave2 = 88 + Math.round(random() * 28);
			events.push({
				delayMs: secondDelayMs,
				kind: 'radial',
				xRatio: Math.max(0.08, Math.min(0.92, xRatio + (random() - 0.5) * 0.1)),
				yRatio: Math.max(0.08, Math.min(0.84, yRatio + (random() - 0.5) * 0.1)),
				count: countWave2,
				power: 0.94 + random() * 0.26,
			});
		}
	}

	// Mid-show & grand-finale cracker volleys
	if (safeDuration >= 4000) {
		const midMs = Math.round(safeDuration * 0.48);
		events.push(
			{ delayMs: midMs, kind: 'cracker-left', xRatio: 0.03, yRatio: 0.78, count: 144, power: 1.12 },
			{ delayMs: midMs, kind: 'cracker-right', xRatio: 0.97, yRatio: 0.78, count: 144, power: 1.12 },
		);
	}

	const finaleMs = Math.max(600, safeDuration - 480);
	events.push(
		{ delayMs: finaleMs, kind: 'cracker-left', xRatio: 0.03, yRatio: 0.86, count: 176, power: 1.2 },
		{ delayMs: finaleMs, kind: 'cracker-right', xRatio: 0.97, yRatio: 0.86, count: 176, power: 1.2 },
		{ delayMs: Math.min(safeDuration, finaleMs + 220), kind: 'radial', xRatio: 0.5, yRatio: 0.28, count: 156, power: 1.16 },
	);

	events.sort((a, b) => a.delayMs - b.delayMs);
	return events;
}

function pickShape(random: () => number): ConfettiShape {
	const roll = random();
	if (roll < 0.64) return 'rect';
	if (roll < 0.86) return 'ribbon';
	return 'metallic';
}

function pickColors(
	shape: ConfettiShape,
	index: number,
	random: () => number,
): { color: string; accentColor: string } {
	if (shape === 'metallic') {
		const item = METALLIC_PALETTE[(index + Math.floor(random() * METALLIC_PALETTE.length)) % METALLIC_PALETTE.length];
		return { color: item.base, accentColor: item.highlight };
	}
	const color = CONFETTI_BASE_PALETTE[(index + Math.floor(random() * CONFETTI_BASE_PALETTE.length)) % CONFETTI_BASE_PALETTE.length];
	return { color, accentColor: 'rgba(255, 255, 255, 0.35)' };
}

function createDimensions(
	shape: ConfettiShape,
	sizeScale: number,
	random: () => number,
): { w: number; h: number } {
	if (shape === 'ribbon') {
		return {
			w: (18 + random() * 14) * sizeScale,
			h: (3.6 + random() * 2.4) * sizeScale,
		};
	}
	if (shape === 'metallic') {
		return {
			w: (8.5 + random() * 7.5) * sizeScale,
			h: (5.5 + random() * 5.5) * sizeScale,
		};
	}
	return {
		w: (9 + random() * 8.5) * sizeScale,
		h: (5.2 + random() * 5.6) * sizeScale,
	};
}

export function spawnBurstParticles(
	particles: ConfettiParticle[],
	event: ConfettiBurstEvent,
	width: number,
	height: number,
	tuning: ConfettiViewportTuning,
	random: () => number = Math.random,
): number {
	const available = Math.max(0, tuning.maxParticles - particles.length);
	if (available === 0) return 0;

	const targetCount = Math.max(8, Math.round(event.count * tuning.densityScale));
	const spawnCount = Math.min(targetCount, available);
	const originX = width * event.xRatio;
	const originY = height * event.yRatio;
	const viewportScale = Math.max(0.72, Math.min(1.32, Math.hypot(width, height) / 1450));

	for (let i = 0; i < spawnCount; i++) {
		const shape = pickShape(random);
		const { color, accentColor } = pickColors(shape, i, random);
		const { w, h } = createDimensions(shape, tuning.sizeScale, random);

		let angle: number;
		let speed: number;
		let px = originX;
		let py = originY;

		if (event.kind === 'cracker-left') {
			angle = -Math.PI * 0.34 + (random() - 0.5) * 0.72;
			speed = (480 + random() * 640) * event.power * tuning.speedScale * viewportScale;
			py += (random() - 0.5) * height * 0.08;
		} else if (event.kind === 'cracker-right') {
			angle = -Math.PI * 0.66 + (random() - 0.5) * 0.72;
			speed = (480 + random() * 640) * event.power * tuning.speedScale * viewportScale;
			py += (random() - 0.5) * height * 0.08;
		} else {
			angle = random() * Math.PI * 2;
			speed = (240 + random() * 580) * event.power * tuning.speedScale * viewportScale;
			px += (random() - 0.5) * 18;
			py += (random() - 0.5) * 18;
		}

		const vyBoost = event.kind === 'radial' ? -130 * tuning.speedScale : 0;

		particles.push({
			x: px,
			y: py,
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed + vyBoost,
			w,
			h,
			color,
			accentColor,
			shape,
			rot: random() * Math.PI * 2,
			vrot: (random() - 0.5) * (shape === 'ribbon' ? 8.5 : 12),
			flip: random() * Math.PI * 2,
			vflip: (shape === 'metallic' ? 8.5 : 6.2) + random() * 7.5,
			swayPhase: random() * Math.PI * 2,
			swayFreq: 2.2 + random() * 2.6,
			swayAmp: 26 + random() * 44,
			gravity: (shape === 'ribbon' ? 245 : 310) + random() * 90,
			terminalVy: (shape === 'ribbon' ? 125 : 155) + random() * 65,
			drag: shape === 'ribbon' ? 0.22 : 0.27,
			life: 2.7 + random() * 1.8,
			age: 0,
			curlAmp: shape === 'ribbon' ? 1.8 + random() * 2.4 : 0,
			curlFreq: 1.6 + random() * 1.4,
		});
	}

	return spawnCount;
}

export function spawnShowerParticles(
	particles: ConfettiParticle[],
	count: number,
	width: number,
	tuning: ConfettiViewportTuning,
	random: () => number = Math.random,
): number {
	const available = Math.max(0, tuning.maxParticles - particles.length);
	if (available === 0) return 0;

	const targetCount = Math.max(1, Math.round(count * tuning.densityScale));
	const spawnCount = Math.min(targetCount, available);

	for (let i = 0; i < spawnCount; i++) {
		const shape = pickShape(random);
		const { color, accentColor } = pickColors(shape, i, random);
		const { w, h } = createDimensions(shape, tuning.sizeScale, random);

		particles.push({
			x: random() * width,
			y: -14 - random() * 26,
			vx: (random() - 0.5) * 65,
			vy: (65 + random() * 90) * tuning.speedScale,
			w,
			h,
			color,
			accentColor,
			shape,
			rot: random() * Math.PI * 2,
			vrot: (random() - 0.5) * 5.2,
			flip: random() * Math.PI * 2,
			vflip: 4.5 + random() * 6.5,
			swayPhase: random() * Math.PI * 2,
			swayFreq: 1.9 + random() * 2.2,
			swayAmp: 32 + random() * 44,
			gravity: 110 + random() * 55,
			terminalVy: (115 + random() * 70) * tuning.speedScale,
			drag: 0.52,
			life: 3.4 + random() * 2.0,
			age: 0,
			curlAmp: shape === 'ribbon' ? 1.8 + random() * 2.2 : 0,
			curlFreq: 1.5 + random() * 1.2,
		});
	}

	return spawnCount;
}

export function stepConfettiParticles(
	particles: ConfettiParticle[],
	dtSeconds: number,
	width: number,
	height: number,
): void {
	const dt = Math.max(0, Math.min(CONFETTI_MAX_DT_SECONDS, dtSeconds));
	if (dt === 0) return;

	for (let i = particles.length - 1; i >= 0; i--) {
		const p = particles[i];
		p.age += dt;
		if (p.age >= p.life) {
			particles.splice(i, 1);
			continue;
		}

		const dragFactor = Math.pow(p.drag, dt);
		p.vx *= dragFactor;

		if (p.vy < p.terminalVy) {
			p.vy = Math.min(p.terminalVy, p.vy + p.gravity * dt);
		} else {
			p.vy = p.terminalVy + (p.vy - p.terminalVy) * Math.pow(0.28, dt);
		}

		const sway = Math.sin(p.age * p.swayFreq + p.swayPhase) * p.swayAmp;
		p.x += (p.vx + sway) * dt;
		p.y += p.vy * dt;
		p.rot += p.vrot * dt;
		p.flip += p.vflip * dt;

		if (p.y > height + 48 || p.x < -80 || p.x > width + 80) {
			particles.splice(i, 1);
		}
	}
}

export function drawConfettiParticles(
	ctx: CanvasRenderingContext2D,
	particles: readonly ConfettiParticle[],
	width: number,
	height: number,
): void {
	ctx.clearRect(0, 0, width, height);
	if (particles.length === 0) return;

	ctx.save();
	for (let i = 0; i < particles.length; i++) {
		const p = particles[i];
		const prog = p.age / p.life;
		const fadeAlpha = prog > 0.74 ? Math.max(0, 1 - (prog - 0.74) / 0.26) : 1;
		const alpha = fadeAlpha * 0.94;
		if (alpha <= 0.01) continue;

		const cosFlip = Math.cos(p.flip);
		const scaleY = Math.abs(cosFlip) < 0.08 ? (cosFlip < 0 ? -0.08 : 0.08) : cosFlip;

		ctx.save();
		ctx.globalAlpha = alpha;
		ctx.translate(p.x, p.y);
		ctx.rotate(p.rot);
		ctx.scale(1, scaleY);

		if (p.shape === 'ribbon') {
			const halfW = p.w / 2;
			const halfH = p.h / 2;
			const wave = Math.sin(p.age * p.curlFreq * Math.PI + p.swayPhase) * p.curlAmp;

			ctx.beginPath();
			ctx.moveTo(-halfW, -halfH);
			ctx.quadraticCurveTo(0, -halfH - wave, halfW, -halfH + wave * 0.5);
			ctx.lineTo(halfW, halfH + wave * 0.5);
			ctx.quadraticCurveTo(0, halfH - wave, -halfW, halfH);
			ctx.closePath();

			ctx.fillStyle = p.color;
			ctx.fill();
			ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
			ctx.lineWidth = 0.75;
			ctx.stroke();
		} else if (p.shape === 'metallic') {
			const halfW = p.w / 2;
			const halfH = p.h / 2;
			const glint = Math.pow(Math.max(0, Math.abs(cosFlip)), 4);

			ctx.fillStyle = p.color;
			ctx.fillRect(-halfW, -halfH, p.w, p.h);

			if (glint > 0.2) {
				ctx.fillStyle = p.accentColor;
				ctx.globalAlpha = alpha * Math.min(0.95, glint);
				ctx.fillRect(-halfW, -halfH, p.w, p.h);
				ctx.globalAlpha = alpha;
			}

			ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
			ctx.lineWidth = 0.8;
			ctx.strokeRect(-halfW, -halfH, p.w, p.h);
		} else {
			const halfW = p.w / 2;
			const halfH = p.h / 2;
			ctx.fillStyle = p.color;
			ctx.fillRect(-halfW, -halfH, p.w, p.h);
			ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
			ctx.lineWidth = 0.8;
			ctx.strokeRect(-halfW, -halfH, p.w, p.h);
		}

		ctx.restore();
	}
	ctx.restore();
}
