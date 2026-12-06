/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

import { Layout } from '@/server/web/views/base.js';
import type { CommonProps } from '@/server/web/views/_.js';

export function MediaEffectNotePage(props: CommonProps<{
	preventAiLearning?: boolean;
}>) {
	const robotsContent = props.preventAiLearning
		? 'noindex, nofollow, noai, noimageai'
		: 'noindex, nofollow';

	return (
		<Layout
			{...props}
			title={`メディアエフェクト | ${props.instanceName}`}
			descSlot={<></>}
			ogSlot={<></>}
			metaSlot={(
				<>
					<meta name="robots" content={robotsContent} />
				</>
			)}
		></Layout>
	);
}
