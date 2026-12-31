# neko.blue local changes

This public repository contains the corresponding source code for the modified
Misskey version used by `neko.blue`.

## Base version

- Upstream project: <https://github.com/misskey-dev/misskey>
- Misskey version: `2026.12.1-neko.blue.1` (upstream `2026.12.1`)
- Upstream commit: `b2288ac86dc302c38b4833433da99384fcdc846e`
- License: GNU Affero General Public License v3.0 (`AGPL-3.0-only`)

The earlier 2026.10.1 update imported the source snapshot used for that upgrade
(Git tree `a5195839e165d5129ffc677961533d30c971aa71`). The existing GitHub
reaction-statistics normalization, local-emoji formatting when sharing rankings,
regression tests and this document are retained in addition to that snapshot.
As in earlier public updates, upstream release/deployment workflows and editor
settings are not enabled by this source publication.
The new shared MFM renderer keeps the remote-to-local emoji reaction policy,
renote payloads retain all of the viewer's reactions, and profile cropping
continues to respect upstream's sensitive-file selection restrictions.

The earlier 2026.11.0 update imported the same update patch used for that VPS
upgrade, based on public commit `2f3f37dcaf6e166b74f6d0a53a9ec99308ee8419`.
The patch SHA-256 is
`631aeb86a8bc95b226e253edfc4c2adaa8f8227066917a1dcde01834272f3711`.
It retained all customizations below, including the image-classification
and GIF/WebP original-image changes. Upstream's recursive `withMyPollVotes`
fix and the local multiple-reaction helpers coexist in `NoteEntityService`.

The earlier 2026.11.1 update imported the same update patch used for the VPS
upgrade, based on public commit `a4760f83e6b7e7bb250e72be6060ce5b9fe34dc4`.
The patch SHA-256 is
`4d5cd67a912ab748642c8ac8f8a4542e16ee5f597144aad505746a90a797e24f`.
It retained all customizations below, including hard emoji mute, recent custom
emojis, modal Drive file details, `outgoingAddressFamily` alongside upstream's
`proxyForHpagent` in `HttpRequestService`, and `isCustomEmojiImagePath`
alongside hard emoji mute in `MkCustomEmoji`.

The earlier 2026.12.0 update imported the same update patch used for the VPS
upgrade, based on public commit `fb49b693fe3f02adab6419f68131fd16d14f10ae`
(`2026.11.1-neko.blue.10`).
The patch SHA-256 is
`b6ecd28b77f385cc64b625c5679f5d367b62c4cf72968772924ab5ac8c0a0e3d`.
It retained all customizations below while integrating upstream 2026.12.0
changes: `inactiveLoginProtection` alongside upstream's `ioredis` v6 default
`protocol: 2` (RESP2) in `config.ts`, `outgoingAddressFamily` alongside
`discardResponseBody` in `HttpRequestService`, multiple reactions alongside
`packMany` user deduplication and `aggregateNoteEmojis` optimizations in
`NoteEntityService`, `emailOtp`/`inactiveChallengeId` alongside multipart field
limits in `ApiServerService`, `/fx/:note` alongside `vary` v2 in
`ClientServerService`, `options.inModal` alongside bulk Drive file move
(`moveAction`) in `getDriveFileMenu`/`MkDrive.file.vue`, `choseAndClose: false`
alongside reused `MkEmojiPickerDialog` (`manualShowing`) in `reaction-picker.ts`,
hard emoji mute and wide custom emoji spans alongside `canReact` and computed
`customEmojiFolderRoot` in `MkEmojiPicker`, media effects and seasonal-effect
pause alongside pinch-to-close, reduced animation, and `focusTrap(el, { zIndex })`
in `MkLightbox`, post-submission locking alongside scheduled-post `emit('posted')`
and hashtag reset in `MkPostForm`, forced image compression/video conversion
alongside `isSensitiveForced` and updated compression labels in `use-uploader.ts`
(and matching unit-test mocks), and `@ffmpeg/core`/`@ffmpeg/ffmpeg` in
`packages/frontend/package.json` and `pnpm-lock.yaml`.

The 2026.12.1 update imports the same update patch used for the VPS upgrade,
based on public commit `e67bb86eef589c5dc5436d326dc65763cb24367e`
(`2026.12.0-neko.blue.1.2`).
The patch SHA-256 is
`a4790c92326f47d3454627bb414c42d1c2756273e7259ef3a5cb0c77415368fc`.
It retains all customizations below while integrating upstream 2026.12.1
changes: `EmailService` relocation to `@/core/email/EmailService.js` in
`InactiveLoginProtectionService` and `SigninService`, forced image compression
(`fs.promises.writeFile`) alongside S3 upload cleanup and `S3UploadSource` in
`DriveService`, multiple reactions alongside `MAX_RENOTE_DETAIL_DEPTH` in
`NoteEntityService`, lazy endpoint dispatch (`endpointRegistryPlugin` and
`createLazyEndpoint`) in `ApiServerService` while keeping all custom endpoints
(`admin/accounts/set-inactive-login-bypass`, `drive/files/detect-image`,
`i/media-ranking`, `i/reaction-stats`), media-effect frame layout recalculation
(`updateFrameOverlayRect()`) alongside `image.decode()` anti-flicker and native
fullscreen video fixes in `MkLightbox.item.vue`, hard emoji mute (`isHardMuted`)
alongside soft word-mute notification summaries (`noteSummary`) in
`MkNotification.vue`, removal of `email-address/available` in `misskey-js` while
keeping custom types, `@ffmpeg/core`/`@ffmpeg/ffmpeg` in `pnpm-lock.yaml`, and
`InactiveLoginProtectionService` DI arguments in upstream's new
`AuthenticateService` and `SigninApiService` unit tests.
The application reports `2026.12.1-neko.blue`; the suffix identifies this
modified distribution rather than changing the upstream base release.

## Local modifications

### Adapt the emoji picker to wide custom emojis

Files:

- `packages/frontend/src/components/MkEmojiPicker.vue`
- `packages/frontend/src/components/MkEmojiPicker.section.vue`

After a custom emoji image loads, the picker measures its aspect ratio and
uses between one and three grid columns. Wide emoji artwork is therefore shown
at a readable width instead of being reduced to a square cell. Items that do
not fit at the end of a row flow to the next row.

### Reuse a matching local emoji for a remote reaction

File:
`packages/frontend/src/components/MkReactionsViewer.reaction.vue`

When a displayed remote custom-emoji reaction has the same name as an emoji
installed locally, clicking it sends the matching local emoji reaction. A
remote reaction without a same-named local emoji remains unavailable.

### React from matching emojis in remote note text

File:
`packages/frontend/src/components/global/MkMfm.ts`

For a custom emoji displayed in the body of a remote note, the emoji menu
offers the existing reaction action when an emoji with the same name is
installed locally. The reaction uses the local emoji; if no same-named local
emoji exists, the action remains unavailable as before.

### Respect the configured outgoing address family

File:
`packages/backend/src/core/HttpRequestService.ts`

The HTTP and HTTPS agents receive a Node.js `family` value derived from
Misskey's `outgoingAddressFamily` setting. This makes `ipv4`, `ipv6`, and
`dual` select family `4`, `6`, and `0` respectively, and improves remote image
fetching on hosts where the automatically selected address family is not
usable.

### Configure the maximum reaction image width

Files:

- `locales/ja-JP.yml`
- `packages/frontend/src/preferences/def.ts`
- `packages/frontend/src/pages/settings/preferences.vue`
- `packages/frontend/src/components/MkReactionsViewer.reaction.vue`

When reaction-width limiting is enabled, users can choose a maximum image
width of 70, 140, 210, or 280 pixels. The default remains 70 pixels to preserve
the previous behavior. Images smaller than the selected limit are not enlarged.

### Require login to reveal sensitive media

Files:

- `packages/frontend/src/utility/sensitive-file.ts`
- `packages/frontend/src/components/MkMediaImage.vue`

Guests who click media marked as sensitive are shown the sign-in dialog instead
of having the media revealed. Sensitive image links and image source loading are
also disabled while signed out.

### Allow up to five reactions per note

Main files:

- `packages/backend/migration/1790352000000-MultipleNoteReactions.js`
- `packages/backend/src/core/ReactionService.ts`
- `packages/backend/src/core/entities/NoteEntityService.ts`
- `packages/backend/src/models/NoteReaction.ts`
- `packages/backend/src/server/api/endpoints/notes/reactions/`
- `packages/frontend/src/components/MkReactionsViewer.vue`
- `packages/frontend/src/components/MkReactionsViewer.reaction.vue`
- `packages/frontend/src/composables/use-note.ts`
- `packages/frontend/src/composables/use-note-capture.ts`

Local users can attach up to five different reactions to the same note. Each
reaction can be added or removed independently, while duplicate use of the same
emoji by one user on one note remains disallowed. The note API and streaming
payloads expose all reactions selected by the current user, and retain the
single-reaction field for compatibility with older clients.

For Misskey 2026.10.1, the aggregate reaction updates also retain upstream's
parameterized SQL handling for reaction names and user/reaction cache pairs.

#### Limit local multiple reactions to local and `fedibird.com` notes (`2026.12.0-neko.blue.1.2`)

Files:

- `packages/backend/src/core/ReactionService.ts`
- `packages/backend/test/unit/ReactionService.ts`
- `packages/frontend/src/utility/note-reaction-limit.ts`
- `packages/frontend/src/utility/reaction-picker.ts`
- `packages/frontend/src/composables/use-note.ts`
- `packages/frontend/src/components/MkNote.vue`
- `packages/frontend/src/components/MkNoteDetailed.vue`
- `packages/frontend/src/components/MkReactionsViewer.vue`
- `packages/frontend/src/components/MkReactionsViewer.reaction.vue`
- `packages/frontend/test/unit/note-reaction-limit.test.ts`

Restricts local users' 5-reaction limit to notes authored on the local server
(`neko.blue`, `note.userHost == null`) and `fedibird.com` (case-insensitive),
while limiting notes from all other remote servers to a single reaction per user
(returning standard `ALREADY_REACTED` on attempts to add another reaction).
Remote-user inbound reactions remain unchanged (single-reaction replacement for
all remote users), and any historical notes from other servers that already have
multiple reactions still allow individual deletion while blocking new additions.
Root `package.json` version remains `2026.12.0-neko.blue.1` as requested, and no
database migration, locale, or `misskey-js` changes are required.

On single-reaction remote notes, the frontend matches standard Misskey behavior:
choosing a reaction closes the reaction picker automatically (resolving pure
renotes to the target note via `getAppearNote`), once reacted the footer `+`
button switches to an `×` icon that immediately removes the reaction without a
confirmation dialog, other reaction buttons become non-toggleable while keeping
the right-click "add to emoji palette" action available, and MFM emoji menus
hide the reaction action until the existing reaction is removed.

Validation (`2026.12.0-neko.blue.1.2` patch SHA-256
`7372d6b736b2fd5804bc12d2da62afbdb2a21baa9c3d312c086415c82b82b953`): PASS on the
VPS (`2026.12.0-neko.blue.1`, Node.js `v26.15.1`, pnpm `12.24.0`) for
`sha256sum -c`, clean `git apply --check` / `git apply`, backend typecheck
(`tsc --noEmit` across `src`, `test`, and `test-federation`, 0 errors), frontend
typecheck (`vue-tsc --noEmit`, 0 errors), changed-file ESLint (2 backend and 8
frontend files, 0 errors), frontend Vitest unit tests
(`note-reaction-limit.test.ts`, 2/2 passed), isolated DB-free Vitest execution
against the patched `ReactionService` host-limit cases (5/5 passed; the full
`test/unit/ReactionService.ts` suite was skipped on the VPS because no local
test DB/Redis is running on ports `54312`/`56312`), backend `rolldown` build,
frontend `vite` + locale-inliner build, `misskey.service` restart
(master/worker active on port 3000), and `/api/meta` returning
`2026.12.0-neko.blue.1`. Local `git diff --check`, SPDX check (2,580 files),
clean `HEAD` `git apply --check`, TS/Vue script parsing, and helper assertions
also pass.

### Keep the reaction picker open after selection

File:
`packages/frontend/src/utility/reaction-picker.ts`

For notes that allow multiple reactions (`neko.blue` and `fedibird.com`), the
reaction picker remains open after an emoji is selected, allowing users to add
or remove multiple reactions consecutively; it still closes when users click
outside the picker or press Escape. For single-reaction remote notes, the picker
closes automatically after selection (`2026.12.0-neko.blue.1.2`).

### Crop profile images selected from Drive

Files:

- `locales/ja-JP.yml`
- `packages/frontend/src/pages/settings/profile.vue`
- `packages/frontend/src/utility/drive.ts`
- `packages/i18n/src/autogen/locale.ts`

Profile avatar and banner images selected from Drive now offer the same crop
confirmation as local uploads. Avatar crops use a 1:1 aspect ratio and banner
crops use 2:1. Cropped images are saved as new Drive files in the original
folder, while choosing not to crop keeps the original file. Non-image files and
image-loading failures are handled with an error message.

### Use original GIF/WebP images when visible and resume sensitive APNG

File:
`packages/frontend/src/components/MkMediaImage.vue`

When a GIF or WebP is visible in the timeline, the frontend uses its original
URL instead of the thumbnail URL, regardless of its sensitive flag. This avoids
losing animation through a still thumbnail. MIME types alone do not distinguish
animated from still files, so still GIF/WebP images also use their originals;
bandwidth and memory use may increase. The display frame size is unchanged.

APNG retains the earlier workaround: a sensitive APNG uses the original after
reveal, while a non-sensitive APNG follows the normal thumbnail path. Hidden
images do not opt into originals through this new branch, and existing sensitive
visibility/login protection and data-saver behavior are unchanged. The normal
`disableShowingAnimatedImages` branch remains before this workaround. Explicit
`raw` or `loadRawImages` still has the pre-existing highest priority, including
over the animation-disable preference; this update does not change that order.

URL selection is covered by 14 regression cases in
`packages/frontend/test/unit/media-image-url.test.ts`. The publication passed
all 215 frontend tests, frontend type checking/build, changed-file lint, SPDX
and locale-safety checks. Actual browser animation playback was not re-tested
against the production server by this publication.

### Show a reaction ranking on the profile reactions tab

Files:

- `packages/backend/src/server/api/endpoints/i/reaction-stats.ts`
- `packages/backend/src/server/api/endpoint-list.ts`
- `packages/frontend/src/pages/user/reactions.vue`
- `packages/misskey-js/src/autogen/`

The signed-in user's profile reaction tab shows the total number of reactions
they currently have attached to notes and a ranking grouped by emoji. The total
includes every active reaction, while the ranking is limited to the top 100
emoji types, ordered by count and then reaction name. The private aggregate API
only returns statistics for the authenticated user. A share button opens the
post composer with the total and the top 10 ranking entries already filled in;
the user can review or edit the text before posting.

### Prefer browser-side H.264 video conversion

Files:

- `packages/frontend/src/utility/compatible-video.ts`
- `packages/frontend/src/utility/video-ffmpeg.ts`
- `packages/frontend/src/composables/use-uploader.ts`
- `packages/frontend/src/components/MkUploaderItems.vue`
- `packages/frontend/src/components/MkPostForm.vue`
- `locales/ja-JP.yml`
- `packages/i18n/src/autogen/locale.ts`
- `packages/frontend/test/unit/compatible-video.test.ts`
- `packages/frontend/test/unit/compatible-video-core.test.ts`
- `packages/frontend/test/unit/use-uploader-video.test.ts`

New local video uploads default to compatibility mode, producing fast-start MP4
with H.264 and AAC-LC in the browser. Low compression caps the long edge at 1920
pixels and the frame rate at 60 fps; medium/high use 1280/854 pixels and 30 fps.
All four compression levels decode and re-encode through browser-side FFmpeg,
including no-compression mode, which basically preserves resolution and frame
rate while using CRF 18. Low/medium/high use CRF 20/23/28. Output is H.264 Main,
8-bit yuv420p, with AAC-LC at 48 kHz and two channels when audio is present.
Rotation and non-square pixels are normalized; silent video stays silent.
Actual output codecs and upload size limits are checked before uploading.
Unsupported inputs, HDR, cancellation and conversion errors block upload until
the user retries or explicitly selects
legacy mode. Switching to legacy resets compression to none; existing legacy
compression remains selectable. Existing Drive files and third-party API clients
are unaffected. No backend API or database changes are required.

The uploader serializes compatibility conversion across uploader instances in
the same tab, displays progress and a keep-open notice, and allows a pending post
to wait for conversion.
Posting locks editing and duplicate submission; an abort action remains available.
Browser unload warnings are best effort and cannot prevent mobile app termination.

The conversion worker, core JavaScript and WASM are served by this Misskey
installation, with no runtime CDN dependency. The engine is downloaded on first
use (about 32 MB), and its worker is terminated after every job. Loading times out
after 120 seconds. The single-threaded core does not require SharedArrayBuffer
or COOP/COEP headers. Conversion uses the user's device, not a server-side encoder.

Dependencies are pinned in `packages/frontend/package.json` and `pnpm-lock.yaml`:
`@ffmpeg/ffmpeg` 0.12.15 (MIT) and `@ffmpeg/core` 0.12.10
(GPL-2.0-or-later, as declared by the npm package). Corresponding source and build
instructions are maintained in the
[ffmpeg.wasm repository](https://github.com/ffmpegwasm/ffmpeg.wasm).

### Manually classify an owned Drive image and share its scores

Files:

- `packages/backend/src/server/api/endpoints/drive/files/detect-image.ts`
- `packages/backend/src/server/api/endpoint-list.ts`
- `packages/frontend/src/utility/get-drive-file-menu.ts`
- `packages/frontend/src/utility/detect-drive-image.ts`
- `packages/misskey-js/src/autogen/`
- `scripts/test-image-detection.mjs`

The Drive file menu offers manual image classification for supported still
images. The authenticated API checks ownership, including for moderators,
before reading the original. It validates both the declared and detected MIME
types, rejects animated/multipage images, and limits input to 20 MiB and
40 million pixels. JPEG, PNG, WebP, AVIF, TIFF, BMP and ICO are offered; videos,
GIF and APNG are not. Animation that cannot be identified from the menu's MIME
type alone is rejected by the server.

Images use the existing automatic detector's preprocessing: 299 x 299 pixels,
orientation correction and gray background for transparency. The existing
configured sensitive-detector service is called server-side; its API key is
never sent to the browser. Missing, invalid or failed predictions produce an
error instead of zero scores. No classification result is saved and none of
`isSensitive`, `maybeSensitive` or `maybePorn` is changed.

The dialog displays Neutral, Drawing, Hentai, Porn and Sexy in that order as
percentages with two decimal places, under the title
`画像判定結果（機械学習による参考値）`. Acknowledge closes the dialog. Share
opens the normal post composer with the displayed text and the analyzed file;
it does not publish automatically or override the normal visibility setting.
The file is refreshed before sharing to preserve its current sensitive flag.

This is the simplified implementation applied in the shared server-update
record: no result cache or custom server-wide concurrency queue is added.
Repeated clicks on the same image in one client are coalesced. The standard
Misskey API rate limit is 3 requests per minute at `rateLimitFactor: 1`; role
coefficients and the existing production-mode limiter still apply. It is not
a fixed limit independent of those settings. The browser waits up to 150
seconds; detector-side requests use the existing server timeout setting.

Run `node scripts/test-image-detection.mjs .` from the repository root for the
29 isolated mock-based regression checks. They cover ownership, input limits,
prediction validation, temporary-file cleanup, close/share behavior and
duplicate clicks, but do not replace live database/HTTP or UI integration tests.
This feature adds no database schema or migration changes. The detector's
installation, API key, runtime configuration and role settings remain private
deployment concerns and are not included in this publication.

Known limit of the deployed implementation: for originals in external storage,
the 20 MiB check is repeated after downloading the original. Transfer itself
uses the existing server-wide `maxFileSize` limit, not a dedicated 20 MiB stream
limit. If the stored size and the actual object differ, more than 20 MiB may be
downloaded before rejection. This publication preserves the deployed source;
per-request transfer limiting would be a separate server change.

Publication validation: PASS for all 29 isolated checks, 201 existing frontend
tests, backend/frontend type checks, API/client regeneration, backend/frontend
builds, changed-file lint, SPDX and locale-safety checks. Live HTTP/DB and
production UI revalidation were SKIPPED here (no local test services and no
production changes); the shared chat records successful server-side testing.

### Completely hide muted emojis (optional hard-mute mode)

Files:

- `locales/ja-JP.yml`
- `packages/frontend/src/components/MkEmojiPicker.section.vue`
- `packages/frontend/src/components/MkEmojiPicker.vue`
- `packages/frontend/src/components/MkNoteDetailed.vue`
- `packages/frontend/src/components/MkNotification.vue`
- `packages/frontend/src/components/MkReactionsViewer.reaction.vue`
- `packages/frontend/src/components/MkReactionsViewer.vue`
- `packages/frontend/src/components/global/MkCustomEmoji.vue`
- `packages/frontend/src/components/global/MkEmoji.vue`
- `packages/frontend/src/pages/chat/XMessage.vue`
- `packages/frontend/src/pages/settings/mute-block.emoji-mute.vue`
- `packages/frontend/src/pages/user/reactions.vue`
- `packages/frontend/src/preferences/def.ts`
- `packages/frontend/src/utility/emoji-mute.ts`
- `packages/frontend/test/setup.unit.ts`
- `packages/frontend/test/unit/hard-emoji-mute.test.ts`
- `packages/i18n/src/autogen/locale.ts`

Settings > Mute and block > Emoji mute adds
`ミュートした絵文字を完全に非表示にする`. It reuses the existing mute list,
defaults to OFF and is not synchronized between devices. OFF retains the usual
replacement-icon behavior; ON removes matching Unicode/custom emoji elements
instead of displaying that icon. The settings list explicitly ignores muting
so its entries remain visible and can be unmuted.

Reaction buttons and counts are filtered before display limits, including the
viewer's own reactions. Reaction animations and detail tabs respect the filter.
The picker filters categories, search results, history and pinned entries, and
prevents selecting hidden entries through keyboard completion. Notifications,
chat reaction displays and the profile ranking display also use the filter;
this does not delete reactions, suppress notification delivery or change API
statistics. Local custom-emoji aliases are normalized while distinct remote
hosts remain distinct, following the existing mute rules.

The follow-up sizing fix is included: visible emoji retain parent class/style
attributes and load listeners through a single conditional root, preserving
thumbnail sizes and the earlier wide-emoji picker behavior. Hard-muted emoji
still render no element.

Supplemental provenance: the files above include the changes from the two
patches applied in the shared VPS chat:

- `hard-emoji-mute-2026.11.0-neko-blue-v2.patch`, SHA-256
  `9b8467393e4ba7edefd2e5865ca1ac5d93605242e868e5d1ae29021fcac4a644`.
- `hard-emoji-mute-sizing-fix.patch`, SHA-256
  `d2e96d43ba15f568f13a786fa9a9e7be4385f56a67090b03cfe5edce5f7202fd`.

The 17 source/test/generated files were checked against the combined patch
tree without further implementation changes. No backend, database schema,
dependency or runtime-configuration changes are required. Per-note reaction
hiding is not part of this feature.

Known behavior retained from the deployed patches: profile ranking totals and
the ranking-share text are still generated from the unfiltered statistics.
Sharing can therefore include emoji names hidden in the ranking display; this
is a visual filter, not removal from shared post content or stored records.
Filtering the shared ranking text would require a separate implementation
change and matching server deployment.

Publication validation: PASS for all 242 frontend tests (including the 27
hard-mute/sizing regressions), frontend type checking, locale regeneration,
complete build, changed-file lint, SPDX and locale-safety checks. Live VPS UI
revalidation is SKIPPED here; this publication does not modify the running
server. The shared chat records successful patch application, builds and
service startup; final post-fix visual confirmation is not recorded there.
Supplemental test-file lint reports two BASELINE errors in the unchanged
`setup.unit.ts` scaffolding (`prefer-const` and `padded-blocks`); neither is on
the added preference definition. The new hard-mute test file itself passes.

### Show recently registered custom emojis

Files:

- `locales/ja-JP.yml`
- `packages/backend/src/server/api/endpoints/emojis.ts`
- `packages/backend/test/unit/server/api/endpoints/emojis.ts`
- `packages/backend/test/e2e/endpoints.ts`
- `packages/frontend/src/pages/about.emojis.vue`
- `packages/i18n/src/autogen/locale.ts`
- `packages/misskey-js/src/autogen/endpoint.ts`
- `packages/misskey-js/src/autogen/entities.ts`
- `packages/misskey-js/src/autogen/types.ts`
- `packages/misskey-js/etc/misskey-js.api.md`

For signed-in users, the custom-emoji tab on the server information page shows
a recent-emoji section above the existing search and category listing. It reuses
the existing emoji cards and their menus. The display-count selector offers 10, 30, 50, 100
and 200 entries, defaults to 30, and is not persisted. The page fetches up to
200 entries once per mount; changing the count slices that list without
another request. Loading, empty, failure and retry states are included.

The public `emojis` API accepts `sort: 'recent'` and `limit` (1–200, default
30). Recent mode returns local emojis by descending registration ID; editing
an existing emoji does not make it newly registered. `limit` applies only to
recent mode. Without a sort parameter, the complete category/name-sorted
listing remains unchanged. No database migration or dependency change is
required.

Supplemental provenance: the implementation matches the deployed
`misskey-2026.11.0-recent-emojis.patch`, SHA-256
`62985276497dc9055b97af37715ce3201659876afe195c8656325403b5d31724`.
Publication also includes API report regeneration and HTTP regression cases;
these do not change deployed application behavior. The shared chat records
successful VPS build/startup and confirmation of the section and default
30-entry selection. The final 200-entry visual check is not recorded there.

Publication validation: PASS for 14 endpoint unit tests, all 242 frontend
tests, frontend/backend type checking, full build, locale/API regeneration,
changed-file lint, SPDX and locale safety. HTTP/DB tests are UNAVAILABLE:
the local test database at `127.0.0.1:54312` could not be reached, so the
additional HTTP regression cases are not counted as passing. Production
revalidation is SKIPPED; this publication does not modify the running VPS.

#### Show recent custom emojis only to signed-in users

File: `packages/frontend/src/pages/about.emojis.vue`

The page shows the recent-emoji section and requests recent entries only when
the viewer is signed in. Guests can still use the regular emoji list and
search. The `emojis` API remains public.

This follow-up applies `misskey-recent-emojis-login-only.patch`, SHA-256
`1288fa8af89c95a69584fbd2ea984e7953a03af5c3668a47a536bf31486fd5ef`.

### Keep drive file details interactive inside modal dialogs

Files:

- `packages/frontend/src/components/MkDrive.file.vue`
- `packages/frontend/src/components/MkPageWindow.vue`
- `packages/frontend/src/os.ts`
- `packages/frontend/src/utility/get-drive-file-menu.ts`

Drive items inherit the existing modal context. When a file context menu is
opened inside a modal, its file-details action opens a modal page window
instead of an ordinary page window. This registers details with the existing
focus-trap management: the selector behind details stays blocked, and closing
an image preview restores interaction to details rather than leaving it inert.
Closing details restores the selector, and closing the selector restores its
parent dialog. This fixes the reported deck-UI watermark editor workflow.

`os.pageWindow` accepts an optional modal flag, defaulting to false.
`MkPageWindow` uses `MkModalWindow` only for modal requests, with close/Escape
handling and popup disposal. Ordinary page windows retain their resize,
navigation, reload and context-menu controls. The normal file-details link
outside modal dialogs is unchanged. No backend, API, locale, dependency or
database changes are required.

Supplemental provenance: these four files match the VPS-applied
`fix-modal-drive-file-details.patch`, SHA-256
`6272cc8642f49f169b11185714c1f76c034c4afd09ba8ddbbe825ad592bf5998`.
The shared chat records successful patch application, changed-file lint,
full build and service startup. Final browser confirmation is not recorded
there; this publication does not modify or restart the running VPS.

Publication validation: PASS for frontend build and type checking, all 242
frontend unit tests, changed-file lint, SPDX and locale safety. An isolated
mounted-component check against this source also passes modal-context/menu
routing, ordinary-window preservation, blocking the underlying selector,
three image-preview close/recovery cycles and detail/selector close recovery.
These DOM checks do not replace a live browser check of native inert behavior;
production browser revalidation is SKIPPED for this source publication.

### Force WebP compression for local static PNG, JPEG and WebP uploads of 500 KiB or more

Files:

- `packages/backend/src/core/ImageProcessingService.ts`
- `packages/backend/src/core/DriveService.ts`
- `packages/backend/test/unit/core/DriveService.ts`
- `packages/frontend/src/utility/image-compression.ts`
- `packages/frontend/src/preferences/def.ts`
- `packages/frontend/src/pages/settings/drive.vue`
- `packages/frontend/src/composables/use-uploader.ts`
- `packages/frontend/test/unit/use-uploader-image.test.ts`

Local uploads of static `image/png`, `image/jpeg` and `image/webp` files at or
above 500 KiB (512,000 bytes) are compressed automatically on both the browser
uploader and the backend `DriveService`.

- Frontend: Drive settings remove the "none" (`0`) choice from the default
  image compression level and normalize legacy `0` preferences to medium (`2`).
  In the uploader, static PNG/JPEG/WebP files of 500 KiB or more hide the
  "none" option and force compression (low: 2000 px / 85%, medium: 1500 px /
  85%, high: 1125 px / 85%), including after client-side image edits,
  watermarks or frames. Smaller PNG/JPEG/WebP files (< 500 KiB) and animated
  images (APNG, animated WebP) keep the per-item "none" option available.
- Backend: `DriveService.addFile()` checks uploadable MIME types and
  `maxFileSizeMb` first, then converts local non-link static PNG/JPEG/WebP
  uploads of 500 KiB or more to WebP (max 1500 px on the longer edge, quality
  85, orientation normalized, metadata stripped) via `ImageProcessingService`.
  System uploads (`user: null`, such as custom emoji ZIP import and remote
  emoji copy), remote users, link files and animated images (APNG / multi-page
  PNG / animated WebP) are excluded; regular local uploads including admin
  custom emoji UI uploads follow the same rule.
- Size safeguard: Both frontend and backend keep the original file if the
  compressed output is not smaller than the original (including WebP-to-WebP
  recompression in WebP-capable browsers). Drive capacity is checked against
  the compressed size, and temporary files are cleaned up in a `finally` block.
  No database migration, API schema change or new dependency is required.

Validation: PASS on the VPS (`2026.11.1-neko.blue`, Node.js 26.13.1) for
changed-file ESLint, backend/frontend type checks, all 16 frontend uploader
tests (`use-uploader-image.test.ts` and `use-uploader-video.test.ts`), full
`pnpm build`, service startup, `/api/meta` check and live browser/upload
verification. On the initial VPS run, 8 of 9 cases in
`packages/backend/test/unit/core/DriveService.ts` passed and the 9th failed due
to reusing a mutated mock `FileInfo` object across two calls in the same test;
this publication includes the `mockResolvedValueOnce` test fix (updated patch
SHA-256 `cfc973ec1abd38405ee77bec2766c8cd7228b18819935ecbc36b4c836794f717`;
original VPS-applied patch SHA-256
`e2f94bdade14007caeff539cdd1ad0515e30aa4c959ccf01b9f74ffebb133d51`). Local
`git diff --check`, SPDX check (2,509 files) and helper assertions also pass.

Follow-up validation (`2026.11.1-neko.blue.7.1`, static WebP inclusion; app
version remains `2026.11.1-neko.blue.7`): PASS on the VPS (`Node.js 26.13.1`)
for changed-file ESLint, backend/frontend type checks, all 17 frontend uploader
tests (`use-uploader-image.test.ts` and `use-uploader-video.test.ts`), the new
WebP cases in `packages/backend/test/unit/core/DriveService.ts` (9 of 10 passed;
the remaining 1 is the pre-existing unpatched mock reuse line on the VPS copy
that is already fixed here), full `pnpm build`, service restart and live
browser/upload verification. Applied patch SHA-256:
`1ffe13590bde42edb71bfef3db6a8ca59046ba9997285c648cd3d7b6ef5db3f6`. Local
`git diff --check`, SPDX check (2,537 files) and helper assertions also pass.

### Show a personal media post ranking on the Activity tab and draft a post

Files:

- `packages/backend/src/server/api/endpoints/i/media-ranking.ts`
- `packages/backend/src/server/api/endpoint-list.ts`
- `packages/backend/test/unit/server/api/endpoints/i/media-ranking.ts`
- `packages/frontend/src/pages/user/activity.vue`
- `packages/frontend/src/pages/user/activity.media-ranking.vue`
- `packages/frontend/src/utility/media-ranking.ts`
- `packages/frontend/test/unit/media-ranking.test.ts`
- `locales/ja-JP.yml`
- `packages/i18n/src/autogen/locale.ts`
- `packages/misskey-js/src/autogen/`
- `packages/misskey-js/etc/misskey-js.api.md`

Signed-in users see a self-only "Media post ranking" (`メディア投稿ランキング`)
section at the top of their own profile Activity tab (above Heatmap).

- Backend (`i/media-ranking`): A private, credential-required (`secure: true`)
  endpoint queries the signed-in user's own `public` and `home` notes within the
  requested `sinceDate` / `untilDate` window, excluding replies, renotes
  (including quote renotes), channel posts, notes without surviving `image/*` or
  `video/*` Drive files, and notes with a score of 0. Images and videos are
  ranked together by `total reactions + renoteCount + repliesCount + clippedCount`
  (excluding private favorites), breaking ties by newest note (`note.id DESC`).
  Sensitive media and CW notes are included by default and can be excluded via
  `excludeSensitive: true`. Each ranked item returns the first surviving image
  or video Drive file attached to the note. No database migration or new
  dependency is required.
- Frontend: Users can choose from period presets (last 7 days, last 30 days,
  this month, last month, this year, all time) or a custom start/end date range,
  and toggle sensitive/CW exclusion. The top 10 notes are listed with rank,
  thumbnail, total engagement score and breakdown, timestamp, link to the
  original note, and individual selection checkboxes, plus `TOP4` (default) and
  `TOP10` quick-select presets. Clicking the share button opens the post
  composer (`os.post`) pre-filled with the title and period label only (no URLs
  or note excerpts) together with the selected Drive files in rank order
  (deduplicated and reusing existing Drive files without re-uploading).

Validation: PASS on the VPS (`2026.11.1-neko.blue`, Node.js 26.13.1, pnpm
12.20.0) for `i18n` and `misskey-js` builds, changed-file ESLint, backend and
frontend type checks (`tsc` and `vue-tsc`), frontend unit tests
(`media-ranking.test.ts`, 6/6 passed), backend unit tests
(`media-ranking.ts`), full `pnpm build`, service restart, `/api/meta` and
unauthenticated `/api/i/media-ranking` (`ACCESS_DENIED`) checks, and live
production browser verification (synced patch SHA-256
`6c132d2e06b20469f1d0fc23b3bc3bf0b884a528436e35fae2d3b1cb92322582`; initial
VPS-applied patch SHA-256
`f79cc8573344ba2c6354530755ec93ff9fcb2506ed63adfa4660839719378e48`, followed by
the two TypeScript type fixes applied before the passing checks and build).
Local `git diff --check`, SPDX check (2,514 files) and helper assertions also
pass.

### Protect inactive accounts with email OTP, automatic stale token revocation, and admin bypass

Files:

- `.config/example.yml`
- `locales/ja-JP.yml`
- `packages/backend/src/config.ts`
- `packages/backend/src/core/CoreModule.ts`
- `packages/backend/src/core/InactiveLoginProtectionService.ts`
- `packages/backend/src/core/QueueService.ts`
- `packages/backend/src/queue/QueueProcessorModule.ts`
- `packages/backend/src/queue/QueueProcessorService.ts`
- `packages/backend/src/queue/processors/CleanupInactiveTokensProcessorService.ts`
- `packages/backend/src/server/api/ApiServerService.ts`
- `packages/backend/src/server/api/AuthenticateService.ts`
- `packages/backend/src/server/api/SigninApiService.ts`
- `packages/backend/src/server/api/SigninService.ts`
- `packages/backend/src/server/api/endpoint-list.ts`
- `packages/backend/src/server/api/endpoints/admin/accounts/set-inactive-login-bypass.ts`
- `packages/backend/src/server/api/endpoints/admin/show-user.ts`
- `packages/backend/src/server/api/endpoints/reset-password.ts`
- `packages/backend/src/types.ts`
- `packages/backend/test/unit/core/InactiveLoginProtectionService.ts`
- `packages/backend/test/unit/server/api/SigninApiService.inactive.ts`
- `packages/frontend/src/components/MkSignin.email-otp.vue`
- `packages/frontend/src/components/MkSignin.vue`
- `packages/frontend/src/pages/admin-user.vue`
- `packages/frontend/src/pages/admin/modlog.ModLog.vue`
- `packages/i18n/src/autogen/locale.ts`
- `packages/misskey-js/src/consts.ts`
- `packages/misskey-js/src/entities.ts`
- `packages/misskey-js/src/autogen/`
- `packages/misskey-js/etc/misskey-js.api.md`

Optional configuration under `inactiveLoginProtection` in `.config/default.yml`
(disabled by default; no database migration or new dependency is required) adds
hijacking protection for long-inactive local accounts:

- Scope and activity detection: Applies to active local accounts excluding
  moderators/administrators (`RoleService.isModerator`), bots (`isBot`), and
  accounts with 2FA or passkeys enabled. Effective last activity uses the newest
  timestamp among `user.lastActiveDate`, latest successful `signin`, latest
  `access_token` usage/creation, and account creation, and native-token API
  authentication refreshes `lastActiveDate` in the background at most once per
  hour so API-only clients are not misclassified.
- Sign-in verification: After CAPTCHA verification and password verification
  succeed for an inactive account (default 30 days; updated from 90 days in
  `2026.12.0-neko.blue.1.1`), accounts with a verified
  email receive a 6-digit single-use verification code stored hashed in Redis
  (default 10-minute TTL, 5-attempt limit, 60-second resend cooldown, 5 sends
  per hour) paired with a short-lived `challengeId` so `MkSignin` completes the
  check in-place without re-running single-use CAPTCHA tokens. Inactive accounts
  without a verified email are rejected with a dedicated error prompting them to
  contact an administrator. Completing an email password reset refreshes
  `lastActiveDate` and regenerates the native `user.token`.
- Automatic stale-token revocation: A daily BullMQ system job
  (`cleanupInactiveTokens`, 03:15) revokes native `user.token` sessions of
  inactive accounts and deletes `access_token` records unused for longer than
  `inactivityDays` (keeping active app tokens intact). On-demand checking in
  `AuthenticateService` also revokes stale native tokens before the daily job
  runs.
- Admin visibility and temporary bypass: `admin/show-user` and `admin-user.vue`
  display the protection state, effective last active timestamp, and active
  bypass expiration. Moderators can grant or revoke a temporary bypass
  (default 24 hours, stored in Redis) via
  `admin/accounts/set-inactive-login-bypass`, logged in moderation logs as
  `bypassInactiveLoginLock` / `revokeInactiveLoginLockBypass`.

Validation: PASS on the VPS (`2026.11.1-neko.blue`, Node.js 26.13.1, pnpm
12.20.0) for the deployed patch (SHA-256
`3e692ae7fb186d36a71ac2ad0b9b47cf8e485525f6a44a1f18e84e36d2ee0e09`): `i18n` and
`misskey-js` builds, backend/frontend type checks (`tsc` and `vue-tsc`),
changed-file ESLint (16 backend and 4 frontend files), new backend unit tests
(`InactiveLoginProtectionService.ts` and `SigninApiService.inactive.ts`), full
`pnpm build`, `.config/default.yml` YAML validation with
`inactiveLoginProtection.enabled: true`, service restart, `/api/meta`
(`2026.11.1-neko.blue`), and unauthenticated
`/api/admin/accounts/set-inactive-login-bypass` (`401 CREDENTIAL_REQUIRED`).
Local `git diff --check`, SPDX check (2,520 files), clean `git apply --check`,
AST parsing, and helper/config assertions also pass. Production browser UI
verification of the admin user view and inactive OTP sign-in flow is left to
operator verification.

#### Shorten default inactivity threshold from 90 days to 30 days (`2026.12.0-neko.blue.1.1`)

Files:

- `.config/example.yml`
- `packages/backend/src/config.ts`
- `packages/backend/test/unit/core/InactiveLoginProtectionService.ts`
- `packages/backend/test/unit/server/api/SigninApiService.inactive.ts`

Updates the default `inactiveLoginProtection.inactivityDays` value from `90` to
`30` days (exporting `resolveInactiveLoginProtectionConfig` and
`InactiveLoginProtectionConfigSource` for direct unit-test coverage) and aligns
`.config/example.yml` and the backend unit tests with the 30-day threshold.
Root `package.json` version remains `2026.12.0-neko.blue.1` as requested;
email templates, admin user details, and locale strings read `inactivityDays`
dynamically, so no frontend, locale, `misskey-js`, or database migration
changes are required.

Validation (`2026.12.0-neko.blue.1.1` patch SHA-256
`b4fe0e8b0e69b931a9aa91a67bbf6342977c17855ab9e4184262de035b0d7ff5`): PASS on the
VPS (`2026.12.0-neko.blue.1`) for `sha256sum -c`, clean `git apply --check` /
`git apply`, `pnpm --filter backend typecheck` (`tsc --noEmit`, 0 errors),
changed-file backend ESLint (`config.ts`, `InactiveLoginProtectionService.ts`,
`SigninApiService.inactive.ts`, 0 errors), backend Vitest unit tests (2 files /
16 tests passing), `pnpm --filter backend build` (`rolldown -c`),
`.config/default.yml` YAML validation with `inactivityDays: 30`,
`misskey.service` restart (master/worker active), and `/api/meta` returning
`2026.12.0-neko.blue.1`. Local `git diff --check`, SPDX check (2,578 files),
clean `HEAD` `git apply --check`, AST parsing, and config-resolver assertions
also pass.

### Add year-round seasonal screen effects with a shared Canvas 2D engine

Files:

- `packages/frontend/src/boot/main-boot.ts`
- `packages/frontend/src/utility/seasonal-effect.ts`
- `packages/frontend/src/utility/seasonal-canvas-effect.ts`
- `packages/frontend/src/utility/seasonal-effect-loader.ts`
- `packages/frontend/src/utility/seasonal-presets-winter.ts`
- `packages/frontend/src/utility/seasonal-presets-spring.ts`
- `packages/frontend/src/utility/seasonal-presets-summer.ts`
- `packages/frontend/src/utility/seasonal-presets-autumn.ts`
- `packages/frontend/test/unit/seasonal-effect.test.ts`

Extends the existing opt-in "Seasonal screen effect" (`enableSeasonalScreenEffect`,
still disabled by default) from WebGL snowfall and sakura to a full year-round
calendar powered by a shared Canvas 2D particle engine and quarter-split lazy
presets (superseding the initial standalone `christmas-effect.ts` module):

- Schedule and hemisphere rules (`seasonal-effect.ts`):
  - Fixed-date events shared across both hemispheres:
    - Jan 1–7: `new-year` (gold leaf, koma, shuttlecock, kagamimochi, subtle
      plum blossoms, rare blue maneki-neko).
    - Feb 4–14: `valentine` (hearts, ribbon, chocolate, gold star, rare paw
      chocolate and blue heart).
    - Feb 20–22: `cat-day` (`neko.blue` blue/sky paws, cat silhouette, bell,
      fish, yarn ball, sky star).
    - Oct 16–30 / Oct 31: `halloween` / `halloween-day` (pumpkins, bats,
      ghosts, candy, purple stars, rare witch-hat blue paw and black cat;
      enhanced density, twinkle, and rare ratio on Oct 31).
    - Dec 1–23 / Dec 24–25: `christmas` / `christmas-eve` (snowflakes, gold
      stars, red ornaments, holly, bells, rare Santa hat and blue paw; enhanced
      density, twinkle, and rare ratio on Dec 24–25).
  - Northern hemisphere seasonal effects:
    - Jan 8–31 and Dec 26–31: existing WebGL `snow`.
    - Feb 1–3: `setsubun` (beans, berry-less green holly leaves, ehomaki, red/blue
      oni masks, rare horned blue paw).
    - Feb 24–Mar 3: `hinamatsuri` (peach blossoms, enlarged hina-arare and
      hishimochi, bonbori, rare gold fan and pink paw).
    - Mar 4–Apr 27: existing WebGL `sakura`.
    - Apr 28–May 5: `kodomo-no-hi` (breezing koinobori, kabuto, kashiwamochi,
      iris, young leaves, rare blue koinobori and kabuto blue paw).
    - May 6–31: `fresh-green` (young leaves, clovers, white blossoms, rising sun
      motes, rare four-leaf clover and green paw).
    - Jun 1–30: `rainy-season` (slanted rain streaks mixed with blue/purple/sky
      hydrangeas, rare teruteru-bozu and blue umbrella).
    - Jul 1–7: `tanabata` (Milky Way stars, breezing bamboo leaves and tanzaku,
      rare gliding shooting star and blue paw tanzaku).
    - Jul 8–31: `sunflower` (sunflowers, rising sun sparks and drops, rare straw
      hat and honeybee).
    - Aug 1–15: `summer-beach` (rising ocean bubbles, seashells, starfish, swim
      rings, watermelon, rare blue swim ring and dolphin).
    - Aug 16–31: `summer-festival` (subtle background blooming mini-fireworks,
      rising sparks, goldfish, water yoyo, uchiwa, lanterns, rare blue goldfish
      and blue paw).
    - Sep 1–14: `cosmos` (pink/white/rose cosmos and petals, rare sky-blue cosmos
      and blue paw).
    - Sep 15–30: `tsukimi` (rising moonlight dust, tsukimi dango, breezing
      susuki, gold stars, full moon, rare moon rabbit and blue paw).
    - Nov 1–30: `autumn-leaves` (fluttering red/orange maple and ginkgo leaves,
      rare acorn and autumn paw).
    - Off periods: Feb 15–19, Feb 23, and Oct 1–15.
  - Southern hemisphere seasonal effects: existing WebGL `snow` remains Jul 1–Aug 31.
  - Preview override: When `enableSeasonalScreenEffect` is enabled, the
    `?seasonalEffect=` query parameter accepts any of the 21 effect IDs
    (`new-year`, `setsubun`, `valentine`, `cat-day`, `hinamatsuri`,
    `kodomo-no-hi`, `fresh-green`, `rainy-season`, `tanabata`, `sunflower`,
    `summer-beach`, `summer-festival`, `cosmos`, `tsukimi`, `halloween`,
    `halloween-day`, `autumn-leaves`, `christmas`, `christmas-eve`, `snow`,
    `sakura`) or `none` (unrecognized values fall back to the calendar date).
- Shared Canvas 2D engine and code splitting (`seasonal-canvas-effect.ts`,
  `seasonal-effect-loader.ts`, `seasonal-presets-*.ts`):
  - Renders programmatically drawn vector Canvas 2D sprites (no external image
    assets) across 6 motion styles (`fall`, `flutter`, `rain`, `rise`, `breeze`,
    `shoot`) plus optional background mini-fireworks (`summer-festival`).
  - Dynamically imports only the shared engine and active seasonal quarter chunk
    when an effect is active, uses tuned gentle translucency and motion
    (`densityScale: 2.0`, `sizeScale: 1.0`, `opacityScale: 0.6`,
    `speedScale: 1.5`), adapts colors live via `watch(store.r.darkMode, ...)`,
    and pauses animation frames while the tab is hidden (`visibilitychange`).
  - No backend, API, database migration, locale, or dependency changes are
    required.

Validation: PASS on the VPS (`2026.11.1-neko.blue`, Node.js 26.13.1, pnpm
12.20.0) for the deployed all-seasons patch (SHA-256
`2b91abfe8837fc166400c5cdb4cd3b988b2cf864689f4aeacf20ea9dfb2b29fb`, built on the
earlier Christmas patch
`e5251d28b905e33bf3f31974eb7fc6b4b569364c942ea4c73ed1b6fdc8a83c36`):
`sha256sum -c`, `git apply --check`, changed-file ESLint (9 frontend files),
Vitest unit suite (`seasonal-effect.test.ts`, 5/5 passed), frontend type check
(`vue-tsc --noEmit`), `pnpm --filter frontend build && pnpm build-assets`,
service restart (`misskey.service` master/worker active), `/api/meta`
(`2026.11.1-neko.blue`), and operator live browser confirmation. Local
`git diff --check`, SPDX check (2,528 files), clean `HEAD` forward/reverse
`git apply --check`, TypeScript syntax checks, and 19-preset mock DOM/Canvas
lifecycle assertions also pass.

### Per-file media effects and interactive preview page

Files:

- `locales/ja-JP.yml`
- `packages/backend/src/core/DriveService.ts`
- `packages/backend/src/misc/media-effect.ts`
- `packages/backend/src/models/DriveFile.ts`
- `packages/backend/src/models/json-schema/drive-file.ts`
- `packages/backend/src/server/api/endpoints/drive/files/update.ts`
- `packages/backend/test/unit/core/DriveFileMediaEffect.ts`
- `packages/frontend/src/boot/main-boot.ts`
- `packages/frontend/src/components/MkDriveFileThumbnail.vue`
- `packages/frontend/src/components/MkLightbox.item.vue`
- `packages/frontend/src/components/MkLightbox.vue`
- `packages/frontend/src/components/MkMediaEffectEditWindow.vue`
- `packages/frontend/src/components/MkMediaEffectOverlay.vue`
- `packages/frontend/src/components/MkMediaImage.vue`
- `packages/frontend/src/components/MkMediaVideo.vue`
- `packages/frontend/src/components/MkPostForm.vue`
- `packages/frontend/src/components/MkPostFormAttaches.vue`
- `packages/frontend/src/components/MkUploaderItems.vue`
- `packages/frontend/src/composables/use-uploader.ts`
- `packages/frontend/src/pages/drive.file.info.vue`
- `packages/frontend/src/pages/media-effects-preview.vue`
- `packages/frontend/src/router.definition.ts`
- `packages/frontend/src/ui/_common_/common.ts`
- `packages/frontend/src/utility/get-drive-file-menu.ts`
- `packages/frontend/src/utility/media-effect-renderer.ts`
- `packages/frontend/src/utility/media-effect.ts`
- `packages/frontend/src/utility/seasonal-canvas-effect.ts`
- `packages/frontend/src/utility/seasonal-effect-controller.ts`
- `packages/frontend/src/utility/snowfall-effect.ts`
- `packages/frontend/test/unit/media-effect.test.ts`
- `packages/i18n/src/autogen/locale.ts`
- `packages/misskey-js/src/autogen/types.ts`

Local users can attach visual overlay effects to their own `image/*` (including
GIF/WebP/APNG) and `video/*` Drive files, and preview them on a dedicated page
without affecting ActivityPub federation:

- Storage and federation safety:
  - Effect settings (`{ kind, intensity }`) are persisted in the existing
    `DriveFile.properties.mediaEffect` (`jsonb`) field, so no database migration
    is required.
  - `ApRendererService.renderDocument()` only reads `width` and `height` from
    `properties`, leaving ActivityPub federation payloads unchanged.
  - `drive/files/update` and `DriveService.updateFile()` restrict `mediaEffect`
    changes to the local file owner (`file.userId === me.id`,
    `file.userHost == null`, `me.host == null`) and `image/*` / `video/*` MIME
    types, rejecting moderator overrides, remote files, and other MIME types.
- Effect engine and two-tier playback:
  - Provides 15 presets across 5 categories (`light`: `sparkle`, `magic-aura`,
    `hologram`; `celebration`: `fireworks`, `confetti`, `heart-shower`;
    `nature`: `sakura-storm`, `crystal-snow`, `rain-ripples`, `ember-flame`,
    `shooting-stars`; `comic`: `speed-lines`, `cyber-neon`, `lightning`;
    `neko`: `neko-blue`) with 3 intensities (`subtle`, `normal`, `vivid`).
  - Dual-layer Canvas 2D rendering (pigmented strokes/shadows plus additive
    highlights) keeps effects visible on both dark and pure-white backgrounds.
  - The renderer chunk (`media-effect-renderer.ts`) is dynamically imported
    only when an effect-bearing media item renders, shares a single
    `requestAnimationFrame` ticker, throttles timeline overlays to 30 fps with
    `IntersectionObserver` viewport culling, and pauses in background tabs.
  - Playback follows the existing `prefer.s.disableShowingAnimatedImages`
    setting (no extra user preference). Hidden sensitive/data-saver media never
    plays effects until revealed.
  - In `MkLightbox`, effects render at 60 fps with an opening burst, respect
    per-effect scope (`frame` fitted to the rendered media box vs. `fullscreen`
    behind controls), fade out and pause while zooming, provide a header `✨`
    manual play/pause toggle, and pause/fade out the fullscreen seasonal screen
    effect (`seasonal-effect-controller.ts`) while the Lightbox is open.
  - Thumbnail grids (`MkDriveFileThumbnail`) show only a compact `✨` indicator
    badge with tooltip instead of running canvases.
- Authoring UI and user-facing preview page:
  - `MkMediaEffectEditWindow` provides live preview, category tabs, intensity
    selection, and bulk apply (`allowApplyAll`) for multi-file attachments,
    accessible from pending uploads (`use-uploader.ts`), attached composer
    files (`MkPostFormAttaches`), Drive context menus (`get-drive-file-menu.ts`),
    and Drive file details (`drive.file.info.vue`).
  - `/media-effects-preview` (`loginRequired: false`) is linked from the
    Instance Menu (`Tools`) and the edit modal, letting users test all 15
    effects across 3 intensities, dark/white comparison, 4-image grid, video,
    sensitive reveal, local drag-and-drop preview (browser-only, no upload),
    and real `MkLightbox` playback.

Validation: PASS on the VPS (`2026.11.1-neko.blue`, Node.js 26.13.1, pnpm
12.20.0) for the deployed feature patch (initial VPS patch SHA-256
`1ab93bb04da0fbfeea6fa97e4cd6cfe7b8d980ba342ae8015e43bc2d9ae11d88` followed by a
single-line `@stylistic/brace-style` `eslint --fix` in
`media-effect-renderer.ts`; regenerated clean patch SHA-256
`bce0ef85111c450152ff09257fa9e258b7aaf9de1fda4c1c143005a30b081ca7`):
`sha256sum -c`, `git apply --check`, `pnpm --filter i18n verify`,
`pnpm --filter i18n build`, `pnpm --filter misskey-js build`,
`pnpm --filter backend typecheck`, `pnpm --filter frontend typecheck`
(`vue-tsc --noEmit`), changed-file ESLint (6 backend files and 23 frontend
files, 0 errors), frontend Vitest suite (27 files / 288 tests passed,
including `media-effect.test.ts` 5/5), backend `DriveFileMediaEffect.ts`
(6/6 passed), full production `pnpm build`, `misskey.service` restart
(master/worker active), and `/api/meta` (`2026.11.1-neko.blue`). Local
`git diff --check`, `scripts/check-spdx.mjs` (2,537 files), clean `HEAD`
forward/reverse `git apply --check`, TypeScript/Vue static checks, and
135-combination mock Canvas 2D lifecycle assertions also pass.

- Additional media effect presets, flash text options, and update-notice link (`2026.11.1-neko.blue.7`):
  - Files: `package.json`, `locales/ja-JP.yml`,
    `packages/backend/src/misc/media-effect.ts`,
    `packages/backend/src/models/json-schema/drive-file.ts`,
    `packages/backend/src/server/api/endpoints/drive/files/update.ts`,
    `packages/backend/test/unit/core/DriveFileMediaEffect.ts`,
    `packages/frontend/src/components/MkMediaEffectEditWindow.vue`,
    `packages/frontend/src/components/MkUpdated.vue`,
    `packages/frontend/src/pages/media-effects-preview.vue`,
    `packages/frontend/src/utility/media-effect-renderer.ts`,
    `packages/frontend/src/utility/media-effect.ts`,
    `packages/frontend/test/unit/media-effect.test.ts`,
    `packages/i18n/src/autogen/locale.ts`,
    `packages/misskey-js/src/autogen/types.ts`.
  - Expands the media effect catalog from 15 to 18 presets by adding
    `pink-spotlight` (`light`, `fullscreen` stage beams + moving spotlight pools
    + dust motes), `white-splash` (`comic`, `frame` seamless organic white ink
    splashes with subtle translucency and gentle downward slide), and
    `flash-text` (`comic`, `frame` customizable random flash words).
  - Extends `DriveFile.properties.mediaEffect` (`jsonb`, no migration) and
    `drive/files/update` with optional `flash-text` parameters: `text` (up to
    32 chars, split into up to 5 words), `textStyle` (`pop` / `comic` / `neon` /
    `horror`), `textSpeed` (`slow` / `normal` / `fast`), and `textSize`
    (`small` / `normal` / `large`), exposed in both `MkMediaEffectEditWindow`
    and `/media-effects-preview`.
  - Updates root `package.json` version to `2026.11.1-neko.blue.7` and points
    the `MkUpdated.vue` "What's new" button to
    `https://bluecatillust.github.io/misskey-neko-blue/#${version}`.
  - Validation (`2026.11.1-neko.blue.7` patch SHA-256
    `51b78450042df8d7d14446b2af4a2f5484b988fc9c1c95b0e930c020975431e9`): PASS on
    the VPS (`Node.js 26.13.1`, `pnpm 12.20.0`) for `sha256sum -c`,
    `git apply --check`, `i18n verify/build`, `misskey-js build`,
    `backend/frontend typecheck`, changed-file ESLint (0 errors), backend
    `DriveFileMediaEffect.ts` (6/6), frontend Vitest (27 files / 288 tests),
    full `pnpm build`, `built/meta.json` (`2026.11.1-neko.blue.7`),
    `misskey.service` restart, and `/api/meta` (`2026.11.1-neko.blue.7`).

- Dedicated media-effect viewer `/fx/:noteId` and ActivityPub federation link (`2026.11.1-neko.blue.8`):
  - Files: `package.json`, `locales/ja-JP.yml`,
    `packages/backend/src/misc/media-effect.ts`,
    `packages/backend/src/core/activitypub/ApRendererService.ts`,
    `packages/backend/src/server/web/ClientServerService.ts`,
    `packages/backend/src/server/web/views/media-effect-note.tsx`,
    `packages/backend/test/unit/core/DriveFileMediaEffect.ts`,
    `packages/frontend/src/pages/media-effect-note.vue`,
    `packages/frontend/src/router.definition.ts`,
    `packages/frontend/src/utility/media-effect.ts`,
    `packages/frontend/test/unit/media-effect.test.ts`,
    `packages/i18n/src/autogen/locale.ts`.
  - Adds a non-ActivityPub HTML route `/fx/:note` returning HTTP 200 HTML with
    `X-Robots-Tag: noindex, nofollow` (plus `noai, noimageai` when the author's
    `preventAiLearning` is enabled), no `og:image` / `twitter:card`, no
    `<link rel="alternate" type="application/activity+json">`, and no HTTP
    redirect to `/notes/:note`, ensuring remote Fediverse servers and clients
    open `neko.blue` externally instead of intercepting it as a remote Note.
  - Appends a one-line federation link (`✨ エフェクト付きで見る: https://neko.blue/fx/<noteId>`)
    exclusively inside `ApRendererService.renderNote()` (never mutating local
    note DB rows or local timelines) when `visibility` is `public` or `home`,
    `!localOnly`, `meta.ugcVisibilityForVisitor !== 'none'`, the author does
    not require sign-in or time-hide the note, and at least one attached image
    or video has a valid `mediaEffect` and `isSensitive === false`. Uses MFM
    silent link syntax `?[url](url)` in `_misskey_content` / `source.content`
    to suppress duplicate URL preview cards on remote Misskey servers and
    `<a href="url">url</a>` in `content` HTML for Mastodon and other servers.
  - Adds the `/fx/:noteId` frontend theater viewer (`media-effect-note.vue`):
    dark/light switchable stage with 60fps `lightbox`-mode effect rendering
    (fullscreen-scoped effects span the stage; frame-scoped effects hug media
    bounds; global seasonal effects auto-pause while playing), carousel
    controls and thumbnails for multi-media posts, author/body/timestamp card
    with an "open original note" button, automatic redirect to `/notes/:noteId`
    when a public note has no effected media, CW folding by default, and full
    enforcement of `sensitive-file.ts` (never loading sensitive media sources
    or playing effects for logged-out guests; prompting sign-in on tap).
  - Validation (synced final patch SHA-256
    `3f50a7ce8654948c7bfd63839b7b909abc73739eb3ed1ec8f5601cd34267f3ad`, synced
    for TypeORM 1.x object `select` and typed `router.replace`): PASS on the
    VPS (`Node.js 26.13.1`, `pnpm 12.20.0`) for `i18n verify/build`,
    `backend/frontend typecheck` (0 errors), changed/new file ESLint (5 backend
    and 4 frontend files, 0 errors), backend `DriveFileMediaEffect.ts` (12/12),
    frontend Vitest (27 files / 290 tests), full `pnpm build`, `built/meta.json`
    (`2026.11.1-neko.blue.8`), `misskey.service` restart, `/api/meta`
    (`2026.11.1-neko.blue.8`), and live `GET /fx/test` with
    `Accept: application/activity+json` (HTTP 200 `text/html`,
    `X-Robots-Tag: noindex, nofollow`, no `og:image`, no `activity+json`).

- Allow guest click-to-reveal of sensitive media on `/fx/:noteId` and include sensitive effected posts in federation links (`2026.11.1-neko.blue.8.1`, app version remains `2026.11.1-neko.blue.8`):
  - Files: `locales/ja-JP.yml`,
    `packages/backend/src/core/activitypub/ApRendererService.ts`,
    `packages/backend/src/misc/media-effect.ts`,
    `packages/backend/test/unit/core/DriveFileMediaEffect.ts`,
    `packages/frontend/src/pages/media-effect-note.vue`,
    `packages/i18n/src/autogen/locale.ts`.
  - Extends `ApRendererService.renderNote()` via `hasMediaEffectFile()` so
    public/home notes with sensitive effected media also receive the unified
    federation link (`✨ エフェクト付きで見る: https://neko.blue/fx/<noteId>`),
    while continuing to exclude private/local-only/signin-required/time-hidden
    and non-effected notes.
  - Updates `/fx/:noteId` (`media-effect-note.vue`) so logged-out visitors still
    see sensitive attachments behind the initial cover with no media source
    loaded and effects paused, and can reveal attachments in effected notes with
    a single click without signing in. Signed-in users continue to follow
    `canRevealFile()` preferences, non-effected notes still redirect to
    `/notes/:noteId`, and normal timelines / `/notes/:noteId` retain the
    existing `sensitive-file.ts` login-required restriction unchanged.
  - Validation (`2026.11.1-neko.blue.8.1` patch SHA-256
    `558cccf7b37fd13e2735b19579850beff77f30097a3fa759f5bb322cdee4136b`): PASS on
    the VPS (`Node.js 26.13.1`, `pnpm 12.20.0`) for `sha256sum -c`,
    `git apply --check`, `i18n verify/build`, `backend/frontend typecheck`
    (0 errors), changed-file ESLint (0 errors), backend
    `DriveFileMediaEffect.ts` (12/12), frontend Vitest (27 files / 290 tests),
    full `pnpm build`, `built/meta.json` (`2026.11.1-neko.blue.8`), and
    `misskey.service` restart.

- Mobile horizontal touch-swipe navigation on `/fx/:noteId` (`2026.11.1-neko.blue.8.2`, app version remains `2026.11.1-neko.blue.8`):
  - Files: `packages/frontend/src/pages/media-effect-note.vue`,
    `packages/frontend/src/utility/media-effect.ts`,
    `packages/frontend/test/unit/media-effect.test.ts`.
  - Adds horizontal touch-swipe slide switching on `/fx/:noteId` for multi-media
    posts (`touch-action: pan-y` on the theater stage, finger-following damped
    drag offset on visible media and CW/sensitive covers, axis locking so
    vertical page scrolling is preserved, multi-touch pinch-zoom cancellation,
    video bottom-56px controls exclusion, and 320ms post-swipe tap suppression
    to prevent accidental sensitive reveal or burst clicks).
  - Adds pure swipe helpers (`resolveMediaEffectSwipeAxis`,
    `resolveMediaEffectSwipeDelta`, `clampMediaEffectSwipeOffset`) and unit
    tests in `media-effect.test.ts`.
  - Validation (`2026.11.1-neko.blue.8.2` patch SHA-256
    `8d0e5df57caf8f66caf95c52d3693cfd8b2e28dca11c1e7a5b29d09dd5431dac`): PASS on
    the VPS (`Node.js 26.13.1`, `pnpm 12.20.0`) for `sha256sum -c`,
    `git apply --check`, `frontend typecheck` (0 errors), changed-file ESLint
    (0 errors), frontend Vitest (27 files / 291 tests, including
    `media-effect.test.ts` 7/7), full `pnpm build`, `built/meta.json`
    (`2026.11.1-neko.blue.8`), and `misskey.service` restart.

- Fix blurry frame-scoped effects (such as flash-text) in desktop lightbox and move Drive effect badge to top-right (`2026.11.1-neko.blue.8.3`, app version remains `2026.11.1-neko.blue.8`):
  - Files: `packages/frontend/src/utility/media-effect-renderer.ts`,
    `packages/frontend/src/components/MkLightbox.item.vue`,
    `packages/frontend/src/components/MkDriveFileThumbnail.vue`,
    `packages/frontend/test/unit/media-effect.test.ts`.
  - Updates `MediaEffectCanvasRenderer.resize()` to prefer un-transformed CSS
    layout dimensions (`canvas.clientWidth` / `canvas.clientHeight`, falling
    back to `getBoundingClientRect()` only when `0`) so `MkLightbox`'s opening
    `transform: scale(< 1)` transition does not lock frame-scoped canvases to a
    shrunken blurry backing store on desktop browsers, and re-syncs
    `updateFrameOverlayRect()` on transformer `transitionend` /
    `transitioncancel`.
  - Moves `MkDriveFileThumbnail`'s `.effectBadge` from top-left (`left: 4px`)
    to top-right (`right: 4px`) so it no longer collides with Drive's top-left
    sensitive / avatar / banner ribbons or the bottom-right video icon.
  - Adds a regression test in `media-effect.test.ts` covering transformed
    bounding rect vs `clientWidth` / `clientHeight` sizing and `0`-size
    fallback.
  - Validation (`2026.11.1-neko.blue.8.3` patch SHA-256
    `3976ed520cd0f56faa055d3a1af8ca7f0f40efb9e51eaac28c130f6cd50fa40e`): PASS on
    the VPS (`Node.js 26.13.1`, `pnpm 12.20.0`) for `sha256sum -c`,
    `git apply --check`, `frontend typecheck` (0 errors), changed-file ESLint
    (0 errors), frontend Vitest (27 files / 292 tests, including
    `media-effect.test.ts` 8/8 and `lightbox.test.ts` 27/27), full
    `pnpm build`, `built/meta.json` (`2026.11.1-neko.blue.8`), and
    `misskey.service` restart.

- Add spotlight color presets + live/random dynamic modes and disambiguate anime effect vs image effect menu labels (`2026.11.1-neko.blue.9`):
  - Files: `package.json`, `locales/ja-JP.yml`,
    `packages/i18n/src/autogen/locale.ts`,
    `packages/backend/src/misc/media-effect.ts`,
    `packages/backend/src/models/json-schema/drive-file.ts`,
    `packages/backend/src/server/api/endpoints/drive/files/update.ts`,
    `packages/backend/test/unit/core/DriveFileMediaEffect.ts`,
    `packages/misskey-js/src/autogen/types.ts`,
    `packages/frontend/src/utility/media-effect.ts`,
    `packages/frontend/src/utility/media-effect-renderer.ts`,
    `packages/frontend/src/components/MkMediaEffectEditWindow.vue`,
    `packages/frontend/src/pages/media-effects-preview.vue`,
    `packages/frontend/src/composables/use-uploader.ts`,
    `packages/frontend/test/unit/media-effect.test.ts`.
  - Extends `pink-spotlight` (displayed as `🔦 スポットライト`, keeping the
    internal kind ID for full backward compatibility and zero DB migrations)
    with optional `spotlightColor` in `DriveFile.properties.mediaEffect`: 10
    hand-tuned single-color stage palettes (`pink`, `red`, `orange`, `yellow`,
    `lime`, `green`, `cyan`, `blue`, `purple`, `white`) plus 2 dynamic modes
    (`live` multi-color phase-shifted smooth cycling, and `random` synchronized
    2.2s step switching across the 9 chromatic stage colors with a 0.28s
    ease-out crossfade and no consecutive repeats). Existing posts without
    `spotlightColor` automatically fall back to `pink`.
  - Adds a compact 1-tap swatch picker (5×2 single colors + 2-column dynamic
    modes) in both `MkMediaEffectEditWindow.vue` and
    `/media-effects-preview`, updates summary/tooltip strings, and updates
    `drive/files/update` + `DriveFile` JSON schema + `misskey-js` types.
  - Disambiguates animated media effects from Misskey's built-in static image
    editor effects in Japanese UI labels: `エフェクトを設定` →
    `アニメエフェクトを設定`, `メディアエフェクトを設定` →
    `アニメエフェクトを設定`, Drive detail / preview title `エフェクト` →
    `アニメエフェクト`, and `_imageEffector.title` `エフェクト` →
    `エフェクト加工`.
  - Bumps root `package.json` version to `2026.11.1-neko.blue.9`.
  - Validation (`2026.11.1-neko.blue.9` patch SHA-256
    `c3934fbeaf4bb40dc04a2f4a5da91300a927ae75ef929e3fb3582f04ec98752c`): PASS on
    the VPS (`Node.js 26.13.1`, `pnpm 12.20.0`) for `sha256sum -c`,
    `git apply --check`, `i18n verify/build`, `misskey-js build`,
    `backend/frontend typecheck` (0 errors), changed-file ESLint (0 errors),
    backend `DriveFileMediaEffect.ts` (12/12), frontend Vitest (27 files / 292
    tests, including `media-effect.test.ts` 8/8), full `pnpm build`,
    `built/meta.json` (`2026.11.1-neko.blue.9`), `misskey.service` restart, and
    live `/api/meta` returning `2026.11.1-neko.blue.9`.

- Fix timeline media effects stalling after `<KeepAlive>` page switches (such as returning from `/fx/:noteId`) and unify remaining `"アニメエフェクト"` page titles (`2026.11.1-neko.blue.9.1`, app version remains `2026.11.1-neko.blue.9`):
  - Files: `locales/ja-JP.yml`, `packages/i18n/src/autogen/locale.ts`,
    `packages/backend/src/server/web/views/media-effect-note.tsx`,
    `packages/backend/test/unit/core/DriveFileMediaEffect.ts`,
    `packages/frontend/src/components/MkMediaEffectOverlay.vue`,
    `packages/frontend/src/pages/media-effect-note.vue`,
    `packages/frontend/src/utility/media-effect-renderer.ts`,
    `packages/frontend/test/unit/media-effect.test.ts`.
  - Adds `onDeactivated` / `onActivated` lifecycle handling to
    `MkMediaEffectOverlay.vue` and `media-effect-note.vue` so overlays kept
    alive inside `RouterView`'s `<KeepAlive>` pause immediately when leaving a
    page (preventing cached `/fx/:noteId` `lightbox` overlays from permanently
    holding `hasForeground = true` and stalling all timeline effects, and
    releasing seasonal-effect pause locks and keyboard listeners cleanly), and
    resync observers/dimensions on reactivation.
  - Guards `MediaEffectCanvasRenderer.isRunning()` with
    `this.canvas.isConnected !== false`, lowers timeline
    `IntersectionObserver` threshold from `0.05` to `0` with resize-on-entry
    and `resync()`, and auto-recovers in `updateAndDraw()` when a canvas
    mounts at `0×0` (clamped `1×1`) under `content-visibility: auto`.
  - Unifies remaining Japanese page titles from `メディアエフェクト` to
    `アニメエフェクト` (`previewPageTitle`, `viewerPageTitle`, and SSR
    `/fx/:note` `<title>`) while keeping `/media-effects-preview` and `/fx/...`
    URLs unchanged.
  - Validation (`2026.11.1-neko.blue.9.1` patch SHA-256
    `39fc0bc24813e4dc987b1536c4aa6eee07894cbbb32c820e9b0e6c0d442c057d`): PASS on
    the VPS (`pnpm 12.20.0`, `Node.js v26.15.0` at runtime) for `i18n
    verify/build`, `backend/frontend typecheck` (0 errors), changed-file ESLint
    (0 errors), backend `DriveFileMediaEffect.ts` (12/12), frontend Vitest (27
    files / 294 tests, including `media-effect.test.ts` 10/10), full
    `pnpm build`, `built/meta.json` (`2026.11.1-neko.blue.9`),
    `misskey.service` restart, and live `GET /fx/test` returning
    `<title>アニメエフェクト | neko.blue</title>`.

- Add 19th limited-time seasonal media effect (`seasonal-limited`) with JST schedule guard (`2026.12.0-neko.blue.1`):
  - Files: `package.json`, `locales/ja-JP.yml`,
    `packages/i18n/src/autogen/locale.ts`,
    `packages/misskey-js/src/autogen/types.ts`,
    `packages/backend/src/core/DriveService.ts`,
    `packages/backend/src/misc/media-effect.ts`,
    `packages/backend/src/models/json-schema/drive-file.ts`,
    `packages/backend/src/server/api/endpoints/drive/files/update.ts`,
    `packages/backend/test/unit/core/DriveFileMediaEffect.ts`,
    `packages/frontend/src/components/MkMediaEffectEditWindow.vue`,
    `packages/frontend/src/pages/media-effects-preview.vue`,
    `packages/frontend/src/utility/media-effect-renderer.ts`,
    `packages/frontend/src/utility/media-effect.ts`,
    `packages/frontend/test/unit/media-effect.test.ts`.
  - Adds `'seasonal-limited'` as the 19th media effect kind backed by 15
    JST-scheduled annual events (`new-year`, `setsubun`, `valentine`, `cat-day`,
    `hinamatsuri`, `kodomo-no-hi`, `fresh-green`, `rainy-season`, `tanabata`,
    `summer-beach`, `summer-festival`, `tsukimi`, `halloween`, `autumn-leaves`,
    `christmas`) stored in `DriveFile.properties.mediaEffect` as
    `{ kind: 'seasonal-limited', seasonalId, intensity }` with no DB migration.
  - Enforces JST availability windows server-side in `DriveService.updateFile` /
    `drive/files/update` (`SEASONAL_MEDIA_EFFECT_UNAVAILABLE`): new assignment
    and switching to another `seasonalId` are allowed only during the event's
    active JST dates, while intensity-only edits on files that already carry the
    same `seasonalId` and removal/switching away remain allowed off-season.
    Assigned files continue rendering their seasonal effect permanently unless
    removed.
  - Lazy-loads existing quarterly seasonal vector presets via
    `loadSeasonalEffectPreset(seasonalId)` (omitting `raindrop` in
    `rainy-season` and mini-fireworks in `summer-festival`) and renders
    fullscreen 3-layer depth motifs sized to match the permanent 18 media
    effects alongside dual radial ambient glow, twinkling 4-point sparkles /
    bokeh orbs, and a festive opening burst.
  - Updates `MkMediaEffectEditWindow.vue` to surface a highlighted active
    limited-time chip with date range during event windows, a disabled upcoming
    teaser off-season, a dedicated chip for files already carrying an expired
    seasonal effect (disabling `添付すべてに一括適用` for expired seasonal
    effects and warning before saving a change away), and updates
    `/media-effects-preview` strictly to active-period-only preview.
  - Bumps root `package.json` version to `2026.12.0-neko.blue.1`.
  - Validation (`2026.12.0-neko.blue.1` patch SHA-256
    `161be5e49e3ae6cd35342776d2b6e9ab0ee94f0ca3dc5dc6cfb14172bf55e39d`): PASS on
    the VPS for `i18n verify/build`, `misskey-js build`, `backend/frontend
    typecheck` (0 errors), changed-file ESLint (0 errors), backend
    `DriveFileMediaEffect.ts` (14/14), frontend Vitest (30 files / 315 tests,
    including `media-effect.test.ts` 11/11), full `pnpm build`, `built/meta.json`
    (`2026.12.0-neko.blue.1`), `misskey.service` restart, and live `/api/meta`
    returning `2026.12.0-neko.blue.1`. Local `node scripts/check-spdx.mjs`
    (2,578 files) passed.

### Add login-only text Emoji Maker with Animated WebP, APNG, and GIF export (`2026.11.1-neko.blue.10`)

Files:

- `package.json`
- `locales/ja-JP.yml`
- `packages/i18n/src/autogen/locale.ts`
- `packages/frontend/src/router.definition.ts`
- `packages/frontend/src/ui/_common_/common.ts`
- `packages/frontend/src/components/MkUpdated.vue`
- `packages/frontend/src/components/MkToast.vue`
- `packages/frontend/src/pages/emoji-maker.vue`
- `packages/frontend/src/utility/emoji-maker/` (`types.ts`, `constants.ts`,
  `color.ts`, `matrix.ts`, `canvas.ts`, `text-image.ts`, `easings.ts`,
  `animations.ts`, `effects.ts`, `webgl.ts`, `webgl-shaders.ts`,
  `webgl-effects.ts`, `apng.ts`, `webp.ts`, `gif.ts`, `renderer.ts`)
- `packages/frontend/assets/emoji-maker/fonts/` (14 redistributable `.woff`
  fonts; `TamanegiKaishoGeki` is intentionally excluded per its license)
- `packages/frontend/assets/emoji-maker/licenses/` (`MEGAMOJI-MIT.txt`,
  `ofl1-1-no-rfn.txt`, `mplus.txt`, `chikarayowaku.txt`)
- `packages/frontend/test/unit/emoji-maker.test.ts`

Signed-in `neko.blue` users can create custom text emojis in the browser via
`More -> Tools -> 絵文字メーカー` (`/emoji-maker`):

- Access control and zero-dependency client architecture:
  - `/emoji-maker` sets `loginRequired: true` in `router.definition.ts` and the
    Tools menu entry is gated by `if ($i)`, so logged-out guests do not see the
    menu entry and cannot load the tool page.
  - Requires no backend API changes, no database migration, and no new npm
    dependencies (`pnpm-lock.yaml` unchanged): color conversion, high-quality
    downscaling, APNG muxing, Animated WebP muxing, and GIF89a encoding
    (Floyd-Steinberg alpha dithering, median-cut 256-color quantization, and LZW
    compression) are implemented in pure TypeScript.
- Text authoring, animations, and WebGL effects (derived from MEGAMOJI,
  `Copyright (c) zk-phi`, MIT License):
  - Includes 14 bundled fonts loaded on demand via `FontFace` only when
    selected, alignment/color/gradient/outline/3D/padding/line-spacing controls,
    10 animations (with reverse playback), 12 WebGL fragment-shader effects, 23
    Canvas 2D deformation/shadow/background/flip effects, 4 easings, and expert
    mode controls for single-tile custom emojis.
  - Defaults animated output to transparent Animated WebP with APNG and GIF
    options, automatically falling back to APNG with a notice on browsers that
    do not support `canvas.toBlob('image/webp')`; static emojis export as
    transparent PNG.
- Misskey integration and credits:
  - Provides wide-emoji aspect presets (`1:1`, `2:1`, `3:1`) tuned for
    `neko.blue`'s wide picker and reaction width settings, plus simultaneous
    light/dark Misskey note-body and reaction-pill previews.
  - Supports direct browser download, saving to Drive (`uploadFile` into the
    user's default upload folder `prefer.s.uploadFolder`), and saving to Drive
    followed by opening the post composer (`os.post({ initialFiles })`) with an
    empty body ready for user input.
  - Displays MEGAMOJI attribution and individual copyright/license notices for
    all 14 bundled fonts on the page.
- UI fixes included in `2026.11.1-neko.blue.10`:
  - `MkUpdated.vue`: Points the "What's new" link to the fixed URL
    `https://bluecatillust.github.io/misskey-neko-blue/` instead of appending
    `#${version}`.
  - `MkToast.vue`: Moves toast notifications (such as "Copied to clipboard")
    from top-center to bottom-center using
    `bottom: calc(var(--MI-minBottomSpacing, 0px) + 16px)` with a bottom
    slide-in/out transition so they do not overlap the timeline header or note
    composer dialog while avoiding the mobile footer bar.
- Bumps root `package.json` version to `2026.11.1-neko.blue.10`.

Validation (`2026.11.1-neko.blue.10` patch SHA-256
`ebe7c90beb6a40f1fe385cae1fea8f62b433ba6ecca53e1b9a8dedc17a258949`): PASS on the
VPS (`Node.js v26.15.0` at runtime) for `sha256sum -c`,
`git apply --exclude=LOCAL_CHANGES.md --check` / `git apply`,
`pnpm --filter i18n verify`, `pnpm --filter i18n build`,
`pnpm --filter frontend typecheck` (`vue-tsc --noEmit`, 0 errors), changed/new
file ESLint (`MkUpdated.vue`, `MkToast.vue`, `emoji-maker.vue`,
`router.definition.ts`, `common.ts`, `utility/emoji-maker/*.ts`,
`emoji-maker.test.ts`, 0 errors), frontend Vitest (28 files / 300 tests,
including `emoji-maker.test.ts` 6/6), full production `pnpm build`,
`built/meta.json` (`2026.11.1-neko.blue.10`), `misskey.service` restart
(master/worker active), and live `/api/meta` returning
`2026.11.1-neko.blue.10`. Local `node scripts/check-spdx.mjs` (2,556 files),
`git diff --check`, clean `HEAD` forward/reverse `git apply --check`, and
native Node.js v26.13.1 runtime/syntax checks also pass.

### Add file-based automatic portfolio (`2026.12.1-neko.blue.1`)

Files:

- `package.json`
- `locales/ja-JP.yml`
- `packages/i18n/src/autogen/locale.ts`
- `packages/misskey-js/src/autogen/apiClientJSDoc.ts`
- `packages/misskey-js/src/autogen/endpoint.ts`
- `packages/misskey-js/src/autogen/entities.ts`
- `packages/misskey-js/src/autogen/types.ts`
- `packages/backend/migration/1798500000000-AddPortfolio.js`
- `packages/backend/src/models/PortfolioItem.ts`
- `packages/backend/src/models/UserProfile.ts`
- `packages/backend/src/models/_.ts`
- `packages/backend/src/models/RepositoryModule.ts`
- `packages/backend/src/models/json-schema/user.ts`
- `packages/backend/src/postgres.ts`
- `packages/backend/src/di-symbols.ts`
- `packages/backend/src/misc/portfolio.ts`
- `packages/backend/src/misc/portfolio-schema.ts`
- `packages/backend/src/core/CoreModule.ts`
- `packages/backend/src/core/PortfolioService.ts`
- `packages/backend/src/core/NoteCreateService.ts`
- `packages/backend/src/core/WebhookTestService.ts`
- `packages/backend/src/core/entities/UserEntityService.ts`
- `packages/backend/src/server/api/endpoint-list.ts`
- `packages/backend/src/server/api/endpoints/i/update.ts`
- `packages/backend/src/server/api/endpoints/notes/create.ts`
- `packages/backend/src/server/api/endpoints/i/portfolio/add-files.ts`
- `packages/backend/src/server/api/endpoints/i/portfolio/import.ts`
- `packages/backend/src/server/api/endpoints/i/portfolio/recent-tags.ts`
- `packages/backend/src/server/api/endpoints/i/portfolio/update-items.ts`
- `packages/backend/src/server/api/endpoints/users/portfolio/items.ts`
- `packages/backend/src/server/api/endpoints/users/portfolio/tags.ts`
- `packages/backend/src/server/web/ClientServerService.ts`
- `packages/backend/src/server/web/views/user.tsx`
- `packages/backend/test/unit/misc/portfolio.ts`
- `packages/frontend/.storybook/fakes.ts`
- `packages/frontend/src/utility/portfolio.ts`
- `packages/frontend/src/utility/get-drive-file-menu.ts`
- `packages/frontend/src/components/MkPortfolioTagInput.vue`
- `packages/frontend/src/components/MkPortfolioTagDialog.vue`
- `packages/frontend/src/components/MkPortfolioDetailModal.vue`
- `packages/frontend/src/components/MkPostForm.vue`
- `packages/frontend/src/components/MkPostFormAttaches.vue`
- `packages/frontend/src/pages/settings/profile.vue`
- `packages/frontend/src/pages/user/index.vue`
- `packages/frontend/src/pages/user/portfolio.vue`
- `packages/frontend/test/unit/portfolio.test.ts`

Adds an opt-in, Drive-file-based automatic portfolio (`/@:acct/portfolio`) for
local users alongside the existing `files` and `gallery` tabs.

- Data model and lifecycle: `portfolio_item` stores one deduplicated row per
  `(userId, fileId)` (`ON DELETE CASCADE` on `user` and `drive_file`,
  `ON DELETE SET NULL` on `note`) with tags (`varchar(64)[]` + GIN index),
  `isHidden`, `isPinned` (max 8), `pinnedAt`, `sortDate`, and `updatedAt`.
  `user_profile` adds `portfolioEnabled` (default `false`),
  `portfolioIncludeHome` (default `false`), and `portfolioAutoHashtag` (default
  `true`). Deleting a linked note keeps the portfolio item and tags with
  `noteId = null`; deleting the Drive file removes the item. Re-posting the same
  Drive file respects existing visibility/pinning/tags, attaches the new `noteId`
  only if currently unlinked, and merges any tags explicitly specified in the
  post form.
- Automatic and manual registration: eligible local notes (`public`, or also
  `home` when `portfolioIncludeHome` is enabled; excluding `localOnly`, replies,
  channel posts, `followers`, `specified`, and pure renotes; CW notes included
  and masked in the grid) automatically register attached `image/*` and
  `video/*` files via `NoteCreateService` -> `PortfolioService`. The post form
  adds a hybrid workflow for enabled users: an inline "Add to portfolio" bar
  (default ON) with tag input and up to 5 deduplicated recent tag suggestions,
  plus per-attachment menu actions in `MkPostFormAttaches` to exclude specific
  files or attach per-file tags. Owners can also add Drive files directly from
  the portfolio page or Drive file menu (automatically linking an eligible
  public/home note if one exists, otherwise storing `noteId = null`) and import
  eligible past notes on demand without reviving hidden items.
- Viewing, management, sensitive/CW handling, and OGP: supports Masonry and
  square grid modes, sorting (`newest`, `oldest` by representative note date or
  file upload date, and `reactions`), multi-tag AND filtering with shareable
  `?tag=...` URLs, featured pinning, an owner management mode for bulk
  tag/pin/visibility edits, and a 2-pane detail modal with direct reactions,
  sibling note cuts, inline owner tag editing, and keyboard/swipe navigation.
  Sensitive and CW items are masked by default; on the portfolio page only,
  signed-out visitors can also reveal individual items or use the one-click
  sensitive/CW unmask toggle while keeping normal timeline guest restrictions
  intact. `ClientServerService` and `UserPage` serve dedicated OGP tags for
  `/@:user/portfolio` (with tag suffix and the pinned or newest non-sensitive,
  non-CW artwork thumbnail, falling back to the user avatar).

#### Portfolio follow-up: post-form TDZ fix, per-uploader controls, delete action, and gallery redesign (`2026.12.1-neko.blue.1.1`)

Files:

- `locales/ja-JP.yml`
- `packages/i18n/src/autogen/locale.ts`
- `packages/misskey-js/src/autogen/apiClientJSDoc.ts`
- `packages/misskey-js/src/autogen/endpoint.ts`
- `packages/misskey-js/src/autogen/entities.ts`
- `packages/misskey-js/src/autogen/types.ts`
- `packages/backend/src/core/PortfolioService.ts`
- `packages/backend/src/server/api/endpoint-list.ts`
- `packages/backend/src/server/api/endpoints/i/portfolio/delete-items.ts`
- `packages/frontend/src/components/MkPostForm.vue`
- `packages/frontend/src/components/MkUploaderItems.vue`
- `packages/frontend/src/components/MkPortfolioDetailModal.vue`
- `packages/frontend/src/pages/user/portfolio.vue`

Addresses post-release UX and stability feedback while keeping root
`package.json` version at `2026.12.1-neko.blue.1` and requiring no new database
migration:

- Fixed a temporal dead zone (TDZ) `ReferenceError` in `MkPostForm.vue` where
  `watch(portfolioAvailable, ...)` evaluated `postAccount` / `uploader` before
  initialization and prevented the post composer modal body from rendering.
- Added per-attachment portfolio controls (inline `[Portfolio]` toggle,
  per-file tag dialog button, tag chips, and context menu actions) directly to
  `MkUploaderItems.vue` / `MkPostForm.vue` for newly uploaded PC files, carrying
  per-item overrides over to `portfolioFileOverrides` when each upload
  completes.
- Replaced the portfolio management "hide / show hidden" workflow with explicit
  removal from the portfolio via `i/portfolio/delete-items` (with confirmation
  dialogs stating that Drive files and original notes are not deleted), and
  removed the "show hidden" toggle from the portfolio UI.
- Redesigned `pages/user/portfolio.vue` and `MkPortfolioDetailModal.vue` with a
  banner-backed hero header, pill-segmented sort/layout controls, a one-click
  sensitive/CW unmask pill, `FEATURED` / `WORKS` showcase headings, frosted
  badges and hover overlays, a dark-framed detail stage, and a floating glass
  management dock.

Validation (`2026.12.1-neko.blue.1.1`; VPS-applied patches
`802fc419a2abc5b523204c34f8f91774d33400a610096d9468a83b95d0e0ac9a`,
`4cea7e61bd3b7a83b885cd5fa3f650c875e5bdd865c1bcdf5ae01c16e9cfbb1b`, and
`fe6d0ebe103cf35c40cd3b540ba3a1f03219f1d5c3544d571c93949dd395bbdf`): PASS on the
VPS (`Node.js v26.15.1`, `pnpm 12.30.0`, `/home/misskey/misskey-release-2026.12.1`)
for `sha256sum -c`, clean `git apply`, `pnpm --filter i18n build`,
`pnpm --filter misskey-js build`, `pnpm --filter backend exec tsc --noEmit` (0
errors), `NODE_OPTIONS="--max-old-space-size=4096" pnpm --filter frontend exec vue-tsc --noEmit`
(0 errors), `pnpm --filter backend build`, `pnpm --filter frontend build`,
`systemctl restart misskey`, and live browser verification. Local
`scripts/check-spdx.mjs` (2,617 files), `git diff --check`, and Node.js v26.15.1
syntax/locale verification also pass.

#### Portfolio follow-up: designer layouts, shareable URL state, sensitive icon, centered modal, and More menu entry (`2026.12.1-neko.blue.1.3`)

Files:

- `locales/ja-JP.yml`
- `packages/i18n/src/autogen/locale.ts`
- `packages/frontend/src/navbar.ts`
- `packages/frontend/src/utility/portfolio.ts`
- `packages/frontend/src/components/MkPortfolioDetailModal.vue`
- `packages/frontend/src/pages/user/portfolio.vue`
- `packages/frontend/test/unit/portfolio.test.ts`

Frontend-only UX polish while keeping root `package.json` version at
`2026.12.1-neko.blue.1` and requiring no backend or database migration changes:

- Replaced the text `NSFW` badge on revealed sensitive portfolio cards with the
  same warning eye-exclamation icon (`ti-eye-exclamation`) used on regular
  media posts (`MkMediaImage`).
- Extended portfolio URL state sync and share links (`/@user/portfolio`) to
  include `sort` and `layout` parameters alongside `tag`, restoring all three
  automatically on page load and including them when copying the share URL.
- Added three designer-oriented display layouts alongside Masonry and square
  grid: **Magazine** (editorial bento grid with 2x2 hero, 2x1 wide, and 1x2
  tall rhythm), **Museum** (uncropped matted frame cards with gallery plate
  captions and numbering), and **Justified** (aspect-ratio-preserving
  row-aligned layout).
- Fixed desktop left-alignment of `MkPortfolioDetailModal` inside `MkModal`'s
  flex dialog container by adding `margin: auto` to `.dialog`.
- Added a `portfolio` shortcut right after `gallery` in `navbar.ts` so signed-in
  users see the Portfolio icon immediately after Gallery in the "More" launchpad
  menu (and can also pin it to the navbar).

Validation (`2026.12.1-neko.blue.1.3`; VPS patch SHA-256
`262c74d0e426437c72627a694b196673fe73e6077c9949738f9d28816d31a003`): PASS locally
for `scripts/check-spdx.mjs` (2,620 files), `git diff --check`, clean `HEAD`
`git apply --check`, `ja-JP.yml` / `locale.ts` consistency (89 keys),
TypeScript / Vue `<script setup>` parsing, and Node.js v26.15.1 runtime
assertions for URL state parsing/building, magazine tile variants, and justified
layout styles. VPS `i18n` / `frontend` build, `vue-tsc`, and live browser
verification are performed when applying the patch on the VPS.

#### Portfolio follow-up: fix CSS module unwinding in portfolio page (`2026.12.1-neko.blue.1.4`)

File:

- `packages/frontend/src/pages/user/portfolio.vue`

Frontend-only bugfix while keeping root `package.json` version at
`2026.12.1-neko.blue.1` and requiring no backend or database migration changes:

- Removed `const $style = useCssModule()` from `<script setup>` in
  `portfolio.vue` and moved the dynamic layout-container and card `:class`
  bindings directly into `<template>` using `$style.<className>` object syntax.
  In Misskey's production frontend build,
  `packages/frontend/lib/rollup-plugin-unwind-css-module-class-name.ts` inlines
  `_ctx.$style.*` references in compiled render functions and strips
  `__cssModules` from `_export_sfc`; shadowing `$style` via `useCssModule()`
  caused all CSS module class lookups in `portfolio.vue` to resolve to
  `undefined` in production builds.

Validation (`2026.12.1-neko.blue.1.4`; VPS patch SHA-256
`a97bc7cd226e3d27852871a5547370a9b7b5574bf8107cbc7c3ab2a28fe2deb4`): PASS locally
for `scripts/check-spdx.mjs`, `git diff --check`, reverse `git apply --check`,
`<template>` `$style.*` coverage against `<style lang="scss" module>` (all 95
referenced classes defined, zero `useCssModule()` / `$style` references in
`<script setup>`), and TypeScript / Vue `<script setup>` verification. VPS
`vue-tsc` and `frontend build` verification and live browser rendering were
verified on the VPS.

#### Portfolio follow-up: desktop tag wrapping, single-select default with multi-select toggle, and mobile detail modal sizing (`2026.12.1-neko.blue.1.5`)

Files:

- `locales/ja-JP.yml`
- `packages/i18n/src/autogen/locale.ts`
- `packages/frontend/src/utility/portfolio.ts`
- `packages/frontend/src/pages/user/portfolio.vue`
- `packages/frontend/src/components/MkPortfolioDetailModal.vue`
- `packages/frontend/test/unit/portfolio.test.ts`

Frontend-only UX improvements while keeping root `package.json` version at
`2026.12.1-neko.blue.1` and requiring no backend or database migration changes:

- Desktop tag filter bar (`>= 641px`) now wraps across rows instead of clipping
  overflowing tags off the right edge, clamping to two rows by default with a
  "Show more / Collapse" toggle when tags exceed two rows (auto-expanding when
  an active tag is below the fold), while keeping mobile (`<= 640px`) on
  single-row horizontal swipe.
- Switched tag filtering to single-select by default (`togglePortfolioFilterTag`:
  clicking another tag switches to it, clicking the active tag clears the
  filter) and added a compact "Multi-select" toggle pill (`default: OFF`) for
  multi-tag AND filtering. Opening a shared URL with multiple tags
  (`?tag=A&tag=B`) enables multi-select automatically; turning it off keeps the
  first active tag.
- Fixed mobile artwork clipping in `MkPortfolioDetailModal.vue` by fitting the
  dialog strictly inside `MkModal`'s viewport padding (`dvh` with `vh`
  fallback), reserving a definite stage height on `<= 820px` so the sidebar
  cannot squash it, and sizing media inside a `container-type: size` stage
  viewport (`100cqw / 100cqh` with `object-fit: contain`) while keeping the
  effect overlay aligned to the media bounds.

Validation (`2026.12.1-neko.blue.1.5`; VPS patch SHA-256
`1b07f1fd3eec3ac5489e3714cadfcdb6abc7be18f47c3f66bb1054343bdbc66a`): PASS locally
for `scripts/check-spdx.mjs` (2,620 files), `git diff --check`, forward and
reverse `git apply --check`, `$style.*` coverage in `portfolio.vue` (101
classes) and `MkPortfolioDetailModal.vue` (39 classes, zero `useCssModule()`),
`ja-JP.yml` / `locale.ts` consistency (92 keys), and Node.js v26.15.1 runtime
assertions for `togglePortfolioFilterTag`. VPS `i18n` / `frontend` build,
`vue-tsc`, frontend `portfolio.test.ts`, and live PC/mobile browser checks
passed on the VPS.

#### Portfolio follow-up: instant modal state reflection and full-history deduplicated recent tags (`2026.12.1-neko.blue.1.6`)

Files:

- `packages/backend/src/core/PortfolioService.ts`
- `packages/frontend/src/components/MkPortfolioDetailModal.vue`
- `packages/frontend/src/components/MkPortfolioTagInput.vue`

UX and query improvements while keeping root `package.json` version at
`2026.12.1-neko.blue.1` and requiring no database migrations or translation
changes:

- `MkPortfolioDetailModal.vue` now maintains reactive local copies
  (`localItems` and `localRecentTags`) instead of relying solely on snapshot
  props passed via `os.popupAsyncWithDialog()`, so adding/removing tags,
  toggling pins, and adding/removing reactions update immediately inside the
  open modal without closing and reopening it.
- `MkPortfolioTagInput.vue` exposes `flushTags()` and `hasDraft` so typing a
  tag and directly clicking/tapping "Add" (without pressing Enter first)
  commits and saves it immediately, and deduplicates/caps recent tag candidates
  to 5 on the client as well.
- `PortfolioService.getRecentTags()` now uses PostgreSQL
  `DISTINCT ON (lower(t.tag))` with
  `CROSS JOIN LATERAL unnest(item."tags") WITH ORDINALITY` ordered by
  `updatedAt DESC, id DESC, ord DESC`, guaranteeing up to 5 case-insensitively
  deduplicated recent tags across all portfolio items (instead of only scanning
  the latest 50 rows) and prioritizing newly appended tags first.

Validation (`2026.12.1-neko.blue.1.6`; VPS patch SHA-256
`f2f552f397fa58a311b4910fa1cf2cdec8e0997346a2cd112d1c8341d867c655`): PASS locally
for `scripts/check-spdx.mjs` (2,620 files), `git diff --check`, forward and
reverse `git apply --check`, `$style.*` coverage in
`MkPortfolioDetailModal.vue` (39 classes) and `MkPortfolioTagInput.vue` (10
classes, zero `useCssModule()`), and TypeScript / Vue `<script setup>` syntax
checks. VPS backend `tsc`, frontend `vue-tsc`, backend/frontend builds, and
live browser verification passed on the VPS.

#### Portfolio follow-up: unregistered-only Drive picker and untagged artwork filter (`2026.12.1-neko.blue.1.7`)

Files:

- `locales/ja-JP.yml`
- `packages/i18n/src/autogen/locale.ts`
- `packages/misskey-js/src/autogen/types.ts`
- `packages/backend/src/core/PortfolioService.ts`
- `packages/backend/src/server/api/endpoints/drive/files.ts`
- `packages/backend/src/server/api/endpoints/users/portfolio/items.ts`
- `packages/frontend/src/utility/drive.ts`
- `packages/frontend/src/utility/portfolio.ts`
- `packages/frontend/src/components/MkDrive.vue`
- `packages/frontend/src/components/MkDriveFileSelectDialog.vue`
- `packages/frontend/src/pages/user/portfolio.vue`
- `packages/frontend/test/unit/portfolio.test.ts`

Feature enhancements while keeping root `package.json` version at
`2026.12.1-neko.blue.1` and requiring no database migrations:

- Added optional `excludePortfolio` and `mediaOnly` parameters to `drive/files`
  (`NOT EXISTS` against the existing `(userId, fileId)` unique index on
  `portfolio_item`, plus `image/%` or `video/%` filtering) and wired them
  through `chooseDriveFile` / `MkDriveFileSelectDialog` / `MkDrive` when opened
  from the portfolio "Add from Drive" action, leaving normal Drive browsing and
  post-form file picking unchanged.
- Added `untaggedOnly` filtering and `untaggedCount` to
  `users/portfolio/items` and `PortfolioService.getItems()`, and displayed an
  "Untagged" filter pill (`?untagged=1` share URL support) next to "All" in the
  portfolio tag bar only when `untaggedCount > 0` (automatically hidden when 0,
  and automatically returning to "All" once the last untagged item is tagged).

Validation (`2026.12.1-neko.blue.1.7`; VPS patch SHA-256
`d4c35de53522adbfdd8f5ff1467bd54554aa3dc5bc780ced47ba912768a16132`): PASS locally
for `scripts/check-spdx.mjs` (2,620 files), `git diff --check`, forward and
reverse `git apply --check`, `$style.*` coverage in `portfolio.vue` (101
classes, zero `useCssModule()`), `ja-JP.yml` / `locale.ts` consistency (94
keys), and Node.js v26.15.1 runtime assertions for `?untagged=1` URL parsing
and sharing. VPS `i18n` / `misskey-js` / `backend` / `frontend` builds, `tsc`,
`vue-tsc`, frontend `portfolio.test.ts`, and live browser checks passed on the
VPS.

### Add annual New Year first-visit greeting modal with festive effect (`2026.12.1-neko.blue.1.2`)

Files:

- `locales/ja-JP.yml`
- `packages/i18n/src/autogen/locale.ts`
- `packages/frontend/src/local-storage.ts`
- `packages/frontend/src/boot/main-boot.ts`
- `packages/frontend/src/utility/new-year-greeting.ts`
- `packages/frontend/src/components/MkNewYearGreeting.vue`
- `packages/frontend/test/unit/new-year-greeting.test.ts`

Adds an annual New Year first-visit greeting dialog for signed-in users while
keeping root `package.json` version at `2026.12.1-neko.blue.1` and requiring no
backend changes or database migrations:

- JST schedule and once-per-year browser tracking (`new-year-greeting.ts`,
  `local-storage.ts`, `main-boot.ts`):
  - Displays on page load during **Jan 1 00:00 through Jan 8 23:59 JST**
    (matching the `new-year` limited-time seasonal media effect schedule),
    excluding `/miauth` paths.
  - Persists the shown year in `localStorage` (`newYearGreetingSeenYear`) so
    each browser displays the greeting once per year and resets automatically the
    next year.
  - Supports `?newYearGreeting=1` (`true`/`yes`) as a preview query parameter
    that displays the greeting outside the active window or when already seen
    without overwriting `localStorage` (previewing in December displays the
    upcoming year).
  - Sequences startup dialogs so that when both the New Year greeting and
    `MkUpdated` (client update dialog) qualify on the same visit, the New Year
    greeting appears first and `MkUpdated` opens immediately after it closes.
- Festive dialog and fullscreen effect reuse (`MkNewYearGreeting.vue`):
  - Displays the sparkled title (`あけましておめでとうございます！`), dynamic year
    heading (`🎍 {year} 🎍`), instance-aware subtitle (e.g.
    `今年も {instance} をよろしくお願いします！` with a generic fallback), and
    the `わかった` close button (`i18n.ts.gotIt`). Closes on the button, backdrop
    click, or `Esc` key.
  - Reuses `MkMediaEffectOverlay` in a top-most `pointer-events: none`
    fullscreen layer (`mode="lightbox"`, `{ kind: 'seasonal-limited',
    seasonalId: 'new-year', intensity: 'vivid' }`) with an opening burst, pauses
    any active background seasonal screen effect via
    `acquireSeasonalEffectPause()` while open, fades out cleanly on close, and
    suppresses effect playback when `prefer.s.animation` is disabled or
    `prefers-reduced-motion: reduce` is active.

Validation (`2026.12.1-neko.blue.1.2`): Local `scripts/check-spdx.mjs` (2,620
files), `git diff --check`, Node.js v26.15.1 direct assertions covering all
`new-year-greeting.ts` cases, TypeScript/Vue `<script setup>` syntax checks, and
`ja-JP.yml` / `locale.ts` consistency checks pass. VPS build, full `i18n` /
`frontend` typecheck, Vitest (`new-year-greeting.test.ts`), and live browser
verification are performed when deploying to the VPS.

### Upgrade celebration confetti to a multi-wave fullscreen Canvas effect (`2026.12.1-neko.blue.1.8`)

Files:

- `packages/frontend/src/utility/confetti-core.ts`
- `packages/frontend/src/utility/confetti.ts`
- `packages/frontend/src/boot/main-boot.ts`
- `packages/frontend/src/components/MkUpdated.vue`
- `packages/frontend/src/pages/user/home.vue`
- `packages/frontend/src/pages/reversi/game.board.vue`
- `packages/frontend/src/pages/settings/2fa.qrdialog.vue`
- `packages/frontend/test/unit/confetti.test.ts`

Replaces the `canvas-confetti` celebration burst with a custom fullscreen 2D
Canvas confetti engine inspired by neko.blue's cracker-confetti media effect
and multi-emitter staggered bursts while keeping root `package.json` version at
`2026.12.1-neko.blue.1` and requiring no dependency changes, backend changes,
or database migrations:

- Hybrid 9-second multi-wave celebration (`confetti-core.ts`, `confetti.ts`):
  - Opens with dual-side cracker volleys (bottom and mid sides), followed by
    12 staggered radial explosion points across two waves, mid-show and finale
    cracker volleys, and a continuous top-down confetti shower during the
    9-second emission window (followed by a natural fall-out/fade-out tail
    before auto-disposing the overlay canvas).
  - Renders 3D-flipping outlined rectangular confetti pieces alongside curled
    ribbon strips and glint-highlighted gold/silver metallic accents.
  - Uses a single top-most `pointer-events: none` fixed Canvas that does not
    block user interaction, continues cleanly across route transitions or
    dialog dismissal, clamps frame delta on background-tab resume, respects
    `prefer.s.animation`, and scales particle density/caps and DPR by viewport
    size (desktop / tablet / mobile).
- Unified across all four celebration triggers (`MkUpdated.vue`, `home.vue`,
  `game.board.vue`, `2fa.qrdialog.vue`):
  - Updated client-update dialog, birthday profile visit, Reversi victory, and
    2FA setup completion to use the default 9-second celebration schedule.
- Preview query parameters (`main-boot.ts`, `confetti-core.ts`):
  - `?confetti=1` (`true`/`yes`) triggers the celebration confetti immediately
    on boot (available signed in or signed out).
  - `?confetti=updated` previews `MkUpdated.vue` with the celebration confetti
    without duplicating the dialog when `isClientUpdated` is also true.

Validation (`2026.12.1-neko.blue.1.8`; VPS patch SHA-256
`095cb1780fb76dd91ce2535f1f36f453d606fe662cef8af51c39e37016b99368`): PASS locally
for `scripts/check-spdx.mjs` (2,622 files), `git diff --check`, clean forward
and reverse `git apply --check`, Node.js v26.15.1 TypeScript syntax checks, and
full desktop/mobile particle-lifecycle simulations. VPS Vitest
(`confetti.test.ts`, 5/5 tests), ESLint across all 7 modified/added source
files (0 errors), `vue-tsc --noEmit` (0 errors), `pnpm --filter frontend build`,
`misskey` service restart, and live browser verification (`?confetti=1` and
`?confetti=updated`) passed on the VPS.

## Build and configuration

Follow the upstream installation and build instructions for Misskey 2026.12.1.
The repository selects Node.js 26.15.1 and pnpm 12.30.0. Its supported Node.js
release lines are 24 (24.24.0 or newer) and 26 (26.15.1 or newer).
Misskey 2026.12.0+ uses `ioredis` v6 while keeping RESP2 (`protocol: 2`)
as the default unless `protocol: 3` is configured explicitly.
Review upstream's Sentry configuration changes if that integration is enabled.
Install dependencies from the lockfile before building this video-enabled source.
The official `scripts/start.mjs` entry point supports direct startup with
`NODE_ENV=production node ./scripts/start.mjs`, avoiding the package-manager
wrapper. This publication includes that upstream script, not the VPS-specific
systemd drop-in, Node.js installer or runtime paths. The VPS now runs Node.js
26.15.1, pnpm 12.30.0 and this direct startup method.
Runtime configuration and secrets are deliberately not included in this
repository. In particular, `.config/default.yml`, environment files,
credentials, uploaded files, and database contents must remain private.

The complete local code changes can be reviewed by comparing this source tree
with the upstream commit shown above.

### Validation of the 2026.12.1-neko.blue.1 publication

- PASS: consolidated patch SHA-256
  `d751349d4b5dc39c5f5fe0e1b3950634507b77e8aa1ce2b0e73b9005d42285ec` (equivalent
  to the VPS-applied initial patch
  `1d7e0c9e7313f29aa74818ee210d4249c5feca2fcfa1e2eb0e5b05e32cf08f20` plus
  follow-ups `31a4df4b5b8b3548098c43ac2234554130f2e0a18f43c64340b5bb08ad0486e9`
  and `5f88f667897edfd8ebbfd12ffe8966bca8d4605999aed1733862736b510c917a`).
  Local `scripts/check-spdx.mjs` (2,616 files), `git diff --check`, clean
  `HEAD` `git apply --check`, Node.js v26.15.1 runtime/syntax checks, and
  locale/i18n consistency checks pass.
- PASS on the VPS (`Node.js v26.15.1`, `pnpm 12.30.0`,
  `/home/misskey/misskey-release-2026.12.1`): `sha256sum -c`, `git apply`,
  `pnpm --filter i18n build`, `pnpm --filter misskey-js build`,
  `pnpm --filter backend exec tsc --noEmit` (0 errors),
  `NODE_OPTIONS="--max-old-space-size=4096" pnpm --filter frontend exec vue-tsc --noEmit`
  (0 errors), `pnpm --filter backend exec vitest run --config vitest.config.unit.ts test/unit/misc/portfolio.ts`
  (6/6 passed), `pnpm --filter frontend exec vitest run test/unit/portfolio.test.ts`
  (4/4 passed), full `pnpm build`, `pnpm migrate` (`AddPortfolio1798500000000`
  committed), short restart (`misskey.service` master/worker active on port
  3000), `/api/meta` returning `2026.12.1-neko.blue.1`, and operator live
  verification.
- SKIPPED locally: local `pnpm install`, e2e/federation tests, and
  migration-schema checks (no local `pnpm` or test PostgreSQL/Redis services
  are available in the local publication environment).

### Validation of the 2026.12.1 publication

- PASS: the imported source matches the VPS-applied update patch
  (`a4790c92326f47d3454627bb414c42d1c2756273e7259ef3a5cb0c77415368fc`).
  `scripts/check-spdx.mjs` (2,598 files) and clean `git apply --check` on
  `HEAD` (`e67bb86`) pass.
- PASS: the two new migrations
  (`1797747921883-NormalizeChannelColor.js` and
  `1798002906405-ClearUsedTwoFactorTempSecret.js`), `CHANGELOG.md`, and all
  updated non-Japanese locale files are verbatim upstream 2026.12.1. No
  non-Japanese translations were edited manually, and the existing custom
  migration (`1790352000000-MultipleNoteReactions.js`) is untouched.
- PASS on the VPS with Node.js 26.15.1 and pnpm 12.30.0 (staged in
  `/home/misskey/misskey-release-2026.12.1` and switched via symlink):
  `sha256sum -c`, patch application (with `packages/misskey-js/etc/misskey-js.api.md`
  adjusted equivalently on the VPS due to a 1-line pre-existing report
  difference), `pnpm install --frozen-lockfile`, `pnpm build`,
  `package.json` and `built/meta.json` reporting `2026.12.1-neko.blue`,
  `pnpm --filter backend typecheck` (`src`, `test`, `test-federation`, 0 errors),
  `pnpm --filter frontend typecheck` (`vue-tsc --noEmit`, 0 errors),
  `pnpm --filter frontend test` (31 files / 320 tests passing, including
  upstream's updated `lightbox.test.ts` and `url-preview.test.ts` plus all
  custom unit tests), DB-free backend Vitest suites (`AuthenticateService.ts`
  5/5, `SigninApiService.ts` 4/4, `SigninApiService.inactive.ts` 5/5,
  `ApiServerService.ts` 12/12, `InactiveLoginProtectionService.ts` 11/11,
  `DriveFileMediaEffect.ts` 14/14, `S3Service.ts` 8/8), `pnpm migrate`
  (`NormalizeChannelColor1797747921883` and
  `ClearUsedTwoFactorTempSecret1798002906405` committed), direct startup via
  `scripts/start.mjs` (master/worker active, remote federation and Drive file
  registration verified in `journalctl`), and both local and public
  `https://neko.blue/api/meta` returning `2026.12.1-neko.blue`.
- KNOWN TEST NOTE on the VPS: in the unchanged existing custom suite
  `packages/backend/test/unit/core/DriveService.ts`, 9/10 cases passed and 1
  case (`checks drive capacity against compressed size and falls back to
  original on conversion error`, line 479) failed due to pre-existing mock
  state bleed; production forced-compression logic was untouched by 2026.12.1.
- SKIPPED locally: local `pnpm install`, e2e/federation tests, and
  migration-schema checks (no local `pnpm` or test PostgreSQL/Redis services
  were available in the local publication environment).

### Historical validation of the 2026.12.0 publication

- PASS: the imported source matches the VPS-applied update patch
  (`b6ecd28b77f385cc64b625c5679f5d367b62c4cf72968772924ab5ac8c0a0e3d`).
  `scripts/check-spdx.mjs` (2,578 files) and clean forward/reverse
  `git apply --check` pass.
- PASS: the new migration (`1796020350111-TruncateUserEmojis.js`),
  `CHANGELOG.md` and all updated non-Japanese locale files are verbatim
  upstream 2026.12.0 (146 non-overlapping files byte-identical to upstream).
  No non-Japanese translations were edited manually, and the existing custom
  migration (`1790352000000-MultipleNoteReactions.js`) is untouched.
- PASS on the VPS with Node.js 26.15.0 and pnpm 12.24.0: `sha256sum -c`,
  patch application, `pnpm install --frozen-lockfile`, `pnpm build`,
  `package.json` and `built/meta.json` reporting `2026.12.0-neko.blue`,
  `pnpm migrate` (`TruncateUserEmojis1796020350111` committed), direct startup
  via `scripts/start.mjs` (master/worker active), public
  `https://neko.blue/api/meta` returning `2026.12.0-neko.blue`,
  `pnpm --filter i18n verify`, `pnpm --filter frontend typecheck`
  (`vue-tsc --noEmit`, 0 errors), merged-source ESLint across all 11 frontend
  and 5 backend overlapping source files (0 errors; pre-existing blank-line
  style notices remain in `use-uploader-image.test.ts` and
  `use-uploader-video.test.ts`), and `pnpm --filter frontend test`
  (30 files / 314 tests passing, including upstream's `drive.test.ts`,
  `lightbox.test.ts`, `paginator.test.ts` and all custom unit tests).
- SKIPPED locally: local `pnpm install`, e2e/federation tests and
  migration-schema checks (no local `pnpm` or test PostgreSQL/Redis services
  were available in the local publication environment).

### Historical validation of the 2026.11.1 publication

- PASS: the imported source matches the VPS-applied update patch
  (`4d5cd67a912ab748642c8ac8f8a4542e16ee5f597144aad505746a90a797e24f`).
  `git diff --check` and `scripts/check-spdx.mjs` (2,506 files) pass.
- PASS: the new migration (`1794917481157-following-request-id.js`),
  `CHANGELOG.md` and all 11 updated non-Japanese locale files are verbatim
  upstream 2026.11.1. No non-Japanese translations were edited manually, and
  the existing custom migration (`1790352000000-MultipleNoteReactions.js`) is
  untouched.
- PASS on the VPS with Node.js 26.13.1 and pnpm 12.20.0: patch application,
  `pnpm install --frozen-lockfile`, `pnpm build`, `package.json` and
  `built/meta.json` reporting `2026.11.1-neko.blue`, `pnpm migrate`
  (`FollowingRequestId1794917481157` committed), direct startup via
  `scripts/start.mjs`, worker startup, federation/image registration and
  public `/api/meta` returning `2026.11.1-neko.blue`.
- SKIPPED locally: local `pnpm install`, lint, unit/e2e tests and
  migration-schema checks (no local `pnpm` or test PostgreSQL/Redis services
  were available in the publication environment). Production browser UI
  revalidation is performed separately by the operator.

### Historical validation of the 2026.11.0 publication

- PASS with Node.js 26.13.1 and pnpm 12.17.0: frozen-lockfile installation,
  complete build, API/client regeneration, backend/frontend/shared type checks,
  all 215 frontend tests and the 29 isolated image-classification checks.
- PASS: the merge regression check verifies upstream's recursive poll fix,
  preservation of the existing multiple-reaction helpers, nested payloads and
  reaction hints. Changed-file lint, SPDX and locale safety also pass.
- PASS: the imported source still matches the applied VPS update patch. The
  changed historical migration and the new migration/helper are verbatim
  upstream 2026.11.0, not locally rewritten migration history. No non-Japanese
  locale files were changed by this update.
- UNAVAILABLE/SKIPPED: the local migration-schema check could not connect to
  the test database at `127.0.0.1:54312`; it is not counted as passing. HTTP/DB
  e2e and production UI verification were not re-run here. The shared VPS
  update record reports committed migrations, successful startup and the
  expected version from the production API. This publication does not change
  the running server, its runtime installation or its systemd settings.

### Historical validation of the 2026.10.1 publication

- PASS: complete build, API/client regeneration, backend/frontend/shared type
  checks, 201 frontend tests, changed-file lint and SPDX checks.
- BASELINE: the locale-safety check flags 27 non-Japanese files imported from
  upstream; every one was verified identical to the official 2026.10.1 tag.
  No non-Japanese translations were edited manually.
- SKIPPED: local database migration/e2e validation; no local PostgreSQL/Redis
  test services are available. The ReactionService suite could not start for
  that reason (25 tests skipped), so it is not counted as passing. The shared
  server-upgrade record reports successful migrations and a clean schema for
  the imported source snapshot; this is not a new production-server test.
