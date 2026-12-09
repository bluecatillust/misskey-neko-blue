/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { describe, expect, test, vi } from 'vitest';
import {
	MEDIA_EFFECT_CATEGORIES,
	MEDIA_EFFECT_INTENSITIES,
	MEDIA_EFFECT_KINDS,
	MEDIA_EFFECT_LIST,
	MEDIA_EFFECT_SPOTLIGHT_COLORS,
	MEDIA_EFFECT_TEXT_SIZES,
	MEDIA_EFFECT_TEXT_SPEEDS,
	MEDIA_EFFECT_TEXT_STYLES,
	canEditDriveFileMediaEffect,
	clampMediaEffectSwipeOffset,
	formatMediaEffectSummary,
	formatMediaEffectTooltip,
	getDriveFileMediaEffect,
	getMediaEffectMeta,
	isMediaEffectSupportedMime,
	normalizeMediaEffect,
	parseFlashTextWords,
	resolveMediaEffectSwipeAxis,
	resolveMediaEffectSwipeDelta,
	selectInitialMediaEffectFileIndex,
} from '@/utility/media-effect.js';
import {
	acquireSeasonalEffectPause,
	isSeasonalEffectPaused,
	registerSeasonalScreenEffectController,
	resetSeasonalEffectControllerForTest,
} from '@/utility/seasonal-effect-controller.js';
import { MediaEffectCanvasRenderer } from '@/utility/media-effect-renderer.js';

function createMockContext(): CanvasRenderingContext2D {
	const gradient = { addColorStop: vi.fn() };
	return {
		createLinearGradient: vi.fn(() => gradient),
		createRadialGradient: vi.fn(() => gradient),
		save: vi.fn(),
		restore: vi.fn(),
		translate: vi.fn(),
		rotate: vi.fn(),
		scale: vi.fn(),
		beginPath: vi.fn(),
		closePath: vi.fn(),
		moveTo: vi.fn(),
		lineTo: vi.fn(),
		quadraticCurveTo: vi.fn(),
		bezierCurveTo: vi.fn(),
		arc: vi.fn(),
		ellipse: vi.fn(),
		fill: vi.fn(),
		stroke: vi.fn(),
		fillRect: vi.fn(),
		strokeRect: vi.fn(),
		clearRect: vi.fn(),
		fillText: vi.fn(),
		strokeText: vi.fn(),
		measureText: vi.fn((text: string) => ({ width: text.length * 16 })),
		setTransform: vi.fn(),
		setLineDash: vi.fn(),
	} as unknown as CanvasRenderingContext2D;
}

describe('media-effect catalog and helpers', () => {
	test('exposes all 18 effects across 5 categories with valid metadata', () => {
		expect(MEDIA_EFFECT_KINDS).toHaveLength(18);
		expect(MEDIA_EFFECT_LIST).toHaveLength(18);
		expect(MEDIA_EFFECT_CATEGORIES).toHaveLength(5);

		const categories = new Set(MEDIA_EFFECT_LIST.map((item) => item.category));
		for (const cat of MEDIA_EFFECT_CATEGORIES) {
			expect(categories.has(cat)).toBe(true);
		}

		for (const kind of MEDIA_EFFECT_KINDS) {
			const meta = getMediaEffectMeta(kind);
			expect(meta.id).toBe(kind);
			expect(['frame', 'fullscreen']).toContain(meta.scope);
			expect(meta.label.length).toBeGreaterThan(0);
		}
	});

	test('enforces local owner and image/video MIME restrictions', () => {
		expect(isMediaEffectSupportedMime('image/png')).toBe(true);
		expect(isMediaEffectSupportedMime('image/gif')).toBe(true);
		expect(isMediaEffectSupportedMime('video/mp4')).toBe(true);
		expect(isMediaEffectSupportedMime('audio/ogg')).toBe(false);

		expect(canEditDriveFileMediaEffect({ type: 'image/webp', userId: 'u1', user: null }, 'u1')).toBe(true);
		expect(canEditDriveFileMediaEffect({ type: 'video/mp4', userId: 'u1', user: { host: null } as any }, 'u1')).toBe(true);
		expect(canEditDriveFileMediaEffect({ type: 'image/webp', userId: 'u2', user: null }, 'u1')).toBe(false);
		expect(canEditDriveFileMediaEffect({ type: 'image/webp', userId: 'u1', user: { host: 'remote.example' } as any }, 'u1')).toBe(false);
		expect(canEditDriveFileMediaEffect({ type: 'audio/mpeg', userId: 'u1', user: null }, 'u1')).toBe(false);
		expect(canEditDriveFileMediaEffect({ type: 'image/webp', userId: null, user: null }, 'u1')).toBe(false);
		expect(canEditDriveFileMediaEffect({ type: 'image/webp', userId: null, user: null }, 'u1', { allowMissingUserId: true })).toBe(true);
		expect(canEditDriveFileMediaEffect({ type: 'image/webp', userId: null, user: { host: 'remote.example' } as any }, 'u1', { allowMissingUserId: true })).toBe(false);
		expect(canEditDriveFileMediaEffect({ type: 'audio/mpeg', userId: null, user: null }, 'u1', { allowMissingUserId: true })).toBe(false);
	});

	test('extracts and formats DriveFile mediaEffect cleanly', () => {
		const valid = getDriveFileMediaEffect({
			type: 'image/webp',
			properties: { mediaEffect: { kind: 'sakura-storm', intensity: 'vivid' } },
		});
		expect(valid).toEqual({ kind: 'sakura-storm', intensity: 'vivid' });
		expect(formatMediaEffectSummary(valid)).toContain('華やかな桜吹雪');
		expect(formatMediaEffectSummary(valid)).toContain('派手');
		expect(formatMediaEffectTooltip(valid)).toContain('アニメエフェクト:');

		const spotlightDefault = getDriveFileMediaEffect({
			type: 'image/webp',
			properties: { mediaEffect: { kind: 'pink-spotlight', intensity: 'normal' } },
		});
		expect(spotlightDefault).toEqual({
			kind: 'pink-spotlight',
			intensity: 'normal',
			spotlightColor: 'pink',
		});
		expect(formatMediaEffectSummary(spotlightDefault)).toBe('スポットライト（標準・ピンク）');

		const spotlightLive = getDriveFileMediaEffect({
			type: 'image/webp',
			properties: { mediaEffect: { kind: 'pink-spotlight', intensity: 'vivid', spotlightColor: 'live' } },
		});
		expect(spotlightLive).toEqual({
			kind: 'pink-spotlight',
			intensity: 'vivid',
			spotlightColor: 'live',
		});
		expect(formatMediaEffectSummary(spotlightLive)).toBe('スポットライト（派手・ライブ）');

		const spotlightFallback = normalizeMediaEffect({
			kind: 'pink-spotlight',
			intensity: 'subtle',
			spotlightColor: 'invalid-color',
		});
		expect(spotlightFallback).toEqual({
			kind: 'pink-spotlight',
			intensity: 'subtle',
			spotlightColor: 'pink',
		});

		const flash = getDriveFileMediaEffect({
			type: 'image/png',
			properties: {
				mediaEffect: {
					kind: 'flash-text',
					intensity: 'normal',
					text: 'かわいい 尊い すき',
					textStyle: 'comic',
					textSpeed: 'slow',
					textSize: 'small',
				},
			},
		});
		expect(flash).toEqual({
			kind: 'flash-text',
			intensity: 'normal',
			text: 'かわいい 尊い すき',
			textStyle: 'comic',
			textSpeed: 'slow',
			textSize: 'small',
		});
		expect(formatMediaEffectSummary(flash)).toContain('フラッシュ文字');
		expect(formatMediaEffectSummary(flash)).toContain('コミック');

		expect(parseFlashTextWords('かわいい、尊い　すき,最高 推し 余分', 'pop')).toEqual(['かわいい', '尊い', 'すき', '最高', '推し']);
		expect(parseFlashTextWords('', 'horror')).toEqual(['みて…', 'ここにいる']);

		expect(getDriveFileMediaEffect({
			type: 'audio/mpeg',
			properties: { mediaEffect: { kind: 'sparkle', intensity: 'normal' } },
		})).toBeNull();
		expect(normalizeMediaEffect({ kind: 'unknown', intensity: 'normal' })).toBeNull();
	});

	test('selects initial effected file prioritizing non-sensitive media', () => {
		expect(selectInitialMediaEffectFileIndex([
			{ type: 'image/webp', isSensitive: false, properties: {} },
			{ type: 'image/webp', isSensitive: true, properties: { mediaEffect: { kind: 'sparkle', intensity: 'normal' } } },
			{ type: 'video/mp4', isSensitive: false, properties: { mediaEffect: { kind: 'pink-spotlight', intensity: 'vivid' } } },
		])).toBe(2);

		expect(selectInitialMediaEffectFileIndex([
			{ type: 'image/webp', isSensitive: false, properties: {} },
			{ type: 'image/webp', isSensitive: true, properties: { mediaEffect: { kind: 'white-splash', intensity: 'normal' } } },
		])).toBe(1);

		expect(selectInitialMediaEffectFileIndex([
			{ type: 'image/webp', isSensitive: false, properties: {} },
			{ type: 'audio/mpeg', isSensitive: false, properties: { mediaEffect: { kind: 'sparkle', intensity: 'normal' } } },
		])).toBe(-1);
	});

	test('resolves horizontal touch swipe axis, slide delta, and damped drag offset', () => {
		// Small jitter stays undecided
		expect(resolveMediaEffectSwipeAxis(5, 4)).toBeNull();
		// Clear horizontal movement locks to x
		expect(resolveMediaEffectSwipeAxis(-20, 8)).toBe('x');
		expect(resolveMediaEffectSwipeAxis(18, -6)).toBe('x');
		// Vertical or near-diagonal movement prefers page scroll (y)
		expect(resolveMediaEffectSwipeAxis(12, 24)).toBe('y');
		expect(resolveMediaEffectSwipeAxis(15, 14)).toBe('y');

		// Left swipe advances (+1), right swipe goes back (-1)
		expect(resolveMediaEffectSwipeDelta(-60, 400)).toBe(1);
		expect(resolveMediaEffectSwipeDelta(52, 500)).toBe(-1);
		// Fast flick with shorter distance still triggers
		expect(resolveMediaEffectSwipeDelta(-28, 150)).toBe(1);
		expect(resolveMediaEffectSwipeDelta(30, 200)).toBe(-1);
		// Short slow drag snaps back
		expect(resolveMediaEffectSwipeDelta(-30, 500)).toBe(0);
		expect(resolveMediaEffectSwipeDelta(12, 100)).toBe(0);

		// Damped clamp preserves sign and respects maxOffset
		expect(clampMediaEffectSwipeOffset(40, 120)).toBe(40);
		expect(clampMediaEffectSwipeOffset(-40, 120)).toBe(-40);
		expect(clampMediaEffectSwipeOffset(500, 120)).toBe(120);
		expect(clampMediaEffectSwipeOffset(-500, 120)).toBe(-120);
	});
});

describe('seasonal-effect-controller pause ref-counting', () => {
	test('pauses seasonal effect while any overlay holds a lock and resumes on last release', () => {
		resetSeasonalEffectControllerForTest();
		const setPaused = vi.fn();
		registerSeasonalScreenEffectController({ setPaused });
		expect(setPaused).toHaveBeenLastCalledWith(false);
		expect(isSeasonalEffectPaused()).toBe(false);

		const release1 = acquireSeasonalEffectPause();
		expect(setPaused).toHaveBeenLastCalledWith(true);
		expect(isSeasonalEffectPaused()).toBe(true);

		const release2 = acquireSeasonalEffectPause();
		expect(isSeasonalEffectPaused()).toBe(true);

		release1();
		release1(); // idempotent double release
		expect(isSeasonalEffectPaused()).toBe(true);

		release2();
		expect(setPaused).toHaveBeenLastCalledWith(false);
		expect(isSeasonalEffectPaused()).toBe(false);
		resetSeasonalEffectControllerForTest();
	});
});

describe('MediaEffectCanvasRenderer lifecycle', () => {
	test('renders all 18 effects across timeline/lightbox/modal modes and all 3 intensities without throwing', () => {
		for (const mode of ['timeline', 'lightbox', 'modal'] as const) {
			for (const kind of MEDIA_EFFECT_KINDS) {
				for (const intensity of MEDIA_EFFECT_INTENSITIES) {
					const ctx = createMockContext();
					const canvas = {
						width: 0,
						height: 0,
						getContext: () => ctx,
						getBoundingClientRect: () => ({
							width: mode === 'lightbox' ? 1280 : 480,
							height: mode === 'lightbox' ? 720 : 300,
						}),
					} as unknown as HTMLCanvasElement;

					const renderer = new MediaEffectCanvasRenderer(canvas, {
						mode,
						effect: kind === 'flash-text'
							? { kind, intensity, text: 'テスト 確認 ★', textStyle: 'pop', textSpeed: 'normal', textSize: 'normal' }
							: { kind, intensity },
					});
					renderer.setActive(true);
					renderer.triggerBurst();
					renderer.updateAndDraw(0.033);
					renderer.updateAndDraw(0.033);
					if (kind === 'pink-spotlight') {
						for (const spotlightColor of MEDIA_EFFECT_SPOTLIGHT_COLORS) {
							renderer.setEffect({ kind, intensity, spotlightColor });
							renderer.updateAndDraw(0.05);
							if (spotlightColor === 'random') {
								renderer.updateAndDraw(2.3);
								renderer.updateAndDraw(0.15);
							}
						}
					}
					if (kind === 'flash-text') {
						for (const textStyle of MEDIA_EFFECT_TEXT_STYLES) {
							for (const textSpeed of MEDIA_EFFECT_TEXT_SPEEDS) {
								for (const textSize of MEDIA_EFFECT_TEXT_SIZES) {
									renderer.setEffect({ kind, intensity, text: 'テスト ★', textStyle, textSpeed, textSize });
									renderer.updateAndDraw(0.05);
								}
							}
						}
					}
					renderer.dispose();
				}
			}
		}
	});

	test('prefers un-transformed layout clientWidth/clientHeight over shrunken transformed bounding rect', () => {
		const ctx = createMockContext();
		const canvas = {
			width: 0,
			height: 0,
			clientWidth: 900,
			clientHeight: 720,
			getContext: () => ctx,
			// Simulates ancestor CSS transform: scale(0.3) during MkLightbox opening animation
			getBoundingClientRect: () => ({ width: 270, height: 216 }),
		} as unknown as HTMLCanvasElement;

		const renderer = new MediaEffectCanvasRenderer(canvas, {
			mode: 'lightbox',
			effect: { kind: 'flash-text', intensity: 'normal', text: 'テスト', textStyle: 'pop', textSpeed: 'normal', textSize: 'normal' },
		});
		expect(canvas.width).toBeGreaterThanOrEqual(900);
		expect(canvas.height).toBeGreaterThanOrEqual(720);
		renderer.dispose();

		// Falls back cleanly to getBoundingClientRect() when clientWidth/clientHeight are 0
		const fallbackCanvas = {
			width: 0,
			height: 0,
			clientWidth: 0,
			clientHeight: 0,
			getContext: () => ctx,
			getBoundingClientRect: () => ({ width: 640, height: 480 }),
		} as unknown as HTMLCanvasElement;
		const fallbackRenderer = new MediaEffectCanvasRenderer(fallbackCanvas, {
			mode: 'lightbox',
			effect: { kind: 'flash-text', intensity: 'normal' },
		});
		expect(fallbackCanvas.width).toBeGreaterThanOrEqual(640);
		expect(fallbackCanvas.height).toBeGreaterThanOrEqual(480);
		fallbackRenderer.dispose();
	});
});
