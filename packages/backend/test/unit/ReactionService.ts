/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import * as assert from 'assert';
import { beforeAll, describe, test, vi } from 'vitest';
import { Test } from '@nestjs/testing';

import { CoreModule } from '@/core/CoreModule.js';
import { getMaxReactionsForLocalUserOnNote, ReactionService } from '@/core/ReactionService.js';
import { GlobalModule } from '@/GlobalModule.js';
import { IdentifiableError } from '@/misc/identifiable-error.js';
import { MiNote } from '@/models/Note.js';
import { MiNoteReaction } from '@/models/NoteReaction.js';

describe('ReactionService', () => {
	let reactionService: ReactionService;

	beforeAll(async () => {
		const app = await Test.createTestingModule({
			imports: [GlobalModule, CoreModule],
		}).compile();
		reactionService = app.get<ReactionService>(ReactionService);
	});

	describe('normalize', () => {
		test('絵文字リアクションはそのまま', () => {
			assert.strictEqual(reactionService.normalize('👍'), '👍');
			assert.strictEqual(reactionService.normalize('🍅'), '🍅');
		});

		test('既存のリアクションは絵文字化する pudding', () => {
			assert.strictEqual(reactionService.normalize('pudding'), '🍮');
		});

		test('既存のリアクションは絵文字化する like', () => {
			assert.strictEqual(reactionService.normalize('like'), '👍');
		});

		test('既存のリアクションは絵文字化する love', () => {
			assert.strictEqual(reactionService.normalize('love'), '❤');
		});

		test('既存のリアクションは絵文字化する laugh', () => {
			assert.strictEqual(reactionService.normalize('laugh'), '😆');
		});

		test('既存のリアクションは絵文字化する hmm', () => {
			assert.strictEqual(reactionService.normalize('hmm'), '🤔');
		});

		test('既存のリアクションは絵文字化する surprise', () => {
			assert.strictEqual(reactionService.normalize('surprise'), '😮');
		});

		test('既存のリアクションは絵文字化する congrats', () => {
			assert.strictEqual(reactionService.normalize('congrats'), '🎉');
		});

		test('既存のリアクションは絵文字化する angry', () => {
			assert.strictEqual(reactionService.normalize('angry'), '💢');
		});

		test('既存のリアクションは絵文字化する confused', () => {
			assert.strictEqual(reactionService.normalize('confused'), '😥');
		});

		test('既存のリアクションは絵文字化する rip', () => {
			assert.strictEqual(reactionService.normalize('rip'), '😇');
		});

		test('既存のリアクションは絵文字化する star', () => {
			assert.strictEqual(reactionService.normalize('star'), '⭐');
		});

		test('異体字セレクタ除去', () => {
			assert.strictEqual(reactionService.normalize('㊗️'), '㊗');
		});

		test('異体字セレクタ除去 必要なし', () => {
			assert.strictEqual(reactionService.normalize('㊗'), '㊗');
		});

		test('fallback - null', () => {
			assert.strictEqual(reactionService.normalize(null), '❤');
		});

		test('fallback - empty', () => {
			assert.strictEqual(reactionService.normalize(''), '❤');
		});

		test('fallback - unknown', () => {
			assert.strictEqual(reactionService.normalize('unknown'), '❤');
		});
	});

	describe('convertLegacyReactions', () => {
		test('空の入力に対しては何もしない', () => {
			const input = {};
			assert.deepStrictEqual(reactionService.convertLegacyReactions(input), input);
		});

		test('Unicode絵文字リアクションを変換してしまわない', () => {
			const input = { '👍': 1, '🍮': 2 };
			assert.deepStrictEqual(reactionService.convertLegacyReactions(input), input);
		});

		test('カスタム絵文字リアクションを変換してしまわない', () => {
			const input = { ':like@.:': 1, ':pudding@example.tld:': 2 };
			assert.deepStrictEqual(reactionService.convertLegacyReactions(input), input);
		});

		test('文字列によるレガシーなリアクションを変換する', () => {
			const input = { 'like': 1, 'pudding': 2 };
			const output = { '👍': 1, '🍮': 2 };
			assert.deepStrictEqual(reactionService.convertLegacyReactions(input), output);
		});

		test('host部分が省略されたレガシーなカスタム絵文字リアクションを変換する', () => {
			const input = { ':custom_emoji:': 1 };
			const output = { ':custom_emoji@.:': 1 };
			assert.deepStrictEqual(reactionService.convertLegacyReactions(input), output);
		});

		test('「0個のリアクション」情報を削除する', () => {
			const input = { 'angry': 0 };
			const output = {};
			assert.deepStrictEqual(reactionService.convertLegacyReactions(input), output);
		});

		test('host部分の有無によりデコードすると同じ表記になるカスタム絵文字リアクションの個数情報を正しく足し合わせる', () => {
			const input = { ':custom_emoji:': 1, ':custom_emoji@.:': 2 };
			const output = { ':custom_emoji@.:': 3 };
			assert.deepStrictEqual(reactionService.convertLegacyReactions(input), output);
		});
	});

	describe('getMaxReactionsForLocalUserOnNote', () => {
		test('ローカル投稿と fedibird.com の投稿は5個まで、それ以外の外部サーバー投稿は1個までを返す', () => {
			assert.strictEqual(getMaxReactionsForLocalUserOnNote(null), 5);
			assert.strictEqual(getMaxReactionsForLocalUserOnNote(undefined), 5);
			assert.strictEqual(getMaxReactionsForLocalUserOnNote('fedibird.com'), 5);
			assert.strictEqual(getMaxReactionsForLocalUserOnNote('FEDIBIRD.COM'), 5);
			assert.strictEqual(getMaxReactionsForLocalUserOnNote(' fedibird.com '), 5);
			assert.strictEqual(getMaxReactionsForLocalUserOnNote('sub.fedibird.com'), 1);
			assert.strictEqual(getMaxReactionsForLocalUserOnNote('fedibird.com.example'), 1);
			assert.strictEqual(getMaxReactionsForLocalUserOnNote('remote.example'), 1);
			assert.strictEqual(getMaxReactionsForLocalUserOnNote(''), 1);
		});
	});

	describe('create', () => {
		function createMockReactionService(existingReactions: Array<{ reaction: string }> = []) {
			const storedReactions = [...existingReactions];
			const inserted: Array<{ reaction: string }> = [];
			const reactionsRepository = {
				findBy: vi.fn(async () => [...storedReactions]),
				insert: vi.fn(async (record: { reaction: string }) => {
					inserted.push(record);
					storedReactions.push(record);
				}),
			};
			const notesRepository = {
				createQueryBuilder: () => ({
					update: () => ({
						set: () => ({
							where: () => ({
								setParameters: () => ({
									execute: vi.fn().mockResolvedValue(undefined),
								}),
							}),
						}),
					}),
				}),
			};
			const queryRunner = {
				connect: vi.fn().mockResolvedValue(undefined),
				query: vi.fn().mockResolvedValue([]),
				startTransaction: vi.fn().mockResolvedValue(undefined),
				commitTransaction: vi.fn().mockResolvedValue(undefined),
				rollbackTransaction: vi.fn().mockResolvedValue(undefined),
				release: vi.fn().mockResolvedValue(undefined),
				manager: {
					getRepository: (entity: unknown) => {
						if (entity === MiNoteReaction) return reactionsRepository;
						assert.strictEqual(entity, MiNote);
						return notesRepository;
					},
				},
			};
			const service = new ReactionService(
				{ createQueryRunner: () => queryRunner } as never,
				{ enableReactionsBuffering: false, enableChartsForRemoteUser: false, mediaSilencedHosts: [] } as never,
				{ findOneBy: vi.fn().mockResolvedValue({ id: 'remote-user', host: 'remote.example' }) } as never,
				reactionsRepository as never,
				{ findOne: vi.fn() } as never,
				{ toPunyNullable: (host: string | null) => host, isMediaSilencedHost: () => false } as never,
				{
					localEmojisCache: {
						fetch: vi.fn().mockResolvedValue(new Map([['localonly', {
							name: 'localonly',
							host: null,
							localOnly: true,
							isSensitive: false,
							roleIdsThatCanBeUsedThisEmojiAsReaction: [],
						}]])),
					},
				} as never,
				{ getUserRoles: vi.fn() } as never,
				{ isLocalUser: (user: { host: string | null }) => user.host == null } as never,
				{ isVisibleForMe: vi.fn().mockResolvedValue(true) } as never,
				{ checkBlocked: vi.fn().mockResolvedValue(false) } as never,
				{ create: vi.fn(), delete: vi.fn() } as never,
				{ gen: vi.fn(() => 'reaction-id'), parse: vi.fn(() => ({ date: new Date() })) } as never,
				{ updateInChannelNotesRanking: vi.fn(), updateGlobalNotesRanking: vi.fn(), updatePerUserNotesRanking: vi.fn() } as never,
				{ publishNoteStream: vi.fn() } as never,
				{
					addContext: (content: unknown) => content,
					renderLike: vi.fn().mockResolvedValue({}),
				} as never,
				{
					createDeliverManager: vi.fn(() => ({
						addDirectRecipe: vi.fn(),
						addFollowersRecipe: vi.fn(),
						execute: vi.fn().mockResolvedValue(undefined),
					})),
				} as never,
				{ createNotification: vi.fn() } as never,
				{ update: vi.fn() } as never,
			);
			return { service, inserted };
		}

		function createMockNote(userHost: string | null) {
			return {
				id: userHost == null ? 'local-note' : `remote-note-${userHost}`,
				userId: userHost == null ? 'local-author' : 'remote-user',
				userHost,
				renoteId: null,
				renote: null,
				renoteUserHost: null,
				reactionAcceptance: null,
				reactionAndUserPairCache: [],
				localOnly: false,
				visibility: 'public',
				replyId: null,
				channelId: null,
				visibleUserIds: [],
			} as never;
		}

		test('ローカル限定カスタム絵文字はリモートノートへのリアクションではハートにフォールバックする', async () => {
			const { service, inserted } = createMockReactionService();

			await service.create(
				{ id: 'local-user', host: null, isBot: false },
				createMockNote('remote.example'),
				':localonly:',
			);

			assert.strictEqual(inserted[0].reaction, '❤');
		});

		test('ローカル投稿には5個までリアクションでき、6個目は上限エラーになる', async () => {
			const { service, inserted } = createMockReactionService();
			const localUser = { id: 'local-user', host: null, isBot: false };
			const note = createMockNote(null);

			for (const emoji of ['👍', '❤', '😆', '🎉', '⭐']) {
				await service.create(localUser, note, emoji);
			}
			assert.strictEqual(inserted.length, 5);

			await assert.rejects(
				() => service.create(localUser, note, '🍮'),
				(err: unknown) => err instanceof IdentifiableError && err.id === '86f9f524-7c02-46a3-9b6a-3f607d0ec1a8',
			);
		});

		test('fedibird.com の投稿には5個までリアクションでき、6個目は上限エラーになる', async () => {
			const { service, inserted } = createMockReactionService();
			const localUser = { id: 'local-user', host: null, isBot: false };
			const note = createMockNote('fedibird.com');

			for (const emoji of ['👍', '❤', '😆', '🎉', '⭐']) {
				await service.create(localUser, note, emoji);
			}
			assert.strictEqual(inserted.length, 5);

			await assert.rejects(
				() => service.create(localUser, note, '🍮'),
				(err: unknown) => err instanceof IdentifiableError && err.id === '86f9f524-7c02-46a3-9b6a-3f607d0ec1a8',
			);
		});

		test('fedibird.com 以外の外部サーバー投稿には1個までしかリアクションできず、2個目は既存エラーになる', async () => {
			const { service, inserted } = createMockReactionService();
			const localUser = { id: 'local-user', host: null, isBot: false };
			const note = createMockNote('remote.example');

			await service.create(localUser, note, '👍');
			assert.strictEqual(inserted.length, 1);

			await assert.rejects(
				() => service.create(localUser, note, '🎉'),
				(err: unknown) => err instanceof IdentifiableError && err.id === '51c42bb4-931a-456b-bff7-e5a8a70dd298',
			);
		});

		test('過去に2個以上付いていた他サーバー投稿への追加リアクションも拒否される', async () => {
			const { service } = createMockReactionService([
				{ reaction: '👍' },
				{ reaction: '❤' },
			]);
			const localUser = { id: 'local-user', host: null, isBot: false };
			const note = createMockNote('remote.example');

			await assert.rejects(
				() => service.create(localUser, note, '🎉'),
				(err: unknown) => err instanceof IdentifiableError && err.id === '51c42bb4-931a-456b-bff7-e5a8a70dd298',
			);
		});
	});
});
