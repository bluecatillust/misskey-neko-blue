/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import type { SeasonalEffectPreset } from './seasonal-canvas-effect.js';
import {
	drawBluePaw,
	drawPawBase,
	drawRoundRect,
	drawSkyStar,
	drawSparkle4,
	drawStar5,
} from './seasonal-canvas-effect.js';

// ===== Tanabata Motifs =====

function drawBambooLeaf(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(-0.25);
	const leaves = [
		{ rot: -0.32, len: 38 },
		{ rot: 0.05, len: 44 },
		{ rot: 0.42, len: 34 },
	];
	for (const leaf of leaves) {
		ctx.save();
		ctx.rotate(leaf.rot);
		ctx.fillStyle = isDark ? '#4fd986' : '#2aa65c';
		ctx.beginPath();
		ctx.moveTo(-22, 0);
		ctx.quadraticCurveTo(0, -12, leaf.len, 0);
		ctx.quadraticCurveTo(0, 12, -22, 0);
		ctx.fill();
		ctx.restore();
	}
	ctx.restore();
}

function drawTanzaku(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(0.14);
	const grad = ctx.createLinearGradient(-14, -34, 14, 34);
	grad.addColorStop(0, isDark ? '#ff99bd' : '#f26b9c');
	grad.addColorStop(0.5, isDark ? '#ffe37d' : '#f2bd33');
	grad.addColorStop(1, isDark ? '#80d8ff' : '#3ea6eb');
	ctx.fillStyle = grad;
	drawRoundRect(ctx, -16, -34, 32, 68, 4);
	ctx.fill();
	ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.6)' : 'rgba(80, 90, 110, 0.35)';
	ctx.lineWidth = 2;
	ctx.stroke();

	ctx.fillStyle = '#ffffff';
	ctx.beginPath();
	ctx.arc(0, -24, 3.5, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function drawMilkyStar(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawSparkle4(
		ctx,
		34,
		isDark ? '#fff5b8' : '#e6ab17',
		isDark ? 'rgba(255, 240, 165, 0.8)' : 'rgba(230, 171, 23, 0.3)',
		isDark,
	);
}

function drawPinkStar(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawStar5(
		ctx,
		36,
		16,
		isDark
			? ['#ffe0f0', '#ff8cc6', '#e04892', 'rgba(255, 140, 198, 0.6)', '#ff78bc']
			: ['#ffc2e0', '#eb5e9f', '#bd2f72', 'rgba(189, 47, 114, 0.25)', '#c73a7c'],
		isDark,
	);
}

function drawShootingStar(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(0.45);
	const tailGrad = ctx.createLinearGradient(-46, 0, 18, 0);
	tailGrad.addColorStop(0, 'rgba(130, 220, 255, 0)');
	tailGrad.addColorStop(0.7, isDark ? 'rgba(170, 235, 255, 0.75)' : 'rgba(56, 163, 241, 0.65)');
	tailGrad.addColorStop(1, isDark ? '#fff9c4' : '#f5b82e');
	ctx.strokeStyle = tailGrad;
	ctx.lineWidth = 8;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(-46, 0);
	ctx.lineTo(14, 0);
	ctx.stroke();

	ctx.translate(18, 0);
	drawStar5(
		ctx,
		20,
		9,
		isDark
			? ['#ffffff', '#ffe87d', '#f5b82e', 'rgba(255, 232, 125, 0.8)', '#ffd452']
			: ['#fff4b0', '#f0b429', '#cc840a', 'rgba(204, 132, 10, 0.3)', '#c27c08'],
		isDark,
	);
	ctx.restore();
}

function drawBlueTanzaku(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(-0.12);
	ctx.fillStyle = isDark ? '#58c4ff' : '#2694e6';
	drawRoundRect(ctx, -18, -36, 36, 72, 5);
	ctx.fill();
	ctx.strokeStyle = '#ffffff';
	ctx.lineWidth = 2;
	ctx.stroke();

	ctx.save();
	ctx.translate(0, 6);
	ctx.scale(0.36, 0.36);
	drawPawBase(ctx, ['#ffffff', '#e8f7ff', '#c9ecff'], 'rgba(255, 255, 255, 0.8)', 'transparent', isDark);
	ctx.restore();
	ctx.restore();
}

// ===== Sunflower Motifs =====

function drawSunflowerBig(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	for (let i = 0; i < 12; i++) {
		ctx.save();
		ctx.rotate((i * Math.PI) / 6);
		const grad = ctx.createLinearGradient(0, -14, 0, -44);
		grad.addColorStop(0, isDark ? '#ffa81a' : '#e68c0a');
		grad.addColorStop(1, isDark ? '#ffe34d' : '#f7c61e');
		ctx.fillStyle = grad;
		ctx.beginPath();
		ctx.ellipse(0, -28, 7.5, 16, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
	}
	const centerGrad = ctx.createRadialGradient(-4, -4, 3, 0, 0, 19);
	centerGrad.addColorStop(0, '#8c5832');
	centerGrad.addColorStop(1, '#4a2912');
	ctx.fillStyle = centerGrad;
	ctx.beginPath();
	ctx.arc(0, 0, 18, 0, Math.PI * 2);
	ctx.fill();
}

function drawSunflowerSmall(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.scale(0.78, 0.78);
	drawSunflowerBig(ctx, isDark);
	ctx.restore();
}

function drawSunSpark(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawSparkle4(
		ctx,
		32,
		isDark ? '#ffe873' : '#eba414',
		isDark ? 'rgba(255, 232, 115, 0.75)' : 'rgba(235, 164, 20, 0.3)',
		isDark,
	);
}

function drawStrawHat(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(-0.12);
	ctx.fillStyle = isDark ? '#f5da94' : '#e3be68';
	ctx.strokeStyle = isDark ? 'rgba(255, 244, 210, 0.5)' : '#ad8332';
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.ellipse(0, 10, 42, 16, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();

	ctx.beginPath();
	ctx.arc(0, 4, 24, Math.PI, 0);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();

	ctx.strokeStyle = '#38a3f1';
	ctx.lineWidth = 6;
	ctx.beginPath();
	ctx.moveTo(-23, 3);
	ctx.quadraticCurveTo(0, 10, 23, 3);
	ctx.stroke();
	ctx.restore();
}

function drawHoneybee(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.fillStyle = 'rgba(225, 245, 255, 0.8)';
	ctx.beginPath();
	ctx.ellipse(-6, -16, 12, 17, -0.35, 0, Math.PI * 2);
	ctx.fill();
	ctx.beginPath();
	ctx.ellipse(8, -16, 12, 17, 0.35, 0, Math.PI * 2);
	ctx.fill();

	ctx.fillStyle = isDark ? '#ffe052' : '#f2bd1d';
	ctx.beginPath();
	ctx.ellipse(0, 4, 24, 16, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = '#26242c';
	ctx.fillRect(-10, -11, 6, 30);
	ctx.fillRect(4, -11, 6, 30);
}

// ===== Summer Beach Motifs =====

function drawOceanBubble(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	const radius = 30;
	const grad = ctx.createRadialGradient(-10, -10, 3, 0, 0, radius);
	grad.addColorStop(0, isDark ? 'rgba(230, 250, 255, 0.55)' : 'rgba(255, 255, 255, 0.7)');
	grad.addColorStop(0.65, isDark ? 'rgba(110, 215, 255, 0.22)' : 'rgba(70, 175, 245, 0.22)');
	grad.addColorStop(1, isDark ? 'rgba(180, 238, 255, 0.75)' : 'rgba(42, 148, 225, 0.68)');
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.arc(0, 0, radius, 0, Math.PI * 2);
	ctx.fill();
	ctx.strokeStyle = isDark ? 'rgba(215, 248, 255, 0.8)' : 'rgba(40, 145, 225, 0.6)';
	ctx.lineWidth = 2.2;
	ctx.stroke();

	ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
	ctx.beginPath();
	ctx.ellipse(-10, -11, 7, 4, -0.6, 0, Math.PI * 2);
	ctx.fill();
}

function drawSwimRing(ctx: CanvasRenderingContext2D, stripeColor: string, isDark: boolean): void {
	ctx.lineWidth = 16;
	ctx.strokeStyle = isDark ? '#f8fbff' : '#ffffff';
	ctx.beginPath();
	ctx.arc(0, 0, 26, 0, Math.PI * 2);
	ctx.stroke();

	ctx.strokeStyle = stripeColor;
	for (let i = 0; i < 4; i++) {
		const angle = (i * Math.PI) / 2;
		ctx.beginPath();
		ctx.arc(0, 0, 26, angle, angle + 0.65);
		ctx.stroke();
	}

	ctx.lineWidth = 2;
	ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.45)' : 'rgba(90, 110, 140, 0.4)';
	ctx.beginPath();
	ctx.arc(0, 0, 34, 0, Math.PI * 2);
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(0, 0, 18, 0, Math.PI * 2);
	ctx.stroke();
}

function drawSwimRingRed(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawSwimRing(ctx, isDark ? '#ff5c72' : '#e0354e', isDark);
}

function drawSwimRingBlue(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawSwimRing(ctx, isDark ? '#4fc4ff' : '#218fe0', isDark);
}

function drawSeashell(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	const grad = ctx.createRadialGradient(0, -10, 4, 0, 6, 38);
	grad.addColorStop(0, isDark ? '#fff2e8' : '#ffe6d6');
	grad.addColorStop(1, isDark ? '#f5a6ba' : '#e07a96');
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.moveTo(0, 26);
	ctx.arc(0, 10, 36, -Math.PI * 0.88, -Math.PI * 0.12);
	ctx.closePath();
	ctx.fill();

	ctx.strokeStyle = isDark ? 'rgba(255, 245, 240, 0.65)' : 'rgba(180, 90, 115, 0.45)';
	ctx.lineWidth = 2;
	for (const angle of [-2.2, -1.85, -1.57, -1.28, -0.95]) {
		ctx.beginPath();
		ctx.moveTo(0, 22);
		ctx.lineTo(Math.cos(angle) * 35, 10 + Math.sin(angle) * 35);
		ctx.stroke();
	}
}

function drawStarfish(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawStar5(
		ctx,
		38,
		17,
		isDark
			? ['#ffd9a6', '#ff9466', '#e05838', 'rgba(255, 148, 102, 0.5)', '#e86848']
			: ['#ffc48c', '#f07446', '#c94320', 'rgba(201, 67, 32, 0.22)', '#c94926'],
		isDark,
	);
}

function drawWatermelon(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(-0.18);
	ctx.translate(0, -6);
	ctx.fillStyle = isDark ? '#42c76a' : '#269e4b';
	ctx.beginPath();
	ctx.arc(0, 0, 38, 0, Math.PI);
	ctx.closePath();
	ctx.fill();

	ctx.fillStyle = '#f2fff5';
	ctx.beginPath();
	ctx.arc(0, 0, 33, 0, Math.PI);
	ctx.closePath();
	ctx.fill();

	ctx.fillStyle = isDark ? '#ff576d' : '#e0314b';
	ctx.beginPath();
	ctx.arc(0, 0, 29, 0, Math.PI);
	ctx.closePath();
	ctx.fill();

	ctx.fillStyle = '#242028';
	const seeds = [
		{ x: -13, y: 11 },
		{ x: 0, y: 17 },
		{ x: 13, y: 11 },
	];
	for (const seed of seeds) {
		ctx.beginPath();
		ctx.ellipse(seed.x, seed.y, 2.5, 4.2, 0, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
}

function drawDolphin(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(-0.2);
	const grad = ctx.createLinearGradient(-32, -20, 32, 20);
	grad.addColorStop(0, isDark ? '#a6e5ff' : '#5cc0fa');
	grad.addColorStop(1, isDark ? '#2a8ee0' : '#1867b5');
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.moveTo(36, 4);
	ctx.quadraticCurveTo(22, -26, -12, -16);
	ctx.lineTo(-24, -28);
	ctx.lineTo(-18, -10);
	ctx.quadraticCurveTo(-32, 0, -40, 16);
	ctx.lineTo(-24, 18);
	ctx.lineTo(-34, 28);
	ctx.quadraticCurveTo(-14, 18, 4, 8);
	ctx.quadraticCurveTo(20, 8, 36, 4);
	ctx.closePath();
	ctx.fill();

	ctx.fillStyle = '#ffffff';
	ctx.beginPath();
	ctx.arc(20, -2, 3, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

// ===== Summer Festival & Fireworks Motifs =====

function drawSparkParticle(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawSparkle4(
		ctx,
		30,
		isDark ? '#ffe380' : '#eb9e14',
		isDark ? 'rgba(255, 200, 90, 0.85)' : 'rgba(235, 158, 20, 0.35)',
		isDark,
	);
}

function drawGoldfishShape(
	ctx: CanvasRenderingContext2D,
	stops: readonly [string, string],
): void {
	ctx.save();
	ctx.rotate(-0.15);
	const grad = ctx.createLinearGradient(-34, -12, 32, 12);
	grad.addColorStop(0, stops[0]);
	grad.addColorStop(1, stops[1]);
	ctx.fillStyle = grad;

	ctx.beginPath();
	ctx.moveTo(-12, 0);
	ctx.bezierCurveTo(-30, -28, -44, -18, -34, 0);
	ctx.bezierCurveTo(-44, 18, -30, 28, -12, 0);
	ctx.fill();

	ctx.beginPath();
	ctx.ellipse(10, 0, 24, 15, 0, 0, Math.PI * 2);
	ctx.fill();

	ctx.fillStyle = '#ffffff';
	ctx.beginPath();
	ctx.arc(22, -4, 4, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = '#182030';
	ctx.beginPath();
	ctx.arc(23, -4, 2, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function drawGoldfish(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawGoldfishShape(ctx, isDark ? ['#ff9966', '#ff3d52'] : ['#f26a36', '#d92138']);
}

function drawBlueGoldfish(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawGoldfishShape(ctx, isDark ? ['#a6e8ff', '#268ee6'] : ['#5ec2ff', '#1668b8']);
}

function drawUchiwa(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(0.18);
	ctx.fillStyle = isDark ? '#e6c896' : '#bd9555';
	drawRoundRect(ctx, -4, 14, 8, 28, 3);
	ctx.fill();

	const grad = ctx.createRadialGradient(0, -10, 4, 0, -8, 32);
	grad.addColorStop(0, isDark ? '#a6e5ff' : '#73ccff');
	grad.addColorStop(1, isDark ? '#2a8ee0' : '#1b72c2');
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.ellipse(0, -10, 32, 26, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.strokeStyle = '#ffffff';
	ctx.lineWidth = 2.5;
	ctx.stroke();

	ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
	ctx.lineWidth = 2.2;
	ctx.beginPath();
	ctx.arc(-10, -6, 8, Math.PI, 0);
	ctx.arc(10, -6, 8, Math.PI, 0);
	ctx.stroke();
	ctx.restore();
}

function drawWaterYoyo(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.7)' : 'rgba(90, 110, 140, 0.6)';
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(0, -44);
	ctx.lineTo(0, -28);
	ctx.stroke();

	const grad = ctx.createRadialGradient(-10, -4, 4, 0, 4, 32);
	grad.addColorStop(0, isDark ? '#9be8ff' : '#66cbff');
	grad.addColorStop(0.55, isDark ? '#42a8f5' : '#248cd6');
	grad.addColorStop(1, isDark ? '#1e6ec2' : '#1458a3');
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.arc(0, 4, 30, 0, Math.PI * 2);
	ctx.fill();

	ctx.strokeStyle = isDark ? '#ffe878' : '#ffdd59';
	ctx.lineWidth = 3.2;
	ctx.beginPath();
	ctx.moveTo(-26, 2);
	ctx.quadraticCurveTo(0, -10, 26, 2);
	ctx.stroke();

	ctx.strokeStyle = isDark ? '#ff82a9' : '#ff6699';
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.moveTo(-24, 14);
	ctx.quadraticCurveTo(0, 2, 24, 14);
	ctx.stroke();
}

function drawLantern(ctx: CanvasRenderingContext2D, _isDark: boolean): void {
	ctx.fillStyle = '#242938';
	drawRoundRect(ctx, -16, -34, 32, 7, 3);
	ctx.fill();
	drawRoundRect(ctx, -16, 27, 32, 7, 3);
	ctx.fill();

	const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 30);
	grad.addColorStop(0, '#ff9aa8');
	grad.addColorStop(0.6, '#eb3952');
	grad.addColorStop(1, '#a61428');
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.ellipse(0, 0, 26, 30, 0, 0, Math.PI * 2);
	ctx.fill();

	ctx.strokeStyle = 'rgba(255, 220, 180, 0.45)';
	ctx.lineWidth = 1.8;
	for (const ly of [-12, 0, 12]) {
		ctx.beginPath();
		ctx.moveTo(-24, ly);
		ctx.quadraticCurveTo(0, ly + 4, 24, ly);
		ctx.stroke();
	}
}

export const SUMMER_SEASONAL_PRESETS: Record<
	'tanabata' | 'sunflower' | 'summer-beach' | 'summer-festival',
	SeasonalEffectPreset
> = {
	'tanabata': {
		id: 'tanabata',
		baseCount: 46,
		minCount: 26,
		maxCount: 150,
		motifs: [
			{ id: 'milkyStar', motion: 'fall', weight: 32, sizeScale: 0.82, spinScale: 0.5, twinkle: true, draw: drawMilkyStar },
			{ id: 'skyStar', motion: 'fall', weight: 18, sizeScale: 0.9, spinScale: 0.6, twinkle: true, draw: drawSkyStar },
			{ id: 'pinkStar', motion: 'fall', weight: 16, sizeScale: 0.9, spinScale: 0.6, twinkle: true, draw: drawPinkStar },
			{ id: 'bambooLeaf', motion: 'breeze', weight: 16, sizeScale: 1.12, spinScale: 0.2, draw: drawBambooLeaf },
			{ id: 'tanzaku', motion: 'breeze', weight: 13, sizeScale: 1.14, spinScale: 0.18, draw: drawTanzaku },
			{ id: 'shootingStar', motion: 'shoot', weight: 2.5, sizeScale: 1.32, spinScale: 0, rare: true, twinkle: true, draw: drawShootingStar },
			{ id: 'blueTanzaku', motion: 'breeze', weight: 2.5, sizeScale: 1.16, spinScale: 0.16, rare: true, draw: drawBlueTanzaku },
		],
	},
	'sunflower': {
		id: 'sunflower',
		baseCount: 42,
		minCount: 24,
		maxCount: 140,
		motifs: [
			{ id: 'sunflowerSmall', motion: 'flutter', weight: 34, sizeScale: 0.96, spinScale: 0.45, draw: drawSunflowerSmall },
			{ id: 'sunflowerBig', motion: 'fall', weight: 24, sizeScale: 1.16, spinScale: 0.35, draw: drawSunflowerBig },
			{ id: 'sunSpark', motion: 'rise', weight: 24, sizeScale: 0.82, spinScale: 0.45, twinkle: true, draw: drawSunSpark },
			{ id: 'oceanBubble', motion: 'rise', weight: 13, sizeScale: 0.84, spinScale: 0.1, draw: drawOceanBubble },
			{ id: 'strawHat', motion: 'flutter', weight: 2.5, sizeScale: 1.22, spinScale: 0.3, rare: true, draw: drawStrawHat },
			{ id: 'honeybee', motion: 'breeze', weight: 2.5, sizeScale: 1.04, spinScale: 0.15, rare: true, draw: drawHoneybee },
		],
	},
	'summer-beach': {
		id: 'summer-beach',
		baseCount: 46,
		minCount: 24,
		maxCount: 150,
		motifs: [
			{ id: 'oceanBubble', motion: 'rise', weight: 40, sizeScale: 0.92, spinScale: 0.08, twinkle: true, draw: drawOceanBubble },
			{ id: 'seashell', motion: 'fall', weight: 18, sizeScale: 1.0, spinScale: 0.45, draw: drawSeashell },
			{ id: 'starfish', motion: 'fall', weight: 14, sizeScale: 0.98, spinScale: 0.4, draw: drawStarfish },
			{ id: 'swimRingRed', motion: 'flutter', weight: 13, sizeScale: 1.08, spinScale: 0.4, draw: drawSwimRingRed },
			{ id: 'watermelon', motion: 'fall', weight: 10, sizeScale: 1.08, spinScale: 0.4, draw: drawWatermelon },
			{ id: 'swimRingBlue', motion: 'flutter', weight: 2.5, sizeScale: 1.12, spinScale: 0.4, rare: true, draw: drawSwimRingBlue },
			{ id: 'dolphin', motion: 'breeze', weight: 2.5, sizeScale: 1.26, spinScale: 0.1, rare: true, draw: drawDolphin },
		],
	},
	'summer-festival': {
		id: 'summer-festival',
		baseCount: 44,
		minCount: 24,
		maxCount: 145,
		fireworks: true,
		motifs: [
			{ id: 'sparkParticle', motion: 'rise', weight: 36, sizeScale: 0.82, spinScale: 0.55, twinkle: true, draw: drawSparkParticle },
			{ id: 'goldfish', motion: 'breeze', weight: 20, sizeScale: 1.14, spinScale: 0.12, draw: drawGoldfish },
			{ id: 'waterYoyo', motion: 'fall', weight: 16, sizeScale: 1.06, spinScale: 0.3, draw: drawWaterYoyo },
			{ id: 'uchiwa', motion: 'flutter', weight: 13, sizeScale: 1.12, spinScale: 0.35, draw: drawUchiwa },
			{ id: 'lantern', motion: 'fall', weight: 10, sizeScale: 1.08, spinScale: 0.2, twinkle: true, draw: drawLantern },
			{ id: 'blueGoldfish', motion: 'breeze', weight: 2.5, sizeScale: 1.18, spinScale: 0.12, rare: true, draw: drawBlueGoldfish },
			{ id: 'bluePaw', motion: 'flutter', weight: 2.5, sizeScale: 1.1, spinScale: 0.45, rare: true, twinkle: true, draw: drawBluePaw },
		],
	},
};
