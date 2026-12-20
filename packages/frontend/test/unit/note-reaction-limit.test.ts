/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { describe, expect, test } from 'vitest';
import {
	allowsMultipleReactionsOnNote,
	getNoteMaxReactionCount,
	MULTIPLE_REACTION_MAX_COUNT,
	SINGLE_REACTION_MAX_COUNT,
} from '@/utility/note-reaction-limit.js';

describe('note-reaction-limit utility', () => {
	test('allows up to 5 reactions on local notes and fedibird.com notes', () => {
		expect(getNoteMaxReactionCount(null)).toBe(MULTIPLE_REACTION_MAX_COUNT);
		expect(getNoteMaxReactionCount(undefined)).toBe(MULTIPLE_REACTION_MAX_COUNT);
		expect(getNoteMaxReactionCount('fedibird.com')).toBe(MULTIPLE_REACTION_MAX_COUNT);
		expect(getNoteMaxReactionCount('FEDIBIRD.COM')).toBe(MULTIPLE_REACTION_MAX_COUNT);
		expect(getNoteMaxReactionCount(' fedibird.com ')).toBe(MULTIPLE_REACTION_MAX_COUNT);

		expect(allowsMultipleReactionsOnNote(null)).toBe(true);
		expect(allowsMultipleReactionsOnNote(undefined)).toBe(true);
		expect(allowsMultipleReactionsOnNote('fedibird.com')).toBe(true);
		expect(allowsMultipleReactionsOnNote('FEDIBIRD.COM')).toBe(true);
	});

	test('limits other remote server notes to 1 reaction', () => {
		expect(getNoteMaxReactionCount('misskey.io')).toBe(SINGLE_REACTION_MAX_COUNT);
		expect(getNoteMaxReactionCount('sub.fedibird.com')).toBe(SINGLE_REACTION_MAX_COUNT);
		expect(getNoteMaxReactionCount('fedibird.com.example')).toBe(SINGLE_REACTION_MAX_COUNT);
		expect(getNoteMaxReactionCount('')).toBe(SINGLE_REACTION_MAX_COUNT);

		expect(allowsMultipleReactionsOnNote('misskey.io')).toBe(false);
		expect(allowsMultipleReactionsOnNote('sub.fedibird.com')).toBe(false);
		expect(allowsMultipleReactionsOnNote('fedibird.com.example')).toBe(false);
		expect(allowsMultipleReactionsOnNote('')).toBe(false);
	});
});
