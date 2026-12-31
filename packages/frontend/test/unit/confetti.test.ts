/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { describe, expect, test } from 'vitest';
import {
	CONFETTI_PREVIEW_QUERY_PARAM,
	DEFAULT_CONFETTI_DURATION_MS,
	buildCelebrationSchedule,
	computeConfettiViewportTuning,
	parseConfettiPreviewQuery,
	spawnBurstParticles,
	spawnShowerParticles,
	stepConfettiParticles,
} from '@/utility/confetti-core.js';
import type { ConfettiParticle } from '@/utility/confetti-core.js';

function createSeededRandom(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (state * 1664525 + 1013904223) >>> 0;
		return state / 0x100000000;
	};
}

describe('confetti-core utility', () => {
	test('parses confetti preview query parameters consistently', () => {
		expect(CONFETTI_PREVIEW_QUERY_PARAM).toBe('confetti');
		expect(parseConfettiPreviewQuery('?confetti=1')).toBe('confetti');
		expect(parseConfettiPreviewQuery('?confetti=true')).toBe('confetti');
		expect(parseConfettiPreviewQuery('?confetti=YES')).toBe('confetti');
		expect(parseConfettiPreviewQuery('?confetti=updated')).toBe('updated');
		expect(parseConfettiPreviewQuery('?confetti=Updated')).toBe('updated');
		expect(parseConfettiPreviewQuery(new URLSearchParams('confetti=1'))).toBe('confetti');
		expect(parseConfettiPreviewQuery(new URLSearchParams('confetti=updated'))).toBe('updated');

		expect(parseConfettiPreviewQuery('?confetti=0')).toBeNull();
		expect(parseConfettiPreviewQuery('?confetti=false')).toBeNull();
		expect(parseConfettiPreviewQuery('?confetti=invalid')).toBeNull();
		expect(parseConfettiPreviewQuery('')).toBeNull();
		expect(parseConfettiPreviewQuery(null)).toBeNull();
	});

	test('scales particle density and DPR limits for desktop, tablet, and mobile viewports', () => {
		const desktop = computeConfettiViewportTuning(1440, 900);
		const tablet = computeConfettiViewportTuning(820, 1180);
		const mobile = computeConfettiViewportTuning(390, 844);

		expect(desktop.densityScale).toBe(1.0);
		expect(desktop.maxParticles).toBeGreaterThan(tablet.maxParticles);
		expect(tablet.maxParticles).toBeGreaterThan(mobile.maxParticles);
		expect(mobile.maxDpr).toBeLessThanOrEqual(1.5);
		expect(mobile.densityScale).toBeGreaterThan(0.5);
	});

	test('builds an 8-10s hybrid celebration schedule with opening crackers, multi-wave radial bursts, and finale', () => {
		expect(DEFAULT_CONFETTI_DURATION_MS).toBeGreaterThanOrEqual(8000);
		expect(DEFAULT_CONFETTI_DURATION_MS).toBeLessThanOrEqual(10000);

		const schedule = buildCelebrationSchedule(DEFAULT_CONFETTI_DURATION_MS, createSeededRandom(42));
		const opening = schedule.filter((ev) => ev.delayMs === 0);
		const radial = schedule.filter((ev) => ev.kind === 'radial');
		const crackers = schedule.filter((ev) => ev.kind === 'cracker-left' || ev.kind === 'cracker-right');
		const totalPlanned = schedule.reduce((sum, ev) => sum + ev.count, 0);

		// Sorted chronologically
		for (let i = 1; i < schedule.length; i++) {
			expect(schedule[i].delayMs).toBeGreaterThanOrEqual(schedule[i - 1].delayMs);
		}

		// Opening dual crackers strongly exceed the media-effect vivid burst (108 particles)
		expect(opening.length).toBe(2);
		expect(opening.reduce((sum, ev) => sum + ev.count, 0)).toBeGreaterThan(300);

		// Aria-style multi-point multi-wave radial explosions + mid/finale crackers
		expect(radial.length).toBeGreaterThanOrEqual(20);
		expect(crackers.length).toBeGreaterThanOrEqual(8);
		expect(schedule[schedule.length - 1].delayMs).toBeGreaterThanOrEqual(8000);
		expect(schedule[schedule.length - 1].delayMs).toBeLessThanOrEqual(DEFAULT_CONFETTI_DURATION_MS);
		expect(totalPlanned).toBeGreaterThan(3200);
	});

	test('spawns rect, ribbon, and metallic particles while enforcing max particle cap', () => {
		const rng = createSeededRandom(12345);
		const tuning = computeConfettiViewportTuning(1280, 800);
		const particles: ConfettiParticle[] = [];

		spawnBurstParticles(
			particles,
			{ delayMs: 0, kind: 'cracker-left', xRatio: 0.03, yRatio: 0.84, count: 120, power: 1.15 },
			1280,
			800,
			tuning,
			rng,
		);
		spawnShowerParticles(particles, 20, 1280, tuning, rng);

		const shapes = new Set(particles.map((p) => p.shape));
		expect(shapes.has('rect')).toBe(true);
		expect(shapes.has('ribbon')).toBe(true);
		expect(shapes.has('metallic')).toBe(true);

		const cappedTuning = { ...tuning, maxParticles: 150 };
		spawnBurstParticles(
			particles,
			{ delayMs: 0, kind: 'radial', xRatio: 0.5, yRatio: 0.3, count: 100, power: 1.0 },
			1280,
			800,
			cappedTuning,
			rng,
		);
		expect(particles.length).toBe(150);
	});

	test('advances particle physics and clears all particles once expired or out of bounds', () => {
		const rng = createSeededRandom(99);
		const tuning = computeConfettiViewportTuning(1280, 800);
		const particles: ConfettiParticle[] = [];

		spawnBurstParticles(
			particles,
			{ delayMs: 0, kind: 'radial', xRatio: 0.5, yRatio: 0.35, count: 60, power: 1.0 },
			1280,
			800,
			tuning,
			rng,
		);
		expect(particles.length).toBe(60);

		// Simulate 6 seconds at 50ms steps (exceeds max particle lifetime of 4.5s)
		for (let step = 0; step < 120; step++) {
			stepConfettiParticles(particles, 0.05, 1280, 800);
		}
		expect(particles.length).toBe(0);
	});
});
