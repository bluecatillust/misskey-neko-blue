/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import type { SeasonalEffectPreset } from './seasonal-canvas-effect.js';
import {
	drawBlossom5,
	drawBluePaw,
	drawGoldStar,
	drawHeartShape,
	drawPawBase,
	drawRoundRect,
	drawSkyStar,
} from './seasonal-canvas-effect.js';

// ===== Christmas Motifs =====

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

function drawHollyLeaves(ctx: CanvasRenderingContext2D, isDark: boolean): void {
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

	drawLeaf(-42);
	drawLeaf(42);
}

function drawChristmasHolly(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.translate(0, -14);
	drawHollyLeaves(ctx, isDark);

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

function drawSetsubunHolly(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.translate(0, -16);
	drawHollyLeaves(ctx, isDark);

	// Small wooden stem at the base (no red Christmas berries)
	ctx.strokeStyle = isDark ? '#a6d99a' : '#2d6e42';
	ctx.lineWidth = 3.5;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(0, -6);
	ctx.lineTo(0, 8);
	ctx.stroke();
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

// ===== New Year Motifs =====

function drawPlumRed(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawBlossom5(
		ctx,
		isDark ? ['#ff9cb4', '#e83e68'] : ['#ff7b9b', '#d12650'],
		'#ffd447',
		isDark ? 'rgba(255, 220, 232, 0.5)' : '#b51d42',
		isDark,
	);
}

function drawPlumWhite(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawBlossom5(
		ctx,
		isDark ? ['#ffffff', '#ffdce8'] : ['#fff8fa', '#f2cad8'],
		'#ffcb3d',
		isDark ? 'rgba(255, 210, 225, 0.6)' : '#c78aa0',
		isDark,
	);
}

function drawGoldLeaf(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(0.4);
	const grad = ctx.createLinearGradient(-22, -18, 24, 18);
	grad.addColorStop(0, isDark ? '#fff7bd' : '#ffe880');
	grad.addColorStop(0.5, isDark ? '#ffd452' : '#ebb01e');
	grad.addColorStop(1, isDark ? '#d99316' : '#bd7b08');
	ctx.shadowColor = isDark ? 'rgba(255, 215, 90, 0.55)' : 'rgba(189, 123, 8, 0.22)';
	ctx.shadowBlur = isDark ? 8 : 3;
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.moveTo(-24, -14);
	ctx.lineTo(18, -22);
	ctx.lineTo(26, 12);
	ctx.lineTo(-16, 22);
	ctx.closePath();
	ctx.fill();
	ctx.restore();
}

function drawKoma(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(-0.2);
	ctx.strokeStyle = isDark ? '#ffe39e' : '#b88228';
	ctx.lineWidth = 6;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(0, -34);
	ctx.lineTo(0, 36);
	ctx.stroke();

	const grad = ctx.createLinearGradient(-34, -8, 34, 14);
	grad.addColorStop(0, isDark ? '#ff6478' : '#e0354c');
	grad.addColorStop(0.5, isDark ? '#ffd966' : '#ebb323');
	grad.addColorStop(1, isDark ? '#4dc4ff' : '#248cd6');
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.ellipse(0, 0, 34, 14, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.6)' : 'rgba(60, 40, 20, 0.35)';
	ctx.lineWidth = 2;
	ctx.stroke();

	ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
	ctx.lineWidth = 2.5;
	ctx.beginPath();
	ctx.ellipse(0, 0, 20, 7.5, 0, 0, Math.PI * 2);
	ctx.stroke();
	ctx.restore();
}

function drawHane(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.translate(0, 8);
	const feathers = [
		{ ang: -0.45, color: isDark ? '#ff748c' : '#e03c58' },
		{ ang: 0, color: isDark ? '#ffd95e' : '#e6a817' },
		{ ang: 0.45, color: isDark ? '#66cfff' : '#2b9be8' },
	];
	for (const feather of feathers) {
		ctx.save();
		ctx.rotate(feather.ang);
		ctx.fillStyle = feather.color;
		ctx.beginPath();
		ctx.ellipse(0, -24, 10, 22, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
	}
	ctx.fillStyle = '#242938';
	ctx.beginPath();
	ctx.arc(0, 12, 11, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
	ctx.beginPath();
	ctx.arc(-3, 9, 3, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function drawKagamimochi(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.translate(0, 4);
	ctx.fillStyle = isDark ? '#e8c18b' : '#c99754';
	drawRoundRect(ctx, -32, 18, 64, 14, 4);
	ctx.fill();

	ctx.fillStyle = isDark ? '#f8fbff' : '#ffffff';
	ctx.strokeStyle = isDark ? 'rgba(195, 210, 230, 0.6)' : 'rgba(130, 145, 170, 0.65)';
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.ellipse(0, 10, 32, 14, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	ctx.beginPath();
	ctx.ellipse(0, -6, 23, 12, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();

	ctx.fillStyle = isDark ? '#ff9f33' : '#eb7e14';
	ctx.beginPath();
	ctx.arc(0, -22, 11, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = '#38b55d';
	ctx.beginPath();
	ctx.ellipse(6, -33, 6, 3.2, -0.5, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function drawBlueManekiNeko(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.translate(0, 6);
	const bodyGrad = ctx.createRadialGradient(-8, -12, 4, 0, 4, 42);
	bodyGrad.addColorStop(0, isDark ? '#9ee3ff' : '#73ceff');
	bodyGrad.addColorStop(0.6, isDark ? '#45b7f7' : '#2695e6');
	bodyGrad.addColorStop(1, '#176ec2');
	ctx.fillStyle = bodyGrad;
	ctx.strokeStyle = isDark ? 'rgba(220, 246, 255, 0.6)' : 'rgba(18, 86, 156, 0.45)';
	ctx.lineWidth = 2;

	ctx.beginPath();
	ctx.moveTo(-24, -14);
	ctx.lineTo(-28, -36);
	ctx.lineTo(-8, -24);
	ctx.moveTo(24, -14);
	ctx.lineTo(28, -36);
	ctx.lineTo(8, -24);
	ctx.fill();
	ctx.stroke();

	ctx.beginPath();
	ctx.ellipse(0, 6, 28, 28, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();

	ctx.beginPath();
	ctx.ellipse(-26, -2, 8.5, 14, -0.35, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();

	ctx.strokeStyle = '#e8354c';
	ctx.lineWidth = 5;
	ctx.beginPath();
	ctx.moveTo(-18, 12);
	ctx.quadraticCurveTo(0, 18, 18, 12);
	ctx.stroke();
	ctx.fillStyle = '#ffd64d';
	ctx.beginPath();
	ctx.arc(0, 18, 6.5, 0, Math.PI * 2);
	ctx.fill();

	ctx.strokeStyle = '#182438';
	ctx.lineWidth = 2.6;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.arc(-9, -4, 4, Math.PI, 0);
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(9, -4, 4, Math.PI, 0);
	ctx.stroke();
	ctx.restore();
}

// ===== Setsubun Motifs =====

function drawFukuMame(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	const beans = [
		{ x: -12, y: -6, rot: -0.3 },
		{ x: 14, y: -4, rot: 0.4 },
		{ x: 0, y: 14, rot: 0.1 },
	];
	for (const bean of beans) {
		ctx.save();
		ctx.translate(bean.x, bean.y);
		ctx.rotate(bean.rot);
		const grad = ctx.createRadialGradient(-3, -3, 2, 0, 0, 14);
		grad.addColorStop(0, isDark ? '#fff2c4' : '#f7e1a0');
		grad.addColorStop(1, isDark ? '#d9ad5b' : '#bd8a36');
		ctx.fillStyle = grad;
		ctx.strokeStyle = isDark ? 'rgba(255, 244, 210, 0.4)' : '#946820';
		ctx.lineWidth = 1.6;
		ctx.beginPath();
		ctx.ellipse(0, 0, 13, 10, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
		ctx.restore();
	}
}

function drawEhomaki(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(-0.35);
	ctx.fillStyle = isDark ? '#2a3340' : '#242c38';
	ctx.strokeStyle = isDark ? 'rgba(200, 220, 245, 0.45)' : 'rgba(20, 28, 40, 0.6)';
	ctx.lineWidth = 2;
	drawRoundRect(ctx, -34, -18, 56, 36, 12);
	ctx.fill();
	ctx.stroke();

	ctx.fillStyle = '#ffffff';
	ctx.beginPath();
	ctx.ellipse(20, 0, 14, 18, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();

	ctx.fillStyle = '#ffd447';
	ctx.beginPath();
	ctx.arc(17, -5, 4.5, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = '#38b55d';
	ctx.beginPath();
	ctx.arc(24, 3, 4.5, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = '#ff5a6e';
	ctx.beginPath();
	ctx.arc(17, 6, 4, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function drawRedOni(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.translate(0, 5);
	ctx.fillStyle = '#ffd652';
	ctx.beginPath();
	ctx.moveTo(-18, -18);
	ctx.lineTo(-24, -40);
	ctx.lineTo(-6, -24);
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(18, -18);
	ctx.lineTo(24, -40);
	ctx.lineTo(6, -24);
	ctx.fill();

	ctx.fillStyle = isDark ? '#ff596c' : '#de2f45';
	ctx.beginPath();
	ctx.arc(0, 2, 28, 0, Math.PI * 2);
	ctx.fill();

	ctx.fillStyle = '#ffd652';
	for (const hx of [-14, 0, 14]) {
		ctx.beginPath();
		ctx.arc(hx, -20, 8, 0, Math.PI * 2);
		ctx.fill();
	}

	ctx.fillStyle = '#ffffff';
	ctx.beginPath();
	ctx.arc(-10, -2, 5.5, 0, Math.PI * 2);
	ctx.arc(10, -2, 5.5, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = '#1b2030';
	ctx.beginPath();
	ctx.arc(-10, -2, 2.8, 0, Math.PI * 2);
	ctx.arc(10, -2, 2.8, 0, Math.PI * 2);
	ctx.fill();

	ctx.strokeStyle = '#1b2030';
	ctx.lineWidth = 2.6;
	ctx.beginPath();
	ctx.arc(0, 10, 10, 0.15, Math.PI - 0.15);
	ctx.stroke();

	ctx.fillStyle = '#ffffff';
	ctx.beginPath();
	ctx.moveTo(-8, 12);
	ctx.lineTo(-5, 19);
	ctx.lineTo(-2, 13);
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(8, 12);
	ctx.lineTo(5, 19);
	ctx.lineTo(2, 13);
	ctx.fill();
	ctx.restore();
}

function drawBlueOni(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.translate(0, 5);
	ctx.fillStyle = '#ffd652';
	ctx.beginPath();
	ctx.moveTo(-8, -22);
	ctx.lineTo(0, -42);
	ctx.lineTo(8, -22);
	ctx.fill();

	ctx.fillStyle = isDark ? '#58c0ff' : '#268ee0';
	ctx.beginPath();
	ctx.arc(0, 2, 28, 0, Math.PI * 2);
	ctx.fill();

	ctx.fillStyle = '#fff0a6';
	for (const hx of [-14, 0, 14]) {
		ctx.beginPath();
		ctx.arc(hx, -20, 8, 0, Math.PI * 2);
		ctx.fill();
	}

	ctx.fillStyle = '#ffffff';
	ctx.beginPath();
	ctx.arc(-10, -2, 5.5, 0, Math.PI * 2);
	ctx.arc(10, -2, 5.5, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = '#1b2030';
	ctx.beginPath();
	ctx.arc(-10, -2, 2.8, 0, Math.PI * 2);
	ctx.arc(10, -2, 2.8, 0, Math.PI * 2);
	ctx.fill();

	ctx.strokeStyle = '#1b2030';
	ctx.lineWidth = 2.5;
	ctx.beginPath();
	ctx.arc(0, 10, 9, 0.15, Math.PI - 0.15);
	ctx.stroke();
	ctx.restore();
}

function drawOniBluePaw(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawBluePaw(ctx, isDark);
	ctx.fillStyle = '#ffd64d';
	ctx.strokeStyle = '#b87c0a';
	ctx.lineWidth = 1.8;
	ctx.beginPath();
	ctx.moveTo(-18, -32);
	ctx.lineTo(-25, -48);
	ctx.lineTo(-8, -35);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(18, -32);
	ctx.lineTo(25, -48);
	ctx.lineTo(8, -35);
	ctx.closePath();
	ctx.fill();
	ctx.stroke();
}

// ===== Valentine Motifs =====

function drawPinkHeart(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawHeartShape(
		ctx,
		0.96,
		isDark ? ['#ffb3cc', '#ff5c93', '#c92660'] : ['#ff96b8', '#eb3f7a', '#b31d52'],
		isDark ? 'rgba(255, 220, 235, 0.5)' : '#a81c4c',
		'rgba(255, 92, 147, 0.45)',
		isDark,
	);
}

function drawSoftHeart(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawHeartShape(
		ctx,
		0.78,
		isDark ? ['#fff0f6', '#ffc2d9', '#f280ab'] : ['#ffe0ec', '#ff9ec2', '#d95b8b'],
		isDark ? 'rgba(255, 235, 244, 0.5)' : '#c7527f',
		'rgba(255, 170, 205, 0.4)',
		isDark,
	);
}

function drawChocolate(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(-0.12);
	const grad = ctx.createLinearGradient(-30, -24, 30, 24);
	grad.addColorStop(0, isDark ? '#9e6647' : '#804d32');
	grad.addColorStop(1, isDark ? '#5c341f' : '#4a2614');
	ctx.fillStyle = grad;
	drawRoundRect(ctx, -30, -24, 60, 48, 8);
	ctx.fill();
	ctx.strokeStyle = isDark ? 'rgba(255, 220, 185, 0.45)' : '#3b1c0e';
	ctx.lineWidth = 2;
	ctx.stroke();

	ctx.strokeStyle = isDark ? '#ff9ec4' : '#ff85b5';
	ctx.lineWidth = 3.6;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(-22, -10);
	ctx.quadraticCurveTo(-8, -18, 0, -6);
	ctx.quadraticCurveTo(8, 6, 22, -4);
	ctx.moveTo(-20, 8);
	ctx.quadraticCurveTo(-4, 0, 8, 12);
	ctx.quadraticCurveTo(16, 18, 22, 10);
	ctx.stroke();
	ctx.restore();
}

function drawValentineRibbon(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.fillStyle = isDark ? '#ff698e' : '#e03a66';
	ctx.strokeStyle = isDark ? 'rgba(255, 220, 232, 0.5)' : '#a61c42';
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.ellipse(-18, -4, 18, 12, -0.35, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	ctx.beginPath();
	ctx.ellipse(18, -4, 18, 12, 0.35, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(-6, 4);
	ctx.lineTo(-18, 30);
	ctx.lineTo(-6, 24);
	ctx.lineTo(0, 6);
	ctx.closePath();
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(6, 4);
	ctx.lineTo(18, 30);
	ctx.lineTo(6, 24);
	ctx.lineTo(0, 6);
	ctx.closePath();
	ctx.fill();
	ctx.beginPath();
	ctx.arc(0, -2, 8, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
}

function drawPawChoco(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawPawBase(
		ctx,
		isDark ? ['#b57957', '#7d4a2d', '#4f2a16'] : ['#995e3d', '#693a20', '#422110'],
		isDark ? 'rgba(255, 215, 180, 0.5)' : 'rgba(66, 33, 16, 0.5)',
		'rgba(160, 95, 55, 0.4)',
		isDark,
	);
}

function drawBlueRibbonHeart(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawHeartShape(
		ctx,
		0.96,
		isDark ? ['#9ee3ff', '#45b7f7', '#1a75cc'] : ['#6bc8ff', '#2694e6', '#145ea8'],
		isDark ? 'rgba(220, 245, 255, 0.6)' : '#125394',
		'rgba(69, 183, 247, 0.5)',
		isDark,
	);
}

// ===== Cat Day Motifs =====

function drawLightBluePaw(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	drawPawBase(
		ctx,
		isDark ? ['#d9f4ff', '#8cdbff', '#46aef5'] : ['#a8e3ff', '#5ec0ff', '#298ee0'],
		isDark ? 'rgba(235, 250, 255, 0.6)' : 'rgba(30, 115, 195, 0.4)',
		'rgba(140, 219, 255, 0.55)',
		isDark,
	);
}

function drawCatSilhouette(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.translate(0, 4);
	const grad = ctx.createRadialGradient(-8, -10, 4, 0, 4, 40);
	grad.addColorStop(0, isDark ? '#8ce0ff' : '#4ab5fa');
	grad.addColorStop(1, isDark ? '#278ce0' : '#1868ba');
	ctx.fillStyle = grad;
	ctx.shadowColor = isDark ? 'rgba(100, 205, 255, 0.55)' : 'rgba(24, 104, 186, 0.22)';
	ctx.shadowBlur = isDark ? 9 : 4;

	ctx.beginPath();
	ctx.moveTo(-28, -6);
	ctx.lineTo(-32, -36);
	ctx.lineTo(-10, -22);
	ctx.quadraticCurveTo(0, -26, 10, -22);
	ctx.lineTo(32, -36);
	ctx.lineTo(28, -6);
	ctx.bezierCurveTo(36, 14, 22, 32, 0, 32);
	ctx.bezierCurveTo(-22, 32, -36, 14, -28, -6);
	ctx.closePath();
	ctx.fill();
	ctx.shadowBlur = 0;

	ctx.fillStyle = '#fff5b8';
	ctx.beginPath();
	ctx.arc(-11, 2, 4.2, 0, Math.PI * 2);
	ctx.arc(11, 2, 4.2, 0, Math.PI * 2);
	ctx.fill();

	ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
	ctx.lineWidth = 2;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(-24, 6);
	ctx.lineTo(-38, 3);
	ctx.moveTo(-24, 12);
	ctx.lineTo(-38, 14);
	ctx.moveTo(24, 6);
	ctx.lineTo(38, 3);
	ctx.moveTo(24, 12);
	ctx.lineTo(38, 14);
	ctx.stroke();
	ctx.restore();
}

function drawCatBell(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	const grad = ctx.createRadialGradient(-8, -10, 4, 0, 0, 32);
	grad.addColorStop(0, '#fff7bd');
	grad.addColorStop(0.55, '#ffd452');
	grad.addColorStop(1, '#cc890e');
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.arc(0, 2, 28, 0, Math.PI * 2);
	ctx.fill();
	ctx.strokeStyle = isDark ? 'rgba(255, 246, 195, 0.6)' : '#a16a06';
	ctx.lineWidth = 2;
	ctx.stroke();

	ctx.strokeStyle = '#9e6206';
	ctx.lineWidth = 3.5;
	ctx.beginPath();
	ctx.moveTo(-26, 4);
	ctx.quadraticCurveTo(0, 12, 26, 4);
	ctx.stroke();

	ctx.fillStyle = '#5c3804';
	ctx.beginPath();
	ctx.arc(0, 16, 5.5, 0, Math.PI * 2);
	ctx.fill();

	ctx.strokeStyle = '#ffd452';
	ctx.lineWidth = 4;
	ctx.beginPath();
	ctx.arc(0, -28, 7, 0, Math.PI * 2);
	ctx.stroke();
}

function drawFish(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	ctx.save();
	ctx.rotate(-0.15);
	const grad = ctx.createLinearGradient(-34, -14, 34, 14);
	grad.addColorStop(0, isDark ? '#a8e8ff' : '#66c4ff');
	grad.addColorStop(1, isDark ? '#389ee8' : '#1b72c2');
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.moveTo(34, 0);
	ctx.quadraticCurveTo(10, -24, -18, -8);
	ctx.lineTo(-36, -20);
	ctx.lineTo(-30, 0);
	ctx.lineTo(-36, 20);
	ctx.lineTo(-18, 8);
	ctx.quadraticCurveTo(10, 24, 34, 0);
	ctx.closePath();
	ctx.fill();

	ctx.fillStyle = '#ffffff';
	ctx.beginPath();
	ctx.arc(18, -3, 4.2, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = '#182438';
	ctx.beginPath();
	ctx.arc(19, -3, 2, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
}

function drawYarnBall(ctx: CanvasRenderingContext2D, isDark: boolean): void {
	const grad = ctx.createRadialGradient(-8, -10, 4, 0, 0, 30);
	grad.addColorStop(0, isDark ? '#ffb5d2' : '#ff8fb8');
	grad.addColorStop(1, isDark ? '#d94884' : '#bf2d6a');
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.arc(0, 0, 28, 0, Math.PI * 2);
	ctx.fill();

	ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
	ctx.lineWidth = 2.6;
	ctx.beginPath();
	ctx.arc(-8, -4, 22, -0.7, 1.4);
	ctx.stroke();
	ctx.beginPath();
	ctx.arc(10, 8, 20, 2.2, 4.4);
	ctx.stroke();

	ctx.strokeStyle = isDark ? '#ff99c2' : '#d94884';
	ctx.lineWidth = 3.2;
	ctx.lineCap = 'round';
	ctx.beginPath();
	ctx.moveTo(20, 18);
	ctx.bezierCurveTo(32, 24, 36, 12, 42, 22);
	ctx.stroke();
}

export const WINTER_SEASONAL_PRESETS: Record<
	'new-year' | 'setsubun' | 'valentine' | 'cat-day' | 'christmas' | 'christmas-eve',
	SeasonalEffectPreset
> = {
	'new-year': {
		id: 'new-year',
		baseCount: 44,
		minCount: 24,
		maxCount: 145,
		motifs: [
			{ id: 'goldLeaf', motion: 'flutter', weight: 30, sizeScale: 0.78, spinScale: 0.95, twinkle: true, draw: drawGoldLeaf },
			{ id: 'koma', motion: 'fall', weight: 22, sizeScale: 1.05, spinScale: 0.8, draw: drawKoma },
			{ id: 'hane', motion: 'flutter', weight: 20, sizeScale: 1.08, spinScale: 0.6, draw: drawHane },
			{ id: 'kagamimochi', motion: 'fall', weight: 15, sizeScale: 1.15, spinScale: 0.25, draw: drawKagamimochi },
			{ id: 'plumRed', motion: 'flutter', weight: 5, sizeScale: 0.96, spinScale: 0.55, draw: drawPlumRed },
			{ id: 'plumWhite', motion: 'flutter', weight: 4, sizeScale: 0.94, spinScale: 0.55, draw: drawPlumWhite },
			{ id: 'blueManekiNeko', motion: 'fall', weight: 4, sizeScale: 1.22, spinScale: 0.3, rare: true, draw: drawBlueManekiNeko },
		],
	},
	'setsubun': {
		id: 'setsubun',
		baseCount: 42,
		minCount: 24,
		maxCount: 140,
		motifs: [
			{ id: 'fukuMame', motion: 'fall', weight: 46, sizeScale: 0.86, spinScale: 0.95, draw: drawFukuMame },
			{ id: 'setsubunHolly', motion: 'flutter', weight: 18, sizeScale: 1.0, spinScale: 0.6, draw: drawSetsubunHolly },
			{ id: 'ehomaki', motion: 'fall', weight: 13, sizeScale: 1.12, spinScale: 0.45, draw: drawEhomaki },
			{ id: 'redOni', motion: 'fall', weight: 9, sizeScale: 1.12, spinScale: 0.35, draw: drawRedOni },
			{ id: 'blueOni', motion: 'fall', weight: 9, sizeScale: 1.12, spinScale: 0.35, draw: drawBlueOni },
			{ id: 'oniBluePaw', motion: 'fall', weight: 5, sizeScale: 1.2, spinScale: 0.4, rare: true, twinkle: true, draw: drawOniBluePaw },
		],
	},
	'valentine': {
		id: 'valentine',
		baseCount: 44,
		minCount: 24,
		maxCount: 145,
		motifs: [
			{ id: 'pinkHeart', motion: 'flutter', weight: 42, sizeScale: 0.96, spinScale: 0.45, draw: drawPinkHeart },
			{ id: 'softHeart', motion: 'flutter', weight: 30, sizeScale: 0.86, spinScale: 0.5, draw: drawSoftHeart },
			{ id: 'valentineRibbon', motion: 'flutter', weight: 11, sizeScale: 1.06, spinScale: 0.5, draw: drawValentineRibbon },
			{ id: 'chocolate', motion: 'fall', weight: 7, sizeScale: 1.05, spinScale: 0.4, draw: drawChocolate },
			{ id: 'goldStar', motion: 'fall', weight: 5, sizeScale: 0.82, spinScale: 0.65, twinkle: true, draw: drawGoldStar },
			{ id: 'pawChoco', motion: 'fall', weight: 2.5, sizeScale: 1.16, spinScale: 0.4, rare: true, draw: drawPawChoco },
			{ id: 'blueRibbonHeart', motion: 'flutter', weight: 2.5, sizeScale: 1.14, spinScale: 0.4, rare: true, twinkle: true, draw: drawBlueRibbonHeart },
		],
	},
	'cat-day': {
		id: 'cat-day',
		baseCount: 48,
		minCount: 26,
		maxCount: 155,
		motifs: [
			{ id: 'bluePaw', motion: 'flutter', weight: 28, sizeScale: 1.05, spinScale: 0.5, twinkle: true, draw: drawBluePaw },
			{ id: 'lightBluePaw', motion: 'flutter', weight: 22, sizeScale: 0.94, spinScale: 0.55, draw: drawLightBluePaw },
			{ id: 'skyStar', motion: 'fall', weight: 16, sizeScale: 0.84, spinScale: 0.65, twinkle: true, draw: drawSkyStar },
			{ id: 'catSilhouette', motion: 'fall', weight: 12, sizeScale: 1.15, spinScale: 0.35, draw: drawCatSilhouette },
			{ id: 'catBell', motion: 'fall', weight: 8, sizeScale: 0.96, spinScale: 0.45, draw: drawCatBell },
			{ id: 'fish', motion: 'breeze', weight: 7, sizeScale: 1.12, spinScale: 0.2, rare: true, draw: drawFish },
			{ id: 'yarnBall', motion: 'fall', weight: 7, sizeScale: 1.06, spinScale: 0.8, rare: true, draw: drawYarnBall },
		],
	},
	'christmas': {
		id: 'christmas',
		baseCount: 42,
		minCount: 24,
		maxCount: 140,
		motifs: [
			{ id: 'snowflake', motion: 'fall', weight: 42, sizeScale: 0.92, spinScale: 0.55, draw: drawSnowflake },
			{ id: 'star', motion: 'fall', weight: 23, sizeScale: 0.88, spinScale: 0.7, twinkle: true, draw: drawGoldStar },
			{ id: 'ornament', motion: 'fall', weight: 11, sizeScale: 1.05, spinScale: 0.35, draw: drawOrnament },
			{ id: 'holly', motion: 'fall', weight: 10, sizeScale: 1.12, spinScale: 0.65, draw: drawChristmasHolly },
			{ id: 'bell', motion: 'fall', weight: 9, sizeScale: 1.08, spinScale: 0.45, draw: drawBell },
			{ id: 'santaHat', motion: 'fall', weight: 2.5, sizeScale: 1.18, spinScale: 0.45, rare: true, draw: drawSantaHat },
			{ id: 'bluePaw', motion: 'fall', weight: 2.5, sizeScale: 1.12, spinScale: 0.5, rare: true, twinkle: true, draw: drawBluePaw },
		],
	},
	'christmas-eve': {
		id: 'christmas-eve',
		baseCount: 54,
		minCount: 30,
		maxCount: 180,
		special: true,
		motifs: [
			{ id: 'snowflake', motion: 'fall', weight: 28, sizeScale: 0.92, spinScale: 0.55, draw: drawSnowflake },
			{ id: 'star', motion: 'fall', weight: 24, sizeScale: 0.88, spinScale: 0.7, twinkle: true, draw: drawGoldStar },
			{ id: 'ornament', motion: 'fall', weight: 14, sizeScale: 1.05, spinScale: 0.35, draw: drawOrnament },
			{ id: 'holly', motion: 'fall', weight: 12, sizeScale: 1.12, spinScale: 0.65, draw: drawChristmasHolly },
			{ id: 'bell', motion: 'fall', weight: 12, sizeScale: 1.08, spinScale: 0.45, draw: drawBell },
			{ id: 'santaHat', motion: 'fall', weight: 5, sizeScale: 1.18, spinScale: 0.45, rare: true, draw: drawSantaHat },
			{ id: 'bluePaw', motion: 'fall', weight: 5, sizeScale: 1.12, spinScale: 0.5, rare: true, twinkle: true, draw: drawBluePaw },
		],
	},
};
