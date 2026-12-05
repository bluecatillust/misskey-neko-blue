/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import type { SeasonalEffectPreset } from './seasonal-canvas-effect.js';
import {
	drawBluePaw,
	drawGoldStar,
	drawPawBase,
	drawRoundRect,
	drawSparkle4,
	drawStar5,
} from './seasonal-canvas-effect.js';

// ===== Cosmos Motifs =====

function drawCosmos(
	ctx: CanvasRenderingContext2D,
	stops: readonly [string, string],
	stroke: string,
	isDark: boolean,
): void {
	ctx.save();
	ctx.shadowColor = isDark ? 'rgba(255, 180, 220, 0.35)' : 'rgba(160, 60, 110, 0.14)';
	ctx.shadowBlur = isDark ? 8 : 3;

	for (let i = 0; i < 8; i++) {
		ctx.save();
		ctx.rotate((i * Math.PI) / 4);
		const grad = ctx.createLinearGradient(0, -6, 0, -44);
		grad.addColorStop(0, stops[0]);
		grad.addColorStop(1, stops[1]);
		ctx.fillStyle = grad;
		ctx.strokeStyle = stroke;
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		ctx.moveTo(0, -6);
		ctx.quadraticCurveTo(-11, -24, -8, -40);
		ctx.lineTo(-3, -37);
		ctx.lineTo(0, -43);
		ctx.lineTo(3, -37);
		ctx.lineTo(8, -40);
		ctx.quadraticCurveTo(11, -24, 0, -6);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
		ctx.restore();
	}

	ctx.shadowBlur = 0;
	const centerGrad = ctx.createRadialGradient(-2, -2, 2, 0, 0, 11);
	centerGrad.addColorStop(0, '#fff29c');
	centerGrad.addColorStop(1, '#e8a218');
	ctx.fillStyle = centerGrad;
	ctx.beginPath();
	ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function drawCosmosPink(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawCosmos(
		ctx,
		isDark ? ['#ffd6ea', '#ff80bc'] : ['#ffbad9', '#eb5b9e'],
		isDark ? 'rgba(255, 235, 245, 0.45)' : '#c7407f',
		isDark,
	);
}

function drawCosmosRose(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawCosmos(
		ctx,
		isDark ? ['#ff94be', '#d93878'] : ['#f26da3', '#bd2462'],
		isDark ? 'rgba(255, 215, 230, 0.4)' : '#99184d',
		isDark,
	);
}

function drawCosmosWhite(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawCosmos(
		ctx,
		isDark ? ['#ffffff', '#ffe8f3'] : ['#ffffff', '#f2dce7'],
		isDark ? 'rgba(255, 230, 242, 0.55)' : '#c299ad',
		isDark,
	);
}

function drawCosmosBlue(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawCosmos(
		ctx,
		isDark ? ['#c2ecff', '#4fb8fa'] : ['#8cd6ff', '#2692e0'],
		isDark ? 'rgba(225, 248, 255, 0.55)' : '#186eb5',
		isDark,
	);
}

function drawCosmosPetal(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(0.4);
	ctx.fillStyle = isDark ? '#ffa6d0' : '#f071ac';
	ctx.beginPath();
	ctx.moveTo(0, 22);
	ctx.quadraticCurveTo(-14, 0, -9, -22);
	ctx.lineTo(0, -17);
	ctx.lineTo(9, -22);
	ctx.quadraticCurveTo(14, 0, 0, 22);
	ctx.closePath();
	ctx.fill();
	ctx.restore();
}

// ===== Tsukimi Motifs =====

function drawFullMoon(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	const grad = ctx.createRadialGradient(-8, -10, 4, 0, 0, 34);
	grad.addColorStop(0, '#fffce0');
	grad.addColorStop(0.65, isDark ? '#ffe378' : '#f2c138');
	grad.addColorStop(1, isDark ? '#ebb028' : '#d69712');
	ctx.shadowColor = isDark ? 'rgba(255, 227, 120, 0.75)' : 'rgba(214, 151, 18, 0.25)';
	ctx.shadowBlur = isDark ? 14 : 4;
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.arc(0, 0, 32, 0, Math.PI * 2);
	ctx.fill();

	ctx.shadowBlur = 0;
	ctx.fillStyle = 'rgba(215, 150, 25, 0.24)';
	ctx.beginPath();
	ctx.arc(-9, 8, 8, 0, Math.PI * 2);
	ctx.arc(11, -6, 6, 0, Math.PI * 2);
	ctx.fill();
}

function drawMoonRabbit(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.fillStyle = isDark ? '#f8fbff' : '#ffffff';
	ctx.strokeStyle = isDark ? 'rgba(205, 225, 250, 0.55)' : 'rgba(135, 155, 185, 0.7)';
	ctx.lineWidth = 2;

	ctx.beginPath();
	ctx.ellipse(-10, -26, 7, 18, -0.22, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	ctx.beginPath();
	ctx.ellipse(10, -26, 7, 18, 0.22, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();

	ctx.beginPath();
	ctx.ellipse(0, 8, 24, 22, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();

	ctx.fillStyle = '#ff6b85';
	ctx.beginPath();
	ctx.arc(-8, 4, 2.8, 0, Math.PI * 2);
	ctx.arc(8, 4, 2.8, 0, Math.PI * 2);
	ctx.fill();
}

function drawSusuki(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(0.32);
	ctx.strokeStyle = isDark ? '#ebd59b' : '#b89448';
	ctx.lineWidth = 3.2;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(0, 38);
	ctx.quadraticCurveTo(-4, 4, 0, -34);
	ctx.stroke();

	ctx.strokeStyle = isDark ? '#fff0c2' : '#c9a453';
	ctx.lineWidth = 2.4;
	for (let i = -30; i <= 4; i += 6) {
		const len = 14 - Math.abs(i + 14) * 0.35;
		ctx.beginPath();
		ctx.moveTo(0, i);
		ctx.lineTo(-len, i - 9);
		ctx.moveTo(0, i);
		ctx.lineTo(len, i - 9);
		ctx.stroke();
	}
	ctx.restore();
}

function drawDango(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.fillStyle = isDark ? '#d9b073' : '#b58443';
	drawRoundRect(ctx, -32, 16, 64, 12, 4);
	ctx.fill();

	ctx.fillStyle = isDark ? '#f8fbff' : '#ffffff';
	ctx.strokeStyle = isDark ? 'rgba(200, 215, 235, 0.55)' : 'rgba(130, 145, 170, 0.65)';
	ctx.lineWidth = 1.8;
	const positions = [
		{ x: -18, y: 10 },
		{ x: 0, y: 10 },
		{ x: 18, y: 10 },
		{ x: -9, y: -4 },
		{ x: 9, y: -4 },
		{ x: 0, y: -18 },
	];
	for (const pos of positions) {
		ctx.beginPath();
		ctx.arc(pos.x, pos.y, 9.5, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
	}
}

function drawMoonDust(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawSparkle4(
		ctx,
		26,
		isDark ? '#fff5b8' : '#dea318',
		isDark ? 'rgba(255, 240, 160, 0.8)' : 'rgba(222, 163, 24, 0.3)',
		isDark,
	);
}

// ===== Halloween Motifs =====

function drawPumpkin(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.fillStyle = '#3ca854';
	drawRoundRect(ctx, -5, -36, 10, 14, 3);
	ctx.fill();

	const grad = ctx.createRadialGradient(-10, -8, 4, 0, 4, 38);
	grad.addColorStop(0, isDark ? '#ffb852' : '#ff9f2e');
	grad.addColorStop(1, isDark ? '#d95b12' : '#c24908');
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.ellipse(0, 6, 36, 28, 0, 0, Math.PI * 2);
	ctx.fill();

	ctx.strokeStyle = 'rgba(130, 45, 5, 0.45)';
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.ellipse(0, 6, 18, 27, 0, 0, Math.PI * 2);
	ctx.stroke();

	ctx.fillStyle = isDark ? '#fff280' : '#2b1810';
	ctx.beginPath();
	ctx.moveTo(-18, 0);
	ctx.lineTo(-10, -9);
	ctx.lineTo(-4, 0);
	ctx.closePath();
	ctx.fill();

	ctx.beginPath();
	ctx.moveTo(18, 0);
	ctx.lineTo(10, -9);
	ctx.lineTo(4, 0);
	ctx.closePath();
	ctx.fill();

	ctx.beginPath();
	ctx.arc(0, 10, 14, 0.15, Math.PI - 0.15);
	ctx.closePath();
	ctx.fill();
}

function drawBat(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.fillStyle = isDark ? '#7c6aa8' : '#3a2e59';
	ctx.strokeStyle = isDark ? 'rgba(215, 195, 255, 0.45)' : '#231a38';
	ctx.lineWidth = 1.8;
	ctx.beginPath();
	ctx.moveTo(0, -14);
	ctx.lineTo(-8, -24);
	ctx.lineTo(-10, -10);
	ctx.quadraticCurveTo(-30, -24, -44, -2);
	ctx.quadraticCurveTo(-30, 0, -24, 14);
	ctx.quadraticCurveTo(-12, 6, 0, 16);
	ctx.quadraticCurveTo(12, 6, 24, 14);
	ctx.quadraticCurveTo(30, 0, 44, -2);
	ctx.quadraticCurveTo(30, -24, 10, -10);
	ctx.lineTo(8, -24);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();

	ctx.fillStyle = '#ffe052';
	ctx.beginPath();
	ctx.arc(-4.5, -4, 2.3, 0, Math.PI * 2);
	ctx.arc(4.5, -4, 2.3, 0, Math.PI * 2);
	ctx.fill();
}

function drawGhost(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.fillStyle = isDark ? '#f5f8ff' : '#ffffff';
	ctx.strokeStyle = isDark ? 'rgba(200, 215, 245, 0.5)' : 'rgba(120, 135, 165, 0.65)';
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.arc(0, -8, 24, Math.PI, 0);
	ctx.lineTo(24, 28);
	ctx.quadraticCurveTo(16, 20, 8, 28);
	ctx.quadraticCurveTo(0, 20, -8, 28);
	ctx.quadraticCurveTo(-16, 20, -24, 28);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();

	ctx.fillStyle = '#242938';
	ctx.beginPath();
	ctx.arc(-8, -8, 3.6, 0, Math.PI * 2);
	ctx.arc(8, -8, 3.6, 0, Math.PI * 2);
	ctx.fill();
	ctx.beginPath();
	ctx.ellipse(0, 2, 4, 5.5, 0, 0, Math.PI * 2);
	ctx.fill();
}

function drawCandy(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(-0.45);
	ctx.fillStyle = isDark ? '#c485ff' : '#9652eb';
	ctx.beginPath();
	ctx.moveTo(-18, 0);
	ctx.lineTo(-38, -14);
	ctx.lineTo(-34, 14);
	ctx.closePath();
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(18, 0);
	ctx.lineTo(38, -14);
	ctx.lineTo(34, 14);
	ctx.closePath();
	ctx.fill();

	ctx.fillStyle = isDark ? '#ff9f40' : '#eb7c14';
	ctx.beginPath();
	ctx.ellipse(0, 0, 20, 15, 0, 0, Math.PI * 2);
	ctx.fill();

	ctx.strokeStyle = '#fff5b8';
	ctx.lineWidth = 3.5;
	ctx.beginPath();
	ctx.moveTo(-8, -13);
	ctx.lineTo(-8, 13);
	ctx.moveTo(8, -13);
	ctx.lineTo(8, 13);
	ctx.stroke();
	ctx.restore();
}

function drawHalloweenStar(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawStar5(
		ctx,
		36,
		16,
		isDark
			? ['#f0d6ff', '#c27dff', '#8a3be0', 'rgba(194, 125, 255, 0.65)', '#b066ff']
			: ['#dfc2ff', '#9c52eb', '#6e28bd', 'rgba(110, 40, 189, 0.25)', '#7b34cc'],
		isDark,
	);
}

function drawWitchBluePaw(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawBluePaw(ctx, isDark);
	ctx.save();
	ctx.translate(0, -30);
	ctx.fillStyle = isDark ? '#5f439c' : '#422978';
	ctx.beginPath();
	ctx.ellipse(0, 6, 24, 6, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(-14, 5);
	ctx.lineTo(2, -22);
	ctx.lineTo(14, 5);
	ctx.closePath();
	ctx.fill();
	ctx.strokeStyle = '#ffb833';
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.moveTo(-12, 3);
	ctx.lineTo(12, 3);
	ctx.stroke();
	ctx.restore();
}

function drawBlackCat(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.translate(0, 4);
	ctx.fillStyle = isDark ? '#3a3454' : '#262238';
	ctx.strokeStyle = isDark ? 'rgba(205, 180, 255, 0.5)' : '#141120';
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(-26, -6);
	ctx.lineTo(-30, -34);
	ctx.lineTo(-10, -21);
	ctx.quadraticCurveTo(0, -25, 10, -21);
	ctx.lineTo(30, -34);
	ctx.lineTo(26, -6);
	ctx.bezierCurveTo(34, 14, 20, 30, 0, 30);
	ctx.bezierCurveTo(-20, 30, -34, 14, -26, -6);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();

	ctx.fillStyle = '#ffe04d';
	ctx.beginPath();
	ctx.ellipse(-10, 2, 4.8, 3.6, 0, 0, Math.PI * 2);
	ctx.ellipse(10, 2, 4.8, 3.6, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

// ===== Autumn Leaves Motifs =====

function drawMapleLeaf(
	ctx: CanvasRenderingContext2D,
	stops: readonly [string, string, string],
	stroke: string,
	isDark: boolean,
): void {
	ctx.save();
	const grad = ctx.createLinearGradient(0, -42, 0, 36);
	grad.addColorStop(0, stops[0]);
	grad.addColorStop(0.6, stops[1]);
	grad.addColorStop(1, stops[2]);
	ctx.shadowColor = isDark ? 'rgba(255, 120, 60, 0.35)' : 'rgba(140, 40, 10, 0.15)';
	ctx.shadowBlur = isDark ? 8 : 3;

	const lobes = [
		{ ang: 0, len: 42, width: 10 },
		{ ang: -0.68, len: 36, width: 9 },
		{ ang: 0.68, len: 36, width: 9 },
		{ ang: -1.35, len: 25, width: 7.5 },
		{ ang: 1.35, len: 25, width: 7.5 },
	];
	ctx.fillStyle = grad;
	ctx.strokeStyle = stroke;
	ctx.lineWidth = 1.8;

	for (const lobe of lobes) {
		ctx.save();
		ctx.rotate(lobe.ang);
		ctx.beginPath();
		ctx.moveTo(0, 8);
		ctx.quadraticCurveTo(-lobe.width * 1.2, -lobe.len * 0.45, 0, -lobe.len);
		ctx.quadraticCurveTo(lobe.width * 1.2, -lobe.len * 0.45, 0, 8);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
		ctx.restore();
	}

	ctx.shadowBlur = 0;
	ctx.strokeStyle = stroke;
	ctx.lineWidth = 3.2;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(0, 8);
	ctx.quadraticCurveTo(3, 24, 6, 38);
	ctx.stroke();
	ctx.restore();
}

function drawMapleRed(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawMapleLeaf(
		ctx,
		isDark ? ['#ff8570', '#eb3b28', '#a6170d'] : ['#f25d49', '#d42615', '#941307'],
		isDark ? 'rgba(255, 215, 190, 0.4)' : '#7d1208',
		isDark,
	);
}

function drawMapleOrange(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawMapleLeaf(
		ctx,
		isDark ? ['#ffd066', '#ff8a24', '#cc4f0a'] : ['#f7b842', '#e86f10', '#b03c04'],
		isDark ? 'rgba(255, 235, 190, 0.4)' : '#943506',
		isDark,
	);
}

function drawGinkgo(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.translate(0, 10);
	const grad = ctx.createRadialGradient(0, 0, 4, 0, -14, 42);
	grad.addColorStop(0, isDark ? '#fff5a6' : '#ffe470');
	grad.addColorStop(1, isDark ? '#f2b824' : '#d6940e');
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.moveTo(0, 4);
	ctx.lineTo(-34, -24);
	ctx.quadraticCurveTo(-18, -42, -3, -34);
	ctx.lineTo(0, -24);
	ctx.lineTo(3, -34);
	ctx.quadraticCurveTo(18, -42, 34, -24);
	ctx.closePath();
	ctx.fill();

	ctx.strokeStyle = isDark ? '#e6ad20' : '#b0780b';
	ctx.lineWidth = 3;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(0, 4);
	ctx.lineTo(0, 26);
	ctx.stroke();
	ctx.restore();
}

function drawAcorn(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(0.2);
	ctx.fillStyle = isDark ? '#c4864b' : '#a66830';
	ctx.beginPath();
	ctx.ellipse(0, 10, 20, 24, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = isDark ? '#7d4d27' : '#633918';
	ctx.beginPath();
	ctx.ellipse(0, -10, 24, 14, 0, Math.PI, 0);
	ctx.closePath();
	ctx.fill();
	ctx.strokeStyle = '#633918';
	ctx.lineWidth = 4;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(0, -22);
	ctx.lineTo(4, -34);
	ctx.stroke();
	ctx.restore();
}

function drawAutumnPaw(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawPawBase(
		ctx,
		isDark ? ['#ffd085', '#f58c38', '#c44d12'] : ['#ffb85c', '#e06e1f', '#a83c08'],
		isDark ? 'rgba(255, 235, 200, 0.5)' : 'rgba(140, 50, 10, 0.4)',
		'rgba(245, 140, 56, 0.45)',
		isDark,
	);
}

export const AUTUMN_SEASONAL_PRESETS: Record<
	'cosmos' | 'tsukimi' | 'halloween' | 'halloween-day' | 'autumn-leaves',
	SeasonalEffectPreset
> = {
	'cosmos': {
		id: 'cosmos',
		baseCount: 44,
		minCount: 24,
		maxCount: 145,
		motifs: [
			{ id: 'cosmosPink', motion: 'flutter', weight: 34, sizeScale: 1.04, spinScale: 0.55, draw: drawCosmosPink },
			{ id: 'cosmosWhite', motion: 'flutter', weight: 24, sizeScale: 1.0, spinScale: 0.55, draw: drawCosmosWhite },
			{ id: 'cosmosRose', motion: 'flutter', weight: 20, sizeScale: 1.04, spinScale: 0.55, draw: drawCosmosRose },
			{ id: 'cosmosPetal', motion: 'flutter', weight: 17, sizeScale: 0.82, spinScale: 0.9, draw: drawCosmosPetal },
			{ id: 'cosmosBlue', motion: 'flutter', weight: 2.5, sizeScale: 1.12, spinScale: 0.5, rare: true, twinkle: true, draw: drawCosmosBlue },
			{ id: 'bluePaw', motion: 'flutter', weight: 2.5, sizeScale: 1.1, spinScale: 0.5, rare: true, draw: drawBluePaw },
		],
	},
	'tsukimi': {
		id: 'tsukimi',
		baseCount: 42,
		minCount: 24,
		maxCount: 140,
		motifs: [
			{ id: 'moonDust', motion: 'rise', weight: 24, sizeScale: 0.82, spinScale: 0.4, twinkle: true, draw: drawMoonDust },
			{ id: 'dango', motion: 'fall', weight: 22, sizeScale: 1.08, spinScale: 0.2, draw: drawDango },
			{ id: 'susuki', motion: 'breeze', weight: 18, sizeScale: 1.16, spinScale: 0.2, draw: drawSusuki },
			{ id: 'goldStar', motion: 'fall', weight: 16, sizeScale: 0.84, spinScale: 0.55, twinkle: true, draw: drawGoldStar },
			{ id: 'fullMoon', motion: 'fall', weight: 12, sizeScale: 1.14, spinScale: 0.1, twinkle: true, draw: drawFullMoon },
			{ id: 'moonRabbit', motion: 'flutter', weight: 5, sizeScale: 1.16, spinScale: 0.3, rare: true, draw: drawMoonRabbit },
			{ id: 'bluePaw', motion: 'flutter', weight: 3, sizeScale: 1.12, spinScale: 0.45, rare: true, twinkle: true, draw: drawBluePaw },
		],
	},
	'halloween': {
		id: 'halloween',
		baseCount: 42,
		minCount: 24,
		maxCount: 140,
		motifs: [
			{ id: 'pumpkin', motion: 'fall', weight: 32, sizeScale: 1.08, spinScale: 0.35, draw: drawPumpkin },
			{ id: 'bat', motion: 'flutter', weight: 20, sizeScale: 1.04, spinScale: 0.35, draw: drawBat },
			{ id: 'ghost', motion: 'flutter', weight: 17, sizeScale: 1.06, spinScale: 0.3, draw: drawGhost },
			{ id: 'candy', motion: 'fall', weight: 16, sizeScale: 1.0, spinScale: 0.6, draw: drawCandy },
			{ id: 'halloweenStar', motion: 'fall', weight: 10, sizeScale: 0.86, spinScale: 0.65, twinkle: true, draw: drawHalloweenStar },
			{ id: 'witchBluePaw', motion: 'flutter', weight: 2.5, sizeScale: 1.2, spinScale: 0.35, rare: true, twinkle: true, draw: drawWitchBluePaw },
			{ id: 'blackCat', motion: 'fall', weight: 2.5, sizeScale: 1.16, spinScale: 0.3, rare: true, draw: drawBlackCat },
		],
	},
	'halloween-day': {
		id: 'halloween-day',
		baseCount: 54,
		minCount: 30,
		maxCount: 180,
		special: true,
		motifs: [
			{ id: 'pumpkin', motion: 'fall', weight: 32, sizeScale: 1.12, spinScale: 0.35, draw: drawPumpkin },
			{ id: 'ghost', motion: 'flutter', weight: 18, sizeScale: 1.1, spinScale: 0.35, draw: drawGhost },
			{ id: 'candy', motion: 'fall', weight: 16, sizeScale: 1.04, spinScale: 0.65, draw: drawCandy },
			{ id: 'bat', motion: 'flutter', weight: 16, sizeScale: 1.08, spinScale: 0.4, draw: drawBat },
			{ id: 'halloweenStar', motion: 'fall', weight: 8, sizeScale: 0.9, spinScale: 0.7, twinkle: true, draw: drawHalloweenStar },
			{ id: 'witchBluePaw', motion: 'flutter', weight: 5, sizeScale: 1.24, spinScale: 0.35, rare: true, twinkle: true, draw: drawWitchBluePaw },
			{ id: 'blackCat', motion: 'fall', weight: 5, sizeScale: 1.2, spinScale: 0.3, rare: true, draw: drawBlackCat },
		],
	},
	'autumn-leaves': {
		id: 'autumn-leaves',
		baseCount: 44,
		minCount: 24,
		maxCount: 145,
		motifs: [
			{ id: 'mapleRed', motion: 'flutter', weight: 36, sizeScale: 1.06, spinScale: 0.8, draw: drawMapleRed },
			{ id: 'ginkgo', motion: 'flutter', weight: 31, sizeScale: 1.0, spinScale: 0.85, draw: drawGinkgo },
			{ id: 'mapleOrange', motion: 'flutter', weight: 28, sizeScale: 1.04, spinScale: 0.8, draw: drawMapleOrange },
			{ id: 'acorn', motion: 'fall', weight: 2.5, sizeScale: 1.04, spinScale: 0.6, rare: true, draw: drawAcorn },
			{ id: 'autumnPaw', motion: 'flutter', weight: 2.5, sizeScale: 1.12, spinScale: 0.5, rare: true, draw: drawAutumnPaw },
		],
	},
};
