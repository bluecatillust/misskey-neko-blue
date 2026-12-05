/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

export type PausableSeasonalEffect = {
	setPaused: (paused: boolean) => void;
};

let activeController: PausableSeasonalEffect | null = null;
let pauseCount = 0;

export function registerSeasonalScreenEffectController(controller: PausableSeasonalEffect | null): void {
	activeController = controller;
	if (activeController != null) {
		activeController.setPaused(pauseCount > 0);
	}
}

export function acquireSeasonalEffectPause(): () => void {
	pauseCount++;
	if (pauseCount === 1) {
		activeController?.setPaused(true);
	}

	let released = false;
	return () => {
		if (released) return;
		released = true;
		pauseCount = Math.max(0, pauseCount - 1);
		if (pauseCount === 0) {
			activeController?.setPaused(false);
		}
	};
}

export function isSeasonalEffectPaused(): boolean {
	return pauseCount > 0;
}

export function resetSeasonalEffectControllerForTest(): void {
	activeController = null;
	pauseCount = 0;
}
