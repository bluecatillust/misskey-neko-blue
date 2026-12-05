/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import type { SeasonalEffectPreset } from './seasonal-canvas-effect.js';
import {
	drawBlossom5,
	drawBluePaw,
	drawPawBase,
	drawRoundRect,
	drawSparkle4,
} from './seasonal-canvas-effect.js';

// ===== Hinamatsuri Motifs =====

function drawPeachBlossom(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawBlossom5(
		ctx,
		isDark ? ['#ffd6e8', '#ff7fb3'] : ['#ffbad6', '#eb5b96'],
		'#ffe066',
		isDark ? 'rgba(255, 230, 242, 0.5)' : '#c74279',
		isDark,
	);
}

function drawHinaArare(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	const balls = [
		{ x: -16, y: -10, color: isDark ? '#ff99be' : '#f272a1' },
		{ x: 16, y: -8, color: isDark ? '#9be8a8' : '#5ec771' },
		{ x: 0, y: 15, color: isDark ? '#fff7d6' : '#ffe48f' },
		{ x: -2, y: -21, color: isDark ? '#ffffff' : '#f0f4fa' },
	];
	for (const ball of balls) {
		ctx.fillStyle = ball.color;
		ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.35)' : 'rgba(90, 100, 120, 0.32)';
		ctx.lineWidth = 1.6;
		ctx.beginPath();
		ctx.arc(ball.x, ball.y, 12.5, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
	}
}

function drawHishimochi(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	const layers = [
		{ dy: 13, color: isDark ? '#7de096' : '#49ba66' },
		{ dy: 0, color: isDark ? '#ffffff' : '#f5f7fc' },
		{ dy: -13, color: isDark ? '#ff99bd' : '#f06c9b' },
	];
	ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.45)' : 'rgba(90, 100, 120, 0.38)';
	ctx.lineWidth = 1.8;
	for (const layer of layers) {
		ctx.fillStyle = layer.color;
		ctx.beginPath();
		ctx.moveTo(0, layer.dy - 15);
		ctx.lineTo(39, layer.dy);
		ctx.lineTo(0, layer.dy + 15);
		ctx.lineTo(-39, layer.dy);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
	}
}

function drawBonbori(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.fillStyle = '#2d3140';
	drawRoundRect(ctx, -18, 24, 36, 8, 3);
	ctx.fill();
	ctx.fillRect(-3.5, 6, 7, 20);

	const grad = ctx.createRadialGradient(0, -10, 4, 0, -10, 24);
	grad.addColorStop(0, '#fffce0');
	grad.addColorStop(0.65, '#ffe399');
	grad.addColorStop(1, '#f0a94d');
	ctx.shadowColor = isDark ? 'rgba(255, 225, 130, 0.65)' : 'rgba(235, 160, 50, 0.25)';
	ctx.shadowBlur = isDark ? 10 : 4;
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.moveTo(-22, -26);
	ctx.lineTo(22, -26);
	ctx.lineTo(15, 6);
	ctx.lineTo(-15, 6);
	ctx.closePath();
	ctx.fill();
	ctx.shadowBlur = 0;
	ctx.strokeStyle = '#d94865';
	ctx.lineWidth = 2.4;
	ctx.stroke();
}

function drawGoldFan(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.translate(0, 14);
	const grad = ctx.createRadialGradient(0, 0, 6, 0, -10, 44);
	grad.addColorStop(0, '#fff7c2');
	grad.addColorStop(0.55, '#ffd652');
	grad.addColorStop(1, '#e65572');
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.moveTo(0, 0);
	ctx.arc(0, 0, 40, -Math.PI * 0.85, -Math.PI * 0.15);
	ctx.closePath();
	ctx.fill();
	ctx.strokeStyle = isDark ? 'rgba(255, 250, 220, 0.6)' : '#b57414';
	ctx.lineWidth = 2;
	ctx.stroke();
	ctx.restore();
}

function drawPinkPaw(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawPawBase(
		ctx,
		isDark ? ['#ffd1e6', '#ff85ba', '#d94888'] : ['#ffadd2', '#f0629e', '#c23471'],
		isDark ? 'rgba(255, 230, 242, 0.55)' : 'rgba(170, 40, 95, 0.4)',
		'rgba(255, 133, 186, 0.5)',
		isDark,
	);
}

// ===== Kodomo no Hi Motifs =====

function drawKoinobori(
	ctx: CanvasRenderingContext2D,
	stops: readonly [string, string, string],
	stripeColor: string,
	isDark: boolean,
): void {
	ctx.save();
	ctx.rotate(-0.08);
	const grad = ctx.createLinearGradient(-44, -14, 42, 18);
	grad.addColorStop(0, stops[0]);
	grad.addColorStop(0.6, stops[1]);
	grad.addColorStop(1, stops[2]);
	ctx.shadowColor = isDark ? 'rgba(180, 220, 255, 0.3)' : 'rgba(20, 40, 70, 0.14)';
	ctx.shadowBlur = isDark ? 7 : 3;

	ctx.beginPath();
	ctx.moveTo(38, -14);
	ctx.quadraticCurveTo(8, -24, -28, -12);
	ctx.lineTo(-46, -24);
	ctx.quadraticCurveTo(-36, -4, -36, 0);
	ctx.quadraticCurveTo(-36, 4, -46, 24);
	ctx.lineTo(-28, 12);
	ctx.quadraticCurveTo(8, 24, 38, 14);
	ctx.quadraticCurveTo(46, 0, 38, -14);
	ctx.closePath();
	ctx.fillStyle = grad;
	ctx.fill();
	ctx.shadowBlur = 0;
	ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.45)' : 'rgba(20, 40, 70, 0.28)';
	ctx.lineWidth = 2;
	ctx.stroke();

	ctx.strokeStyle = stripeColor;
	ctx.lineWidth = 2.6;
	for (const sx of [6, -6, -18]) {
		ctx.beginPath();
		ctx.arc(sx, -5, 7, 0.9, 2.2);
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(sx, 6, 7, 0.9, 2.2);
		ctx.stroke();
	}

	ctx.fillStyle = '#ffffff';
	ctx.beginPath();
	ctx.arc(25, -3, 7, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = '#1b2433';
	ctx.beginPath();
	ctx.arc(27, -3, 3.6, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function drawKoinoboriRed(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawKoinobori(
		ctx,
		isDark ? ['#ff8596', '#eb3b54', '#b01c34'] : ['#ff6b80', '#d92943', '#9e152a'],
		'rgba(255, 235, 235, 0.75)',
		isDark,
	);
}

function drawKoinoboriBlack(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawKoinobori(
		ctx,
		isDark ? ['#6e7c96', '#3a4559', '#202736'] : ['#59657d', '#2e3747', '#1a202b'],
		'rgba(220, 235, 255, 0.65)',
		isDark,
	);
}

function drawKoinoboriBlue(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawKoinobori(
		ctx,
		isDark ? ['#9be3ff', '#3fb6fa', '#1975cc'] : ['#6bc8ff', '#2494e6', '#145ea8'],
		'rgba(235, 248, 255, 0.85)',
		isDark,
	);
}

function drawKabuto(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.translate(0, 6);
	ctx.fillStyle = isDark ? '#6a7894' : '#4a556e';
	ctx.strokeStyle = isDark ? 'rgba(220, 235, 255, 0.5)' : '#283042';
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(0, -34);
	ctx.lineTo(38, 12);
	ctx.lineTo(24, 18);
	ctx.lineTo(-24, 18);
	ctx.lineTo(-38, 12);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();

	ctx.fillStyle = isDark ? '#ffe066' : '#e6a817';
	ctx.beginPath();
	ctx.moveTo(-4, -12);
	ctx.lineTo(-26, -38);
	ctx.lineTo(-10, -18);
	ctx.closePath();
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(4, -12);
	ctx.lineTo(26, -38);
	ctx.lineTo(10, -18);
	ctx.closePath();
	ctx.fill();
	ctx.restore();
}

function drawKashiwamochi(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.fillStyle = isDark ? '#54cf7f' : '#2ea358';
	ctx.beginPath();
	ctx.ellipse(4, 6, 34, 22, -0.2, 0, Math.PI * 2);
	ctx.fill();

	ctx.fillStyle = isDark ? '#f8fbff' : '#ffffff';
	ctx.strokeStyle = isDark ? 'rgba(200, 215, 235, 0.5)' : 'rgba(130, 150, 175, 0.6)';
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.ellipse(-4, -4, 24, 17, -0.15, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
}

function drawIris(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	for (let i = 0; i < 3; i++) {
		ctx.save();
		ctx.rotate((i * Math.PI * 2) / 3);
		ctx.fillStyle = isDark ? '#b58cff' : '#8854e8';
		ctx.beginPath();
		ctx.ellipse(0, -22, 13, 22, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = '#ffe066';
		ctx.beginPath();
		ctx.ellipse(0, -14, 3.5, 9, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
	}
}

function drawKabutoBluePaw(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawBluePaw(ctx, isDark);
	ctx.save();
	ctx.translate(0, -28);
	ctx.scale(0.55, 0.55);
	drawKabuto(ctx, isDark);
	ctx.restore();
}

// ===== Fresh Green Motifs =====

function drawFreshLeaf(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(0.35);
	const grad = ctx.createLinearGradient(0, -38, 0, 36);
	grad.addColorStop(0, isDark ? '#a8f582' : '#6ed44e');
	grad.addColorStop(1, isDark ? '#32b85c' : '#228f43');
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.moveTo(0, -38);
	ctx.bezierCurveTo(28, -16, 26, 20, 0, 34);
	ctx.bezierCurveTo(-26, 20, -28, -16, 0, -38);
	ctx.closePath();
	ctx.fill();

	ctx.strokeStyle = 'rgba(235, 255, 220, 0.65)';
	ctx.lineWidth = 2.2;
	ctx.beginPath();
	ctx.moveTo(0, -28);
	ctx.lineTo(0, 38);
	ctx.stroke();
	ctx.restore();
}

function drawClover3(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, 34);
	grad.addColorStop(0, isDark ? '#98f285' : '#65cc52');
	grad.addColorStop(1, isDark ? '#2ea853' : '#1e853c');
	ctx.fillStyle = grad;
	for (let i = 0; i < 3; i++) {
		ctx.save();
		ctx.rotate((i * Math.PI * 2) / 3 - Math.PI / 2);
		ctx.beginPath();
		ctx.moveTo(0, 0);
		ctx.bezierCurveTo(-18, -10, -18, -32, -5, -34);
		ctx.lineTo(0, -27);
		ctx.lineTo(5, -34);
		ctx.bezierCurveTo(18, -32, 18, -10, 0, 0);
		ctx.fill();
		ctx.restore();
	}
	ctx.strokeStyle = isDark ? '#54cf74' : '#22853e';
	ctx.lineWidth = 3;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(0, 2);
	ctx.quadraticCurveTo(6, 22, 12, 34);
	ctx.stroke();
}

function drawClover4(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, 36);
	grad.addColorStop(0, isDark ? '#b8ff94' : '#7ae063');
	grad.addColorStop(1, isDark ? '#2eb85e' : '#1b8f42');
	ctx.shadowColor = isDark ? 'rgba(130, 255, 155, 0.55)' : 'rgba(30, 145, 65, 0.22)';
	ctx.shadowBlur = isDark ? 9 : 4;
	ctx.fillStyle = grad;
	for (let i = 0; i < 4; i++) {
		ctx.save();
		ctx.rotate((i * Math.PI) / 2 + 0.35);
		ctx.beginPath();
		ctx.moveTo(0, 0);
		ctx.bezierCurveTo(-16, -10, -16, -32, -4, -34);
		ctx.lineTo(0, -28);
		ctx.lineTo(4, -34);
		ctx.bezierCurveTo(16, -32, 16, -10, 0, 0);
		ctx.fill();
		ctx.restore();
	}
	ctx.shadowBlur = 0;
}

function drawWhiteBlossom(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawBlossom5(
		ctx,
		isDark ? ['#ffffff', '#e6f7ed'] : ['#ffffff', '#dff2e7'],
		'#ffe066',
		isDark ? 'rgba(220, 250, 230, 0.6)' : '#94bfa4',
		isDark,
	);
}

function drawSunMote(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawSparkle4(
		ctx,
		32,
		isDark ? '#f0ffa6' : '#d6c229',
		isDark ? 'rgba(235, 255, 150, 0.75)' : 'rgba(214, 194, 41, 0.35)',
		isDark,
	);
}

function drawGreenPaw(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawPawBase(
		ctx,
		isDark ? ['#b3ffa6', '#56d978', '#229c4c'] : ['#87e87b', '#38b55d', '#1c803d'],
		isDark ? 'rgba(225, 255, 220, 0.55)' : 'rgba(25, 120, 55, 0.4)',
		'rgba(86, 217, 120, 0.5)',
		isDark,
	);
}

// ===== Rainy Season Motifs =====

function drawRaindrop(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	const grad = ctx.createLinearGradient(0, -48, 0, 48);
	grad.addColorStop(0, isDark ? 'rgba(170, 225, 255, 0.05)' : 'rgba(70, 150, 220, 0.05)');
	grad.addColorStop(0.55, isDark ? 'rgba(185, 232, 255, 0.85)' : 'rgba(72, 152, 222, 0.78)');
	grad.addColorStop(1, isDark ? 'rgba(235, 248, 255, 0.95)' : 'rgba(48, 128, 205, 0.9)');
	ctx.strokeStyle = grad;
	ctx.lineWidth = 6;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(0, -46);
	ctx.lineTo(0, 44);
	ctx.stroke();
}

function drawHydrangea(
	ctx: CanvasRenderingContext2D,
	stops: readonly [string, string],
	stroke: string,
	isDark: boolean,
): void {
	const florets = [
		{ x: 0, y: -15, r: 15 },
		{ x: -16, y: 6, r: 15 },
		{ x: 16, y: 6, r: 15 },
		{ x: 0, y: 12, r: 14 },
	];
	for (const floret of florets) {
		ctx.save();
		ctx.translate(floret.x, floret.y);
		for (let i = 0; i < 4; i++) {
			ctx.save();
			ctx.rotate((i * Math.PI) / 2 + 0.35);
			const grad = ctx.createRadialGradient(0, -6, 1, 0, -10, floret.r);
			grad.addColorStop(0, stops[0]);
			grad.addColorStop(1, stops[1]);
			ctx.fillStyle = grad;
			ctx.strokeStyle = stroke;
			ctx.lineWidth = 1.4;
			ctx.beginPath();
			ctx.ellipse(0, -floret.r * 0.65, floret.r * 0.56, floret.r * 0.68, 0, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			ctx.restore();
		}
		ctx.fillStyle = isDark ? '#fff7d6' : '#ffe896';
		ctx.beginPath();
		ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
	}
}

function drawHydrangeaBlue(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawHydrangea(
		ctx,
		isDark ? ['#a6e3ff', '#45a8f5'] : ['#7accff', '#2a8ae0'],
		isDark ? 'rgba(225, 246, 255, 0.45)' : 'rgba(30, 105, 185, 0.35)',
		isDark,
	);
}

function drawHydrangeaPurple(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawHydrangea(
		ctx,
		isDark ? ['#d9c2ff', '#9270f2'] : ['#c2a3ff', '#744ee0'],
		isDark ? 'rgba(240, 230, 255, 0.45)' : 'rgba(85, 55, 175, 0.35)',
		isDark,
	);
}

function drawHydrangeaSky(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawHydrangea(
		ctx,
		isDark ? ['#d9f6ff', '#7ed4ff'] : ['#a8e5ff', '#4bb3f0'],
		isDark ? 'rgba(235, 250, 255, 0.5)' : 'rgba(40, 125, 195, 0.35)',
		isDark,
	);
}

function drawTeruteru(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.fillStyle = isDark ? '#f8fbff' : '#ffffff';
	ctx.strokeStyle = isDark ? 'rgba(195, 215, 240, 0.6)' : 'rgba(130, 155, 190, 0.75)';
	ctx.lineWidth = 2;

	ctx.beginPath();
	ctx.moveTo(-12, -2);
	ctx.quadraticCurveTo(-28, 22, -26, 36);
	ctx.quadraticCurveTo(-12, 28, 0, 38);
	ctx.quadraticCurveTo(12, 28, 26, 36);
	ctx.quadraticCurveTo(28, 22, 12, -2);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();

	ctx.beginPath();
	ctx.arc(0, -18, 19, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();

	ctx.strokeStyle = '#38a3f1';
	ctx.lineWidth = 4.5;
	ctx.beginPath();
	ctx.moveTo(-13, 0);
	ctx.lineTo(13, 0);
	ctx.stroke();

	ctx.fillStyle = '#263142';
	ctx.beginPath();
	ctx.arc(-6, -20, 2.5, 0, Math.PI * 2);
	ctx.arc(6, -20, 2.5, 0, Math.PI * 2);
	ctx.fill();
	ctx.strokeStyle = '#263142';
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.arc(0, -16, 4.5, 0.2, Math.PI - 0.2);
	ctx.stroke();
}

function drawBlueUmbrella(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.strokeStyle = isDark ? '#d9ecff' : '#587094';
	ctx.lineWidth = 4;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(0, -34);
	ctx.lineTo(0, 28);
	ctx.arc(-7, 28, 7, 0, Math.PI);
	ctx.stroke();

	const grad = ctx.createLinearGradient(0, -34, 0, 6);
	grad.addColorStop(0, isDark ? '#8cdbff' : '#4fb5fa');
	grad.addColorStop(1, isDark ? '#2b8ee6' : '#186ec2');
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.arc(0, 6, 38, Math.PI, 0);
	ctx.quadraticCurveTo(25, -4, 13, 6);
	ctx.quadraticCurveTo(0, -4, -13, 6);
	ctx.quadraticCurveTo(-25, -4, -38, 6);
	ctx.closePath();
	ctx.fill();
}

export const SPRING_SEASONAL_PRESETS: Record<
	'hinamatsuri' | 'kodomo-no-hi' | 'fresh-green' | 'rainy-season',
	SeasonalEffectPreset
> = {
	'hinamatsuri': {
		id: 'hinamatsuri',
		baseCount: 44,
		minCount: 24,
		maxCount: 145,
		motifs: [
			{ id: 'peachBlossom', motion: 'flutter', weight: 38, sizeScale: 0.98, spinScale: 0.55, draw: drawPeachBlossom },
			{ id: 'hinaArare', motion: 'fall', weight: 26, sizeScale: 1.12, spinScale: 0.7, draw: drawHinaArare },
			{ id: 'hishimochi', motion: 'fall', weight: 16, sizeScale: 1.32, spinScale: 0.35, draw: drawHishimochi },
			{ id: 'bonbori', motion: 'fall', weight: 15, sizeScale: 1.1, spinScale: 0.22, twinkle: true, draw: drawBonbori },
			{ id: 'goldFan', motion: 'flutter', weight: 2.5, sizeScale: 1.14, spinScale: 0.45, rare: true, draw: drawGoldFan },
			{ id: 'pinkPaw', motion: 'flutter', weight: 2.5, sizeScale: 1.14, spinScale: 0.45, rare: true, twinkle: true, draw: drawPinkPaw },
		],
	},
	'kodomo-no-hi': {
		id: 'kodomo-no-hi',
		baseCount: 42,
		minCount: 24,
		maxCount: 140,
		motifs: [
			{ id: 'freshLeaf', motion: 'flutter', weight: 26, sizeScale: 0.92, spinScale: 0.65, draw: drawFreshLeaf },
			{ id: 'koinoboriRed', motion: 'breeze', weight: 18, sizeScale: 1.24, spinScale: 0.08, draw: drawKoinoboriRed },
			{ id: 'koinoboriBlack', motion: 'breeze', weight: 16, sizeScale: 1.28, spinScale: 0.08, draw: drawKoinoboriBlack },
			{ id: 'kabuto', motion: 'fall', weight: 13, sizeScale: 1.08, spinScale: 0.3, draw: drawKabuto },
			{ id: 'kashiwamochi', motion: 'fall', weight: 11, sizeScale: 1.05, spinScale: 0.35, draw: drawKashiwamochi },
			{ id: 'iris', motion: 'flutter', weight: 11, sizeScale: 1.02, spinScale: 0.5, draw: drawIris },
			{ id: 'koinoboriBlue', motion: 'breeze', weight: 2.5, sizeScale: 1.28, spinScale: 0.08, rare: true, draw: drawKoinoboriBlue },
			{ id: 'kabutoBluePaw', motion: 'fall', weight: 2.5, sizeScale: 1.2, spinScale: 0.35, rare: true, draw: drawKabutoBluePaw },
		],
	},
	'fresh-green': {
		id: 'fresh-green',
		baseCount: 42,
		minCount: 24,
		maxCount: 140,
		motifs: [
			{ id: 'freshLeaf', motion: 'flutter', weight: 36, sizeScale: 0.96, spinScale: 0.65, draw: drawFreshLeaf },
			{ id: 'clover3', motion: 'flutter', weight: 28, sizeScale: 0.98, spinScale: 0.6, draw: drawClover3 },
			{ id: 'whiteBlossom', motion: 'flutter', weight: 18, sizeScale: 0.88, spinScale: 0.55, draw: drawWhiteBlossom },
			{ id: 'sunMote', motion: 'rise', weight: 13, sizeScale: 0.8, spinScale: 0.4, twinkle: true, draw: drawSunMote },
			{ id: 'clover4', motion: 'flutter', weight: 2.5, sizeScale: 1.12, spinScale: 0.5, rare: true, twinkle: true, draw: drawClover4 },
			{ id: 'greenPaw', motion: 'flutter', weight: 2.5, sizeScale: 1.12, spinScale: 0.45, rare: true, draw: drawGreenPaw },
		],
	},
	'rainy-season': {
		id: 'rainy-season',
		baseCount: 52,
		minCount: 28,
		maxCount: 165,
		motifs: [
			{ id: 'raindrop', motion: 'rain', weight: 46, sizeScale: 0.92, spinScale: 0, draw: drawRaindrop },
			{ id: 'hydrangeaBlue', motion: 'flutter', weight: 20, sizeScale: 1.12, spinScale: 0.45, draw: drawHydrangeaBlue },
			{ id: 'hydrangeaPurple', motion: 'flutter', weight: 16, sizeScale: 1.1, spinScale: 0.45, draw: drawHydrangeaPurple },
			{ id: 'hydrangeaSky', motion: 'flutter', weight: 13, sizeScale: 1.06, spinScale: 0.45, draw: drawHydrangeaSky },
			{ id: 'teruteru', motion: 'fall', weight: 2.5, sizeScale: 1.18, spinScale: 0.25, rare: true, draw: drawTeruteru },
			{ id: 'blueUmbrella', motion: 'fall', weight: 2.5, sizeScale: 1.16, spinScale: 0.25, rare: true, draw: drawBlueUmbrella },
		],
	},
};
