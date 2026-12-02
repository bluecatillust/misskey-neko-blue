/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

export type ChristmasMotifId =
	| 'snowflake'
	| 'star'
	| 'ornament'
	| 'holly'
	| 'bell'
	| 'santaHat'
	| 'bluePaw';

export type ChristmasMotifSpec = {
	readonly id: ChristmasMotifId;
	readonly normalWeight: number;
	readonly eveWeight: number;
	readonly sizeScale: number;
	readonly spinScale: number;
	readonly twinkle: boolean;
};

export const CHRISTMAS_EFFECT_TUNING = {
	densityScale: 2.0,
	sizeScale: 1.0,
	opacityScale: 0.6,
	speedScale: 1.5,
	referenceViewportArea: 1440 * 900,
	normalBaseCount: 42,
	eveBaseCount: 54,
	normalMinCount: 24,
	normalMaxCount: 140,
	eveMinCount: 30,
	eveMaxCount: 180,
} as const;

export const CHRISTMAS_MOTIFS: readonly ChristmasMotifSpec[] = [
	{ id: 'snowflake', normalWeight: 42, eveWeight: 28, sizeScale: 0.92, spinScale: 0.55, twinkle: false },
	{ id: 'star', normalWeight: 23, eveWeight: 24, sizeScale: 0.88, spinScale: 0.7, twinkle: true },
	{ id: 'ornament', normalWeight: 11, eveWeight: 14, sizeScale: 1.05, spinScale: 0.35, twinkle: false },
	{ id: 'holly', normalWeight: 10, eveWeight: 12, sizeScale: 1.12, spinScale: 0.65, twinkle: false },
	{ id: 'bell', normalWeight: 9, eveWeight: 12, sizeScale: 1.08, spinScale: 0.45, twinkle: false },
	{ id: 'santaHat', normalWeight: 2.5, eveWeight: 5, sizeScale: 1.18, spinScale: 0.45, twinkle: false },
	{ id: 'bluePaw', normalWeight: 2.5, eveWeight: 5, sizeScale: 1.12, spinScale: 0.5, twinkle: true },
];

export type WeightedChristmasMotif = {
	readonly motif: ChristmasMotifSpec;
	readonly weight: number;
};

export function getChristmasMotifWeights(eve: boolean): WeightedChristmasMotif[] {
	return CHRISTMAS_MOTIFS.map((motif) => ({
		motif,
		weight: eve ? motif.eveWeight : motif.normalWeight,
	}));
}

export function pickWeightedMotif(
	weighted: readonly WeightedChristmasMotif[],
	randomValue: number = Math.random(),
): ChristmasMotifSpec {
	const total = weighted.reduce((sum, item) => sum + item.weight, 0);
	let threshold = Math.max(0, Math.min(1, randomValue)) * total;
	for (const item of weighted) {
		threshold -= item.weight;
		if (threshold <= 0) return item.motif;
	}
	return weighted[weighted.length - 1].motif;
}

export function computeChristmasParticleCount(vw: number, vh: number, eve: boolean): number {
	const safeWidth = Math.max(1, vw);
	const safeHeight = Math.max(1, vh);
	const baseCount = eve
		? CHRISTMAS_EFFECT_TUNING.eveBaseCount
		: CHRISTMAS_EFFECT_TUNING.normalBaseCount;
	const minCount = eve
		? CHRISTMAS_EFFECT_TUNING.eveMinCount
		: CHRISTMAS_EFFECT_TUNING.normalMinCount;
	const maxCount = eve
		? CHRISTMAS_EFFECT_TUNING.eveMaxCount
		: CHRISTMAS_EFFECT_TUNING.normalMaxCount;

	const areaRatio = (safeWidth * safeHeight) / CHRISTMAS_EFFECT_TUNING.referenceViewportArea;
	const scaled = areaRatio * baseCount * CHRISTMAS_EFFECT_TUNING.densityScale;

	return Math.max(minCount, Math.min(maxCount, Math.round(scaled)));
}

const SPRITE_SIZE = 128;

type ChristmasParticle = {
	motif: ChristmasMotifSpec;
	depth: number;
	x: number;
	y: number;
	size: number;
	alpha: number;
	vy: number;
	swayAmp: number;
	swayFreq: number;
	swayPhase: number;
	angle: number;
	spin: number;
	twinklePhase: number;
	twinkleSpeed: number;
};

type SpriteMap = Record<ChristmasMotifId, HTMLCanvasElement>;

function drawRoundRect(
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

function drawSnowflake(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	const armLen = 44;
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';

	if (isDark) {
		ctx.shadowColor = 'rgba(155, 215, 255, 0.7)';
		ctx.shadowBlur = 8;
		ctx.strokeStyle = '#eef7ff';
		ctx.fillStyle = '#ffffff';
	} else {
		ctx.shadowColor = 'rgba(255, 255, 255, 0.9)';
		ctx.shadowBlur = 4;
		ctx.strokeStyle = '#6fb0e3';
		ctx.fillStyle = '#92c9f2';
	}

	for (let i = 0; i < 6; i++) {
		ctx.save();
		ctx.rotate((i * Math.PI) / 3);

		ctx.lineWidth = 4.2;
		ctx.beginPath();
		ctx.moveTo(0, 0);
		ctx.lineTo(0, -armLen);
		ctx.stroke();

		ctx.lineWidth = 3.2;
		ctx.beginPath();
		ctx.moveTo(0, -19);
		ctx.lineTo(-10, -29);
		ctx.moveTo(0, -19);
		ctx.lineTo(10, -29);
		ctx.stroke();

		ctx.lineWidth = 2.6;
		ctx.beginPath();
		ctx.moveTo(0, -32);
		ctx.lineTo(-7, -39);
		ctx.moveTo(0, -32);
		ctx.lineTo(7, -39);
		ctx.stroke();

		ctx.beginPath();
		ctx.arc(0, -armLen - 1, 2.5, 0, Math.PI * 2);
		ctx.fill();

		ctx.restore();
	}

	ctx.shadowBlur = 0;
	ctx.beginPath();
	for (let i = 0; i < 6; i++) {
		const angle = (i * Math.PI) / 3;
		const px = Math.cos(angle) * 8;
		const py = Math.sin(angle) * 8;
		if (i === 0) ctx.moveTo(px, py);
		else ctx.lineTo(px, py);
	}
	ctx.closePath();
	ctx.fillStyle = isDark ? 'rgba(225, 245, 255, 0.9)' : 'rgba(130, 192, 238, 0.85)';
	ctx.fill();
}

function drawStar(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	const outerR = 42;
	const innerR = 18.5;
	const points = 5;

	ctx.beginPath();
	for (let i = 0; i < points * 2; i++) {
		const radius = i % 2 === 0 ? outerR : innerR;
		const angle = (i * Math.PI) / points - Math.PI / 2;
		const px = Math.cos(angle) * radius;
		const py = Math.sin(angle) * radius;
		if (i === 0) ctx.moveTo(px, py);
		else ctx.lineTo(px, py);
	}
	ctx.closePath();

	const grad = ctx.createRadialGradient(-6, -8, 4, 0, 0, outerR);
	if (isDark) {
		grad.addColorStop(0, '#fff9d6');
		grad.addColorStop(0.55, '#ffd966');
		grad.addColorStop(1, '#efa920');
		ctx.shadowColor = 'rgba(255, 214, 92, 0.65)';
		ctx.shadowBlur = 10;
	} else {
		grad.addColorStop(0, '#fff1a6');
		grad.addColorStop(0.55, '#f0b429');
		grad.addColorStop(1, '#cf860c');
		ctx.shadowColor = 'rgba(204, 134, 12, 0.25)';
		ctx.shadowBlur = 4;
	}

	ctx.lineJoin = 'round';
	ctx.lineWidth = 5;
	ctx.strokeStyle = isDark ? '#f6ba33' : '#c6820e';
	ctx.stroke();
	ctx.fillStyle = grad;
	ctx.fill();

	ctx.shadowBlur = 0;
	ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
	ctx.beginPath();
	ctx.arc(-6, -8, 5, 0, Math.PI * 2);
	ctx.fill();
}

function drawOrnament(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.strokeStyle = isDark ? '#ffe07d' : '#c98d1a';
	ctx.lineWidth = 3.6;
	ctx.beginPath();
	ctx.arc(0, -45, 7, 0, Math.PI * 2);
	ctx.stroke();

	ctx.fillStyle = isDark ? '#ffd966' : '#d99c21';
	drawRoundRect(ctx, -11, -39, 22, 12, 4);
	ctx.fill();
	ctx.strokeStyle = isDark ? '#b87d14' : '#9e690c';
	ctx.lineWidth = 1.8;
	ctx.stroke();

	const cy = 8;
	const radius = 38;
	const grad = ctx.createRadialGradient(-13, cy - 14, 5, 0, cy, radius);
	if (isDark) {
		grad.addColorStop(0, '#ff8594');
		grad.addColorStop(0.45, '#eb3952');
		grad.addColorStop(1, '#a8142b');
		ctx.shadowColor = 'rgba(255, 80, 105, 0.45)';
		ctx.shadowBlur = 9;
	} else {
		grad.addColorStop(0, '#ff6b7d');
		grad.addColorStop(0.48, '#d92b43');
		grad.addColorStop(1, '#991327');
		ctx.shadowColor = 'rgba(153, 19, 39, 0.2)';
		ctx.shadowBlur = 4;
	}

	ctx.beginPath();
	ctx.arc(0, cy, radius, 0, Math.PI * 2);
	ctx.fillStyle = grad;
	ctx.fill();
	ctx.shadowBlur = 0;

	ctx.save();
	ctx.beginPath();
	ctx.arc(0, cy, radius - 1, 0, Math.PI * 2);
	ctx.clip();

	ctx.strokeStyle = isDark ? 'rgba(255, 227, 130, 0.85)' : 'rgba(255, 222, 118, 0.9)';
	ctx.lineWidth = 4.5;
	ctx.beginPath();
	ctx.moveTo(-42, cy + 4);
	ctx.quadraticCurveTo(0, cy + 16, 42, cy + 4);
	ctx.stroke();

	ctx.fillStyle = isDark ? '#fff0a8' : '#ffe484';
	for (const dx of [-20, 0, 20]) {
		const dy = cy + (dx === 0 ? 10 : 8);
		ctx.beginPath();
		ctx.moveTo(dx, dy - 5);
		ctx.lineTo(dx + 4, dy);
		ctx.lineTo(dx, dy + 5);
		ctx.lineTo(dx - 4, dy);
		ctx.closePath();
		ctx.fill();
	}

	ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
	ctx.beginPath();
	ctx.ellipse(-14, cy - 13, 11, 6.5, -0.65, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function drawHolly(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	function drawLeaf(rotDeg: number): void {
		ctx.save();
		ctx.rotate((rotDeg * Math.PI) / 180);

		const grad = ctx.createLinearGradient(0, 0, 0, 48);
		if (isDark) {
			grad.addColorStop(0, '#5be095');
			grad.addColorStop(1, '#1d8a4e');
		} else {
			grad.addColorStop(0, '#36b56e');
			grad.addColorStop(1, '#18703f');
		}

		ctx.beginPath();
		ctx.moveTo(0, 0);
		ctx.quadraticCurveTo(16, 4, 20, 14);
		ctx.quadraticCurveTo(13, 21, 21, 30);
		ctx.quadraticCurveTo(10, 35, 0, 48);
		ctx.quadraticCurveTo(-10, 35, -21, 30);
		ctx.quadraticCurveTo(-13, 21, -20, 14);
		ctx.quadraticCurveTo(-16, 4, 0, 0);
		ctx.closePath();

		ctx.fillStyle = grad;
		ctx.fill();
		ctx.strokeStyle = isDark ? 'rgba(180, 255, 212, 0.4)' : '#125932';
		ctx.lineWidth = 2;
		ctx.stroke();

		ctx.strokeStyle = isDark ? 'rgba(215, 255, 232, 0.65)' : 'rgba(205, 250, 222, 0.6)';
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(0, 4);
		ctx.lineTo(0, 41);
		ctx.stroke();

		ctx.restore();
	}

	ctx.save();
	ctx.translate(0, -14);
	drawLeaf(-42);
	drawLeaf(42);

	const berries = [
		{ x: -10, y: -3 },
		{ x: 10, y: -3 },
		{ x: 0, y: 8 },
	];
	for (const berry of berries) {
		const grad = ctx.createRadialGradient(berry.x - 3, berry.y - 3, 1.5, berry.x, berry.y, 10);
		grad.addColorStop(0, isDark ? '#ff8f9c' : '#ff6b7c');
		grad.addColorStop(0.5, isDark ? '#f0324b' : '#d6223a');
		grad.addColorStop(1, '#941124');
		ctx.beginPath();
		ctx.arc(berry.x, berry.y, 9.5, 0, Math.PI * 2);
		ctx.fillStyle = grad;
		ctx.fill();

		ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
		ctx.beginPath();
		ctx.arc(berry.x - 3, berry.y - 3, 2.6, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
}

function drawBell(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(-0.18);

	ctx.fillStyle = isDark ? '#e69f1a' : '#a86b07';
	ctx.beginPath();
	ctx.arc(0, 31, 8.5, 0, Math.PI * 2);
	ctx.fill();

	const grad = ctx.createLinearGradient(-34, -20, 34, 24);
	if (isDark) {
		grad.addColorStop(0, '#fff2a6');
		grad.addColorStop(0.42, '#ffd452');
		grad.addColorStop(1, '#cc890e');
		ctx.shadowColor = 'rgba(255, 212, 82, 0.45)';
		ctx.shadowBlur = 8;
	} else {
		grad.addColorStop(0, '#ffe885');
		grad.addColorStop(0.45, '#e8ab1c');
		grad.addColorStop(1, '#b07208');
		ctx.shadowColor = 'rgba(176, 114, 8, 0.2)';
		ctx.shadowBlur = 4;
	}

	ctx.beginPath();
	ctx.moveTo(0, -32);
	ctx.bezierCurveTo(22, -32, 24, -4, 34, 22);
	ctx.quadraticCurveTo(36, 28, 28, 29);
	ctx.quadraticCurveTo(0, 34, -28, 29);
	ctx.quadraticCurveTo(-36, 28, -34, 22);
	ctx.bezierCurveTo(-24, -4, -22, -32, 0, -32);
	ctx.closePath();

	ctx.fillStyle = grad;
	ctx.fill();
	ctx.shadowBlur = 0;
	ctx.strokeStyle = isDark ? 'rgba(255, 246, 195, 0.5)' : '#9e6708';
	ctx.lineWidth = 2;
	ctx.stroke();

	ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
	ctx.lineWidth = 4.5;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(-12, -16);
	ctx.quadraticCurveTo(-18, 2, -22, 16);
	ctx.stroke();

	const bowColor = isDark ? '#ff5268' : '#db2740';
	const bowEdge = isDark ? '#c41f35' : '#9c1528';
	ctx.fillStyle = bowColor;
	ctx.strokeStyle = bowEdge;
	ctx.lineWidth = 1.8;

	ctx.beginPath();
	ctx.ellipse(-13, -32, 12, 7.5, -0.3, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();

	ctx.beginPath();
	ctx.ellipse(13, -32, 12, 7.5, 0.3, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();

	ctx.beginPath();
	ctx.arc(0, -31, 6, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();

	ctx.restore();
}

function drawSantaHat(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.translate(-2, 4);

	const hatGrad = ctx.createLinearGradient(-32, -36, 30, 22);
	if (isDark) {
		hatGrad.addColorStop(0, '#ff6e80');
		hatGrad.addColorStop(0.5, '#e82c45');
		hatGrad.addColorStop(1, '#a61428');
		ctx.shadowColor = 'rgba(255, 92, 114, 0.4)';
		ctx.shadowBlur = 8;
	} else {
		hatGrad.addColorStop(0, '#f24b60');
		hatGrad.addColorStop(0.55, '#d42038');
		hatGrad.addColorStop(1, '#991124');
		ctx.shadowColor = 'rgba(153, 17, 36, 0.18)';
		ctx.shadowBlur = 4;
	}

	ctx.beginPath();
	ctx.moveTo(-34, 18);
	ctx.bezierCurveTo(-30, -18, -6, -42, 16, -34);
	ctx.bezierCurveTo(32, -28, 38, -14, 41, -4);
	ctx.bezierCurveTo(30, -14, 18, -12, 15, -4);
	ctx.bezierCurveTo(22, 4, 26, 12, 27, 18);
	ctx.closePath();
	ctx.fillStyle = hatGrad;
	ctx.fill();
	ctx.shadowBlur = 0;

	ctx.strokeStyle = 'rgba(255, 215, 220, 0.35)';
	ctx.lineWidth = 4;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(-21, 5);
	ctx.quadraticCurveTo(-12, -22, 8, -26);
	ctx.stroke();

	const furFill = isDark ? '#f8fbff' : '#ffffff';
	const furStroke = isDark ? 'rgba(195, 215, 238, 0.55)' : 'rgba(145, 168, 198, 0.72)';
	ctx.fillStyle = furFill;
	ctx.strokeStyle = furStroke;
	ctx.lineWidth = 2;

	const puffs = [
		{ x: -33, y: 20, r: 10 },
		{ x: -20, y: 19, r: 11.5 },
		{ x: -6, y: 19, r: 12 },
		{ x: 9, y: 19, r: 11.5 },
		{ x: 23, y: 20, r: 10.5 },
	];
	ctx.beginPath();
	for (const puff of puffs) {
		ctx.moveTo(puff.x + puff.r, puff.y);
		ctx.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2);
	}
	ctx.fill();

	ctx.beginPath();
	ctx.moveTo(-42, 23);
	ctx.quadraticCurveTo(-5, 34, 32, 23);
	ctx.stroke();

	ctx.beginPath();
	ctx.arc(41, -1, 10.5, 0, Math.PI * 2);
	ctx.fillStyle = furFill;
	ctx.fill();
	ctx.strokeStyle = furStroke;
	ctx.lineWidth = 2;
	ctx.stroke();

	ctx.restore();
}

function drawBluePaw(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.translate(0, 4);

	const padGrad = ctx.createRadialGradient(-8, -10, 4, 0, 10, 46);
	if (isDark) {
		padGrad.addColorStop(0, '#9be3ff');
		padGrad.addColorStop(0.5, '#4fc0ff');
		padGrad.addColorStop(1, '#1e86de');
		ctx.shadowColor = 'rgba(79, 192, 255, 0.6)';
		ctx.shadowBlur = 10;
	} else {
		padGrad.addColorStop(0, '#6bc8ff');
		padGrad.addColorStop(0.5, '#2b9cf0');
		padGrad.addColorStop(1, '#166ec2');
		ctx.shadowColor = 'rgba(22, 110, 194, 0.25)';
		ctx.shadowBlur = 5;
	}

	ctx.fillStyle = padGrad;
	ctx.strokeStyle = isDark ? 'rgba(215, 244, 255, 0.55)' : 'rgba(18, 92, 166, 0.4)';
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
		ctx.fillStyle = padGrad;
		ctx.fill();
		ctx.stroke();

		ctx.shadowBlur = 0;
		ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
		ctx.beginPath();
		ctx.ellipse(-2.5, -4, 3, 4.5, -0.2, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
	}

	ctx.shadowBlur = 0;
	ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
	ctx.beginPath();
	ctx.ellipse(-8, 8, 7.5, 4.5, -0.5, 0, Math.PI * 2);
	ctx.fill();

	ctx.restore();
}

function createSpriteCanvas(motifId: ChristmasMotifId, isDark: boolean): HTMLCanvasElement {
	const spriteCanvas = window.document.createElement('canvas');
	spriteCanvas.width = SPRITE_SIZE;
	spriteCanvas.height = SPRITE_SIZE;
	const spriteCtx = spriteCanvas.getContext('2d');
	if (spriteCtx == null) {
		throw new Error('Failed to get 2D canvas context for Christmas motif sprite');
	}

	spriteCtx.save();
	spriteCtx.translate(SPRITE_SIZE / 2, SPRITE_SIZE / 2);

	switch (motifId) {
		case 'snowflake':
			drawSnowflake(spriteCtx, isDark);
			break;
		case 'star':
			drawStar(spriteCtx, isDark);
			break;
		case 'ornament':
			drawOrnament(spriteCtx, isDark);
			break;
		case 'holly':
			drawHolly(spriteCtx, isDark);
			break;
		case 'bell':
			drawBell(spriteCtx, isDark);
			break;
		case 'santaHat':
			drawSantaHat(spriteCtx, isDark);
			break;
		case 'bluePaw':
			drawBluePaw(spriteCtx, isDark);
			break;
	}

	spriteCtx.restore();
	return spriteCanvas;
}

function buildSpriteMap(isDark: boolean): SpriteMap {
	return {
		snowflake: createSpriteCanvas('snowflake', isDark),
		star: createSpriteCanvas('star', isDark),
		ornament: createSpriteCanvas('ornament', isDark),
		holly: createSpriteCanvas('holly', isDark),
		bell: createSpriteCanvas('bell', isDark),
		santaHat: createSpriteCanvas('santaHat', isDark),
		bluePaw: createSpriteCanvas('bluePaw', isDark),
	};
}

export class ChristmasEffect {
	private canvas: HTMLCanvasElement;
	private ctx: CanvasRenderingContext2D;
	private eve: boolean;
	private isDark: boolean;
	private sprites: {
		dark?: SpriteMap;
		light?: SpriteMap;
	} = {};
	private particles: ChristmasParticle[] = [];
	private weightedMotifs: WeightedChristmasMotif[];
	private vw = 0;
	private vh = 0;
	private wind = {
		current: 6,
		target: 10,
	};
	private elapsed = 0;
	private lastTimestamp = 0;
	private raf = 0;
	private disposed = false;

	/**
	 * @throws {Error} - Thrown when it fails to get 2D context for the canvas
	 */
	constructor(options: {
		eve?: boolean;
		isDark?: boolean;
	} = {}) {
		this.eve = options.eve === true;
		this.isDark = options.isDark ?? false;
		this.weightedMotifs = getChristmasMotifWeights(this.eve);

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
		});

		return canvas;
	}

	private getActiveSprites(): SpriteMap {
		if (this.isDark) {
			this.sprites.dark ??= buildSpriteMap(true);
			return this.sprites.dark;
		}
		this.sprites.light ??= buildSpriteMap(false);
		return this.sprites.light;
	}

	private createParticle(randomY: boolean): ChristmasParticle {
		const motif = pickWeightedMotif(this.weightedMotifs);
		const depth = 0.35 + Math.random() * 0.65;
		const eveSizeMul = this.eve ? 1.04 : 1.0;
		const eveAlphaMul = this.eve ? 1.06 : 1.0;
		const size = (13 + depth * 14) * motif.sizeScale * eveSizeMul * CHRISTMAS_EFFECT_TUNING.sizeScale;
		const alpha = (0.26 + depth * 0.44) * eveAlphaMul * CHRISTMAS_EFFECT_TUNING.opacityScale;

		return {
			motif,
			depth,
			x: Math.random() * (this.vw + 80) - 40,
			y: randomY ? Math.random() * (this.vh + 80) - 40 : -40 - Math.random() * 60,
			size,
			alpha,
			vy: (22 + depth * 36) * (0.85 + Math.random() * 0.35),
			swayAmp: (10 + depth * 22) * (motif.id === 'snowflake' ? 0.85 : 1.1),
			swayFreq: 0.45 + Math.random() * 0.65,
			swayPhase: Math.random() * Math.PI * 2,
			angle: Math.random() * Math.PI * 2,
			spin: (Math.random() > 0.5 ? 1 : -1) * (0.25 + Math.random() * 0.7) * motif.spinScale,
			twinklePhase: Math.random() * Math.PI * 2,
			twinkleSpeed: 1.8 + Math.random() * 1.8,
		};
	}

	private rebuildParticles(): void {
		const count = computeChristmasParticleCount(this.vw, this.vh, this.eve);
		const nextParticles: ChristmasParticle[] = [];
		for (let i = 0; i < count; i++) {
			nextParticles.push(this.createParticle(true));
		}
		nextParticles.sort((a, b) => a.depth - b.depth);
		this.particles = nextParticles;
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
		} else if (!this.raf) {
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
		if (window.document.visibilityState !== 'hidden') {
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

		const spriteSet = this.getActiveSprites();
		const speedScale = CHRISTMAS_EFFECT_TUNING.speedScale;

		for (const particle of this.particles) {
			const swayVx = Math.cos(this.elapsed * particle.swayFreq + particle.swayPhase) * particle.swayAmp;

			particle.x += (this.wind.current * particle.depth + swayVx) * dt * speedScale;
			particle.y += particle.vy * dt * speedScale;
			particle.angle += particle.spin * dt * speedScale;

			const margin = particle.size + 24;
			if (particle.y > vh + margin) {
				particle.y = -margin;
				particle.x = Math.random() * (vw + 80) - 40;
			}
			if (particle.x > vw + margin) {
				particle.x = -margin;
			} else if (particle.x < -margin) {
				particle.x = vw + margin;
			}

			let alpha = particle.alpha;
			let scalePulse = 1;
			if (particle.motif.twinkle) {
				const wave = 0.5 + 0.5 * Math.sin(this.elapsed * particle.twinkleSpeed + particle.twinklePhase);
				const boost = this.eve ? 0.28 : 0.18;
				alpha *= (1 - boost) + boost * 1.45 * wave;
				scalePulse = 0.94 + 0.12 * wave;
			}
			alpha = Math.max(0.05, Math.min(0.95, alpha));

			const sprite = spriteSet[particle.motif.id];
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
