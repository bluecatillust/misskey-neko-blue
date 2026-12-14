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
	MEDIA_EFFECT_PERMANENT_LIST,
	MEDIA_EFFECT_SEASONAL_IDS,
	MEDIA_EFFECT_SEASONAL_LIST,
	MEDIA_EFFECT_SPOTLIGHT_COLORS,
	MEDIA_EFFECT_TEXT_SIZES,
	MEDIA_EFFECT_TEXT_SPEEDS,
	MEDIA_EFFECT_TEXT_STYLES,
	canEditDriveFileMediaEffect,
	clampMediaEffectSwipeOffset,
	formatMediaEffectSummary,
	formatMediaEffectTooltip,
	formatSeasonalDateRange,
	getDriveFileMediaEffect,
	getMediaEffectMeta,
	getMediaEffectSeasonalMeta,
	isMediaEffectSupportedMime,
	normalizeMediaEffect,
	parseFlashTextWords,
	resolveMediaEffectSwipeAxis,
	resolveMediaEffectSwipeDelta,
	resolveSeasonalLimitedMediaEffectState,
	selectInitialMediaEffectFileIndex,
} from '@/utility/media-effect.js';
import {
	acquireSeasonalEffectPause,
	isSeasonalEffectPaused,
	registerSeasonalScreenEffectController,
	resetSeasonalEffectControllerForTest,
} from '@/utility/seasonal-effect-controller.js';
import { MediaEffectCanvasRenderer, attachMediaEffectCanvas } from '@/utility/media-effect-renderer.js';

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
		drawImage: vi.fn(),
		measureText: vi.fn((text: string) => ({ width: text.length * 16 })),
		setTransform: vi.fn(),
		setLineDash: vi.fn(),
	} as unknown as CanvasRenderingContext2D;
}

describe('media-effect catalog and helpers', () => {
	test('exposes all 19 effects (18 permanent + 15 seasonal-limited events) across 5 categories with valid metadata', () => {
		expect(MEDIA_EFFECT_KINDS).toHaveLength(19);
		expect(MEDIA_EFFECT_LIST).toHaveLength(19);
		expect(MEDIA_EFFECT_PERMANENT_LIST).toHaveLength(18);
		expect(MEDIA_EFFECT_SEASONAL_IDS).toHaveLength(15);
		expect(MEDIA_EFFECT_SEASONAL_LIST).toHaveLength(15);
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

		for (const seasonalId of MEDIA_EFFECT_SEASONAL_IDS) {
			const seasonalMeta = getMediaEffectSeasonalMeta(seasonalId);
			expect(seasonalMeta.id).toBe(seasonalId);
			expect(seasonalMeta.label.length).toBeGreaterThan(0);
			expect(formatSeasonalDateRange(seasonalMeta)).toContain('〜');
		}
	});

	test('resolves active and upcoming JST seasonal-limited media effects', () => {
		// 2026-12-14 JST -> christmas active
		const xmas = resolveSeasonalLimitedMediaEffectState(new Date('2026-12-14T12:00:00+09:00'));
		expect(xmas.active?.id).toBe('christmas');
		expect(formatSeasonalDateRange(xmas.active!)).toBe('12/11〜12/25');

		// 2026-12-28 JST -> off-season, next is new-year (1/1〜1/8)
		const yearEnd = resolveSeasonalLimitedMediaEffectState(new Date('2026-12-28T12:00:00+09:00'));
		expect(yearEnd.active).toBeNull();
		expect(yearEnd.next.id).toBe('new-year');
		expect(formatSeasonalDateRange(yearEnd.next)).toBe('1/1〜1/8');

		// 2027-01-03 JST -> new-year active
		const newYear = resolveSeasonalLimitedMediaEffectState(new Date('2027-01-03T00:05:00+09:00'));
		expect(newYear.active?.id).toBe('new-year');

		// 2026-02-22 JST -> cat-day active
		const catDay = resolveSeasonalLimitedMediaEffectState(new Date('2026-02-22T23:59:00+09:00'));
		expect(catDay.active?.id).toBe('cat-day');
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

		const seasonal = getDriveFileMediaEffect({
			type: 'image/webp',
			properties: { mediaEffect: { kind: 'seasonal-limited', seasonalId: 'christmas', intensity: 'normal' } },
		});
		expect(seasonal).toEqual({
			kind: 'seasonal-limited',
			seasonalId: 'christmas',
			intensity: 'normal',
		});
		expect(formatMediaEffectSummary(seasonal)).toBe('期間限定：クリスマス（標準）');
		expect(normalizeMediaEffect({ kind: 'seasonal-limited', intensity: 'normal' })).toBeNull();
		expect(normalizeMediaEffect({ kind: 'seasonal-limited', seasonalId: 'spring-sakura', intensity: 'normal' })).toBeNull();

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
	test('renders all 19 effects across timeline/lightbox/modal modes and all 3 intensities without throwing', () => {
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
							: kind === 'seasonal-limited'
								? { kind, intensity, seasonalId: 'christmas' }
								: { kind, intensity },
					});
					renderer.setActive(true);
					renderer.triggerBurst();
					renderer.updateAndDraw(0.033);
					renderer.updateAndDraw(0.033);
					if (kind === 'seasonal-limited') {
						for (const seasonalId of ['new-year', 'rainy-season', 'summer-festival', 'halloween'] as const) {
							renderer.setEffect({ kind, intensity, seasonalId });
							renderer.triggerBurst();
							renderer.updateAndDraw(0.05);
						}
					}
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

	test('treats disconnected KeepAlive canvases as not running and auto-recovers from 0x0 initial layout', () => {
		const ctx = createMockContext();
		let connected = true;
		let layoutW = 0;
		let layoutH = 0;
		const canvas = {
			width: 0,
			height: 0,
			get isConnected() {
				return connected;
			},
			get clientWidth() {
				return layoutW;
			},
			get clientHeight() {
				return layoutH;
			},
			getContext: () => ctx,
			getBoundingClientRect: () => ({
				width: layoutW,
				height: layoutH,
				top: 10,
				left: 10,
				bottom: 10 + layoutH,
				right: 10 + layoutW,
			}),
		} as unknown as HTMLCanvasElement;

		const renderer = new MediaEffectCanvasRenderer(canvas, {
			mode: 'lightbox',
			effect: { kind: 'pink-spotlight', intensity: 'normal', spotlightColor: 'cyan' },
		});
		renderer.setActive(true);
		expect(renderer.isRunning()).toBe(true);
		expect(canvas.width).toBeLessThanOrEqual(1);
		expect(canvas.height).toBeLessThanOrEqual(1);

		// While detached in KeepAlive, isRunning() must drop to false so it cannot block timeline effects
		connected = false;
		expect(renderer.isRunning()).toBe(false);
		connected = true;
		expect(renderer.isRunning()).toBe(true);

		// While 0x0 (e.g. content-visibility: auto), updateAndDraw skips 1x1 drawing without throwing
		renderer.updateAndDraw(0.033);
		expect(ctx.clearRect).not.toHaveBeenCalled();

		// Once layout dimensions arrive, updateAndDraw auto-resizes and paints cleanly
		layoutW = 420;
		layoutH = 260;
		renderer.updateAndDraw(0.033);
		expect(canvas.width).toBeGreaterThanOrEqual(420);
		expect(canvas.height).toBeGreaterThanOrEqual(260);
		expect(ctx.clearRect).toHaveBeenCalled();
		renderer.dispose();
	});

	test('attachMediaEffectCanvas observes timeline with threshold 0 and resyncs cleanly', () => {
		const ctx = createMockContext();
		const captured: {
			ioOptions?: IntersectionObserverInit;
			ioCallback: IntersectionObserverCallback | null;
		} = {
			ioCallback: null,
		};
		const ioObserve = vi.fn();
		const ioUnobserve = vi.fn();
		const ioDisconnect = vi.fn();
		const roObserve = vi.fn();
		const roUnobserve = vi.fn();
		const roDisconnect = vi.fn();

		class MockIntersectionObserver {
			constructor(cb: IntersectionObserverCallback, opts?: IntersectionObserverInit) {
				captured.ioCallback = cb;
				captured.ioOptions = opts;
			}
			observe = ioObserve;
			unobserve = ioUnobserve;
			disconnect = ioDisconnect;
		}
		class MockResizeObserver {
			observe = roObserve;
			unobserve = roUnobserve;
			disconnect = roDisconnect;
		}

		vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);
		vi.stubGlobal('ResizeObserver', MockResizeObserver);
		try {
			let layoutW = 0;
			let layoutH = 0;
			const canvas = {
				width: 0,
				height: 0,
				isConnected: true,
				get clientWidth() {
					return layoutW;
				},
				get clientHeight() {
					return layoutH;
				},
				getContext: () => ctx,
				getBoundingClientRect: () => ({
					width: layoutW,
					height: layoutH,
					top: 20,
					left: 20,
					bottom: 20 + layoutH,
					right: 20 + layoutW,
				}),
			} as unknown as HTMLCanvasElement;

			const attachment = attachMediaEffectCanvas(canvas, {
				mode: 'timeline',
				effect: { kind: 'sparkle', intensity: 'normal' },
				active: true,
			});

			expect(captured.ioOptions?.threshold).toBe(0);
			expect(ioObserve).toHaveBeenCalledTimes(1);
			expect(roObserve).toHaveBeenCalledTimes(1);

			// Simulate entering viewport after content-visibility: auto unlocks layout
			layoutW = 360;
			layoutH = 240;
			captured.ioCallback?.([{ target: canvas, isIntersecting: true } as unknown as IntersectionObserverEntry], {} as IntersectionObserver);
			expect(canvas.width).toBeGreaterThanOrEqual(360);
			expect(canvas.height).toBeGreaterThanOrEqual(240);

			// Simulate KeepAlive reactivation resync
			attachment.resync();
			expect(ioUnobserve).toHaveBeenCalledTimes(1);
			expect(ioObserve).toHaveBeenCalledTimes(2);
			expect(roUnobserve).toHaveBeenCalledTimes(1);
			expect(roObserve).toHaveBeenCalledTimes(2);

			attachment.dispose();
			expect(ioDisconnect).toHaveBeenCalledTimes(1);
			expect(roDisconnect).toHaveBeenCalledTimes(1);
		} finally {
			vi.unstubAllGlobals();
		}
	});
});
