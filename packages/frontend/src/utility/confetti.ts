/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import * as os from '@/os.js';
import { prefer } from '@/preferences.js';
import {
	CONFETTI_MAX_DT_SECONDS,
	CONFETTI_PREVIEW_QUERY_PARAM,
	DEFAULT_CONFETTI_DURATION_MS,
	buildCelebrationSchedule,
	computeConfettiViewportTuning,
	drawConfettiParticles,
	parseConfettiPreviewQuery,
	spawnBurstParticles,
	spawnShowerParticles,
	stepConfettiParticles,
} from './confetti-core.js';
import type {
	ConfettiBurstEvent,
	ConfettiParticle,
	ConfettiPreviewMode,
	ConfettiViewportTuning,
} from './confetti-core.js';

export {
	CONFETTI_PREVIEW_QUERY_PARAM,
	DEFAULT_CONFETTI_DURATION_MS,
	parseConfettiPreviewQuery,
};
export type { ConfettiPreviewMode };

type ScheduledWave = {
	readonly fireAtMs: number;
	readonly event: ConfettiBurstEvent;
};

type ActiveConfettiSession = {
	canvas: HTMLCanvasElement;
	ctx: CanvasRenderingContext2D;
	width: number;
	height: number;
	dpr: number;
	tuning: ConfettiViewportTuning;
	particles: ConfettiParticle[];
	pendingWaves: ScheduledWave[];
	elapsedMs: number;
	showerEndAtMs: number;
	nextShowerAtMs: number;
	rafId: number | null;
	lastFrameMs: number;
	onResize: () => void;
};

const SHOWER_INTERVAL_MS = 115;
const SHOWER_BATCH_COUNT = 10;

let activeSession: ActiveConfettiSession | null = null;

function resizeSession(session: ActiveConfettiSession): void {
	const width = Math.max(1, window.innerWidth);
	const height = Math.max(1, window.innerHeight);
	const tuning = computeConfettiViewportTuning(width, height);
	const dpr = Math.min(window.devicePixelRatio || 1, tuning.maxDpr);

	session.width = width;
	session.height = height;
	session.tuning = tuning;

	if (
		session.dpr !== dpr ||
		session.canvas.width !== Math.round(width * dpr) ||
		session.canvas.height !== Math.round(height * dpr)
	) {
		session.dpr = dpr;
		session.canvas.width = Math.round(width * dpr);
		session.canvas.height = Math.round(height * dpr);
		session.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	}
}

function disposeSession(session: ActiveConfettiSession): void {
	if (session.rafId != null) {
		window.cancelAnimationFrame(session.rafId);
		session.rafId = null;
	}
	window.removeEventListener('resize', session.onResize);
	session.canvas.remove();
	if (activeSession === session) {
		activeSession = null;
	}
}

function createSession(): ActiveConfettiSession | null {
	const body = window.document.body;
	if (body == null) return null;

	const canvas = window.document.createElement('canvas');
	const ctx = canvas.getContext('2d');
	if (ctx == null) return null;

	canvas.setAttribute('aria-hidden', 'true');
	canvas.style.position = 'fixed';
	canvas.style.inset = '0';
	canvas.style.width = '100vw';
	canvas.style.height = '100vh';
	canvas.style.pointerEvents = 'none';
	canvas.style.zIndex = String(os.claimZIndex('high'));

	body.appendChild(canvas);

	const nowMs = window.performance.now();
	const session: ActiveConfettiSession = {
		canvas,
		ctx,
		width: 1,
		height: 1,
		dpr: 1,
		tuning: computeConfettiViewportTuning(window.innerWidth, window.innerHeight),
		particles: [],
		pendingWaves: [],
		elapsedMs: 0,
		showerEndAtMs: 0,
		nextShowerAtMs: 0,
		rafId: null,
		lastFrameMs: nowMs,
		onResize: () => {
			resizeSession(session);
		},
	};

	resizeSession(session);
	window.addEventListener('resize', session.onResize, { passive: true });
	return session;
}

function tickSession(session: ActiveConfettiSession, nowMs: number): void {
	if (activeSession !== session) return;

	const rawDtSeconds = Math.max(0, (nowMs - session.lastFrameMs) / 1000);
	const dtSeconds = Math.min(CONFETTI_MAX_DT_SECONDS, rawDtSeconds);
	session.lastFrameMs = nowMs;
	session.elapsedMs += dtSeconds * 1000;

	while (session.pendingWaves.length > 0 && session.pendingWaves[0].fireAtMs <= session.elapsedMs) {
		const wave = session.pendingWaves.shift()!;
		spawnBurstParticles(
			session.particles,
			wave.event,
			session.width,
			session.height,
			session.tuning,
		);
	}

	if (session.elapsedMs <= session.showerEndAtMs && session.elapsedMs >= session.nextShowerAtMs) {
		spawnShowerParticles(
			session.particles,
			SHOWER_BATCH_COUNT,
			session.width,
			session.tuning,
		);
		session.nextShowerAtMs = session.elapsedMs + SHOWER_INTERVAL_MS;
	}

	stepConfettiParticles(session.particles, dtSeconds, session.width, session.height);
	drawConfettiParticles(session.ctx, session.particles, session.width, session.height);

	const hasMoreEmission = session.pendingWaves.length > 0 || session.elapsedMs <= session.showerEndAtMs;
	if (!hasMoreEmission && session.particles.length === 0) {
		disposeSession(session);
		return;
	}

	session.rafId = window.requestAnimationFrame((frameMs) => tickSession(session, frameMs));
}

export function confetti(options: { duration?: number; } = {}): void {
	if (!prefer.s.animation) return;

	const duration = options.duration ?? DEFAULT_CONFETTI_DURATION_MS;

	if (activeSession == null) {
		const created = createSession();
		if (created == null) return;
		activeSession = created;
	} else {
		activeSession.canvas.style.zIndex = String(os.claimZIndex('high'));
		resizeSession(activeSession);
	}

	const session = activeSession;
	const baseElapsedMs = session.elapsedMs;
	const schedule = buildCelebrationSchedule(duration);
	for (const event of schedule) {
		session.pendingWaves.push({
			fireAtMs: baseElapsedMs + event.delayMs,
			event,
		});
	}
	session.pendingWaves.sort((a, b) => a.fireAtMs - b.fireAtMs);

	session.showerEndAtMs = Math.max(session.showerEndAtMs, baseElapsedMs + duration);
	session.nextShowerAtMs = Math.min(session.nextShowerAtMs, baseElapsedMs + 80);

	// Fire t=0 bursts immediately for instant visual punch
	while (session.pendingWaves.length > 0 && session.pendingWaves[0].fireAtMs <= session.elapsedMs) {
		const wave = session.pendingWaves.shift()!;
		spawnBurstParticles(
			session.particles,
			wave.event,
			session.width,
			session.height,
			session.tuning,
		);
	}
	drawConfettiParticles(session.ctx, session.particles, session.width, session.height);

	if (session.rafId == null) {
		session.lastFrameMs = window.performance.now();
		session.rafId = window.requestAnimationFrame((frameMs) => tickSession(session, frameMs));
	}
}
