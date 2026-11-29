/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Injectable } from '@nestjs/common';
import { bindThis } from '@/decorators.js';
import { InactiveLoginProtectionService } from '@/core/InactiveLoginProtectionService.js';

@Injectable()
export class CleanupInactiveTokensProcessorService {
	constructor(
		private inactiveLoginProtectionService: InactiveLoginProtectionService,
	) {
	}

	@bindThis
	public async process(): Promise<void> {
		await this.inactiveLoginProtectionService.cleanupInactiveTokens();
	}
}
