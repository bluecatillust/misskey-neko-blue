/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Entity, Index, JoinColumn, Column, PrimaryColumn, ManyToOne } from 'typeorm';
import { id } from './util/id.js';
import { MiUser } from './User.js';
import { MiDriveFile } from './DriveFile.js';
import { MiNote } from './Note.js';

@Entity('portfolio_item')
@Index(['userId', 'fileId'], { unique: true })
@Index(['userId', 'isHidden', 'sortDate'])
@Index(['userId', 'isPinned', 'pinnedAt'])
export class MiPortfolioItem {
	@PrimaryColumn(id())
	public id: string;

	@Index()
	@Column({
		...id(),
		comment: 'The ID of the portfolio owner.',
	})
	public userId: MiUser['id'];

	@ManyToOne(() => MiUser, {
		onDelete: 'CASCADE',
	})
	@JoinColumn()
	public user: MiUser | null;

	@Index()
	@Column({
		...id(),
		comment: 'The ID of the DriveFile.',
	})
	public fileId: MiDriveFile['id'];

	@ManyToOne(() => MiDriveFile, {
		onDelete: 'CASCADE',
	})
	@JoinColumn()
	public file: MiDriveFile | null;

	@Index()
	@Column({
		...id(),
		nullable: true,
		comment: 'The representative Note ID when linked to a public/home note.',
	})
	public noteId: MiNote['id'] | null;

	@ManyToOne(() => MiNote, {
		onDelete: 'SET NULL',
	})
	@JoinColumn()
	public note: MiNote | null;

	@Column('boolean', {
		default: false,
		comment: 'Whether the item is hidden from the public portfolio.',
	})
	public isHidden: boolean;

	@Column('boolean', {
		default: false,
		comment: 'Whether the item is pinned as a featured work.',
	})
	public isPinned: boolean;

	@Column('timestamp with time zone', {
		nullable: true,
		comment: 'When the item was pinned.',
	})
	public pinnedAt: Date | null;

	@Index('IDX_PORTFOLIO_ITEM_TAGS', { synchronize: false })
	@Column('varchar', {
		length: 64,
		array: true,
		default: '{}',
	})
	public tags: string[];

	@Column('timestamp with time zone', {
		comment: 'Sort timestamp (representative note date, or drive file date when unlinked).',
	})
	public sortDate: Date;

	@Column('timestamp with time zone', {
		comment: 'Last updated date of the portfolio item.',
	})
	public updatedAt: Date;

	constructor(data?: Partial<MiPortfolioItem>) {
		if (data == null) return;

		for (const [k, v] of Object.entries(data)) {
			(this as any)[k] = v;
		}
	}
}
