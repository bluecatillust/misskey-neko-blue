<!--
SPDX-FileCopyrightText: syuilo and misskey-project
SPDX-License-Identifier: AGPL-3.0-only
-->

<template>
<PageWithHeader>
	<div class="_spacer" style="--MI_SPACER-w: 1120px;">
		<div class="_gaps_m">
			<MkInfo>
				<div>{{ i18n.ts._emojiMaker.description }}</div>
			</MkInfo>

			<MkInfo v-if="webpUnsupported" warn>
				{{ i18n.ts._emojiMaker.webpFallbackNotice }}
			</MkInfo>

			<MkInfo v-if="prefer.s.disableShowingAnimatedImages" warn>
				{{ i18n.ts._mediaEffect.animatedImagesDisabledNote }}
			</MkInfo>

			<div :class="$style.layout">
				<!-- Left: Editor Controls -->
				<div :class="$style.editorColumn">
					<div class="_panel" :class="$style.card">
						<div :class="$style.stepTabs">
							<button
								type="button"
								class="_button"
								:class="[$style.stepTab, { [$style.stepTabActive]: activeTab === 'text' }]"
								@click="activeTab = 'text'"
							>
								<i class="ti ti-typography"></i>
								<span>1. テキスト</span>
							</button>
							<button
								type="button"
								class="_button"
								:class="[$style.stepTab, { [$style.stepTabActive]: activeTab === 'effect' }]"
								@click="activeTab = 'effect'"
							>
								<i class="ti ti-sparkles"></i>
								<span>2. 効果・アニメ</span>
								<span v-if="activeEffectCount > 0" :class="$style.badge">{{ activeEffectCount }}</span>
							</button>
						</div>

						<!-- Step 1: Text Settings -->
						<div v-if="activeTab === 'text'" :class="$style.sectionBody">
							<div :class="$style.fieldGroup">
								<label :class="$style.fieldLabel">テキスト（改行可）</label>
								<textarea
									v-model="textConf.content"
									rows="3"
									placeholder="絵文字にしたい文字を入力"
									:class="$style.textarea"
								></textarea>
								<div :class="$style.inlineBar">
									<div :class="$style.segmentedSmall">
										<button
											v-for="item in ALIGN_OPTIONS"
											:key="item.value"
											type="button"
											class="_button"
											:class="[$style.segmentedBtn, { [$style.segmentedActive]: textConf.align === item.value }]"
											:title="item.label"
											@click="textConf.align = item.value"
										>
											<i class="ti" :class="item.icon"></i>
											<span>{{ item.label }}</span>
										</button>
									</div>
									<div :class="$style.sampleChips">
										<button
											v-for="sample in SAMPLE_TEXTS"
											:key="sample.label"
											type="button"
											class="_button"
											:class="$style.chipBtn"
											@click="textConf.content = sample.text"
										>
											{{ sample.label }}
										</button>
									</div>
								</div>
							</div>

							<div :class="$style.fieldGroup">
								<div :class="$style.fieldLabelRow">
									<label :class="$style.fieldLabel">フォント（選択時に自動読込）</label>
									<span v-if="loadingFontId != null" :class="$style.loadingHint">
										<i class="ti ti-loader-2"></i> 読込中…
									</span>
								</div>
								<div v-for="group in EMOJI_FONT_GROUPS" :key="group.label" :class="$style.fontGroup">
									<div :class="$style.subLabel">{{ group.label }}</div>
									<div :class="$style.fontGrid">
										<button
											v-for="font in group.fonts"
											:key="font.id"
											type="button"
											class="_button"
											:class="[$style.fontBtn, { [$style.fontBtnActive]: textConf.fontId === font.id }]"
											@click="selectFont(font)"
										>
											<span :style="loadedFontIds.has(font.id) ? { fontFamily: `'${font.family}', sans-serif` } : undefined">
												{{ font.label }}
											</span>
											<i v-if="loadingFontId === font.id" class="ti ti-loader-2"></i>
										</button>
									</div>
								</div>
							</div>

							<div :class="$style.fieldGroup">
								<label :class="$style.fieldLabel">文字色</label>
								<div v-if="!textExpertMode" :class="$style.paletteRows">
									<div v-for="(row, rowIdx) in FONT_COLOR_PALETTE" :key="rowIdx" :class="$style.paletteRow">
										<button
											v-for="clr in row"
											:key="clr"
											type="button"
											class="_button"
											:class="[$style.swatchBtn, { [$style.swatchActive]: textConf.color.toLowerCase() === clr.toLowerCase() }]"
											:title="clr"
											@click="textConf.color = clr"
										>
											<span :class="$style.swatchFill" :style="{ backgroundColor: clr }"></span>
										</button>
									</div>
								</div>
								<div v-else :class="$style.colorPickerRow">
									<input v-model="textConf.color" type="color" :class="$style.colorInput"/>
									<input v-model="textConf.color" type="text" maxlength="7" :class="$style.hexInput"/>
								</div>

								<div :class="$style.toggleLine">
									<label :class="$style.checkboxLabel">
										<input
											type="checkbox"
											:checked="textConf.gradient.length > 0"
											@change="toggleGradient"
										/>
										<span>グラデーション</span>
									</label>
								</div>

								<div v-if="textExpertMode && textConf.gradient.length > 0" :class="$style.subPanel">
									<div v-for="(stop, stopIdx) in textConf.gradient" :key="stopIdx" :class="$style.stopRow">
										<input
											type="color"
											:value="resolveRelativeColor(stop.color, textConf.color)"
											:class="$style.colorInputSmall"
											@input="onGradientColorInput(stopIdx, $event)"
										/>
										<input
											type="range"
											min="0"
											max="100"
											step="1"
											:value="stop.pos"
											:class="$style.rangeInput"
											@input="onGradientPosInput(stopIdx, $event)"
										/>
										<span :class="$style.rangeVal">{{ stop.pos }}%</span>
										<button
											type="button"
											class="_button"
											:class="$style.iconDangerBtn"
											title="削除"
											@click="removeGradientStop(stopIdx)"
										>
											<i class="ti ti-x"></i>
										</button>
									</div>
									<button type="button" class="_button" :class="$style.dashedBtn" @click="addGradientStop">
										+ グラデーション色を追加
									</button>
								</div>
							</div>

							<div :class="$style.fieldGroup">
								<label :class="$style.fieldLabel">アウトライン（縁取り）</label>
								<template v-if="!textExpertMode">
									<div :class="$style.outlineQuickRow">
										<button
											v-for="opt in outlineQuickOptions"
											:key="opt.value"
											type="button"
											class="_button"
											:class="[$style.outlineChip, { [$style.outlineChipActive]: textConf.outlines.includes(opt.value) }]"
											@click="toggleQuickOutline(opt.value)"
										>
											<span :class="$style.swatchDot" :style="{ backgroundColor: opt.absColor }"></span>
											<span>{{ opt.label }}</span>
										</button>
									</div>
									<label :class="$style.checkboxLabel">
										<input
											type="checkbox"
											:checked="textConf.outlineX !== 0 || textConf.outlineY !== 0"
											@change="toggle3DOutline"
										/>
										<span>立体感</span>
									</label>
								</template>
								<div v-else :class="$style.subPanel">
									<div v-for="(outlineClr, outlineIdx) in textConf.outlines" :key="outlineIdx" :class="$style.stopRow">
										<input
											type="color"
											:value="resolveRelativeColor(outlineClr, textConf.color)"
											:class="$style.colorInputSmall"
											@input="onOutlineColorInput(outlineIdx, $event)"
										/>
										<span :class="$style.outlineIdxLabel">縁取り #{{ outlineIdx + 1 }}</span>
										<button
											type="button"
											class="_button"
											:class="$style.iconDangerBtn"
											title="削除"
											@click="removeOutline(outlineIdx)"
										>
											<i class="ti ti-x"></i>
										</button>
									</div>
									<button type="button" class="_button" :class="$style.dashedBtn" @click="addOutline">
										+ アウトラインを追加
									</button>
									<div :class="$style.sliderGrid">
										<div :class="$style.sliderRow">
											<span>太さ</span>
											<input v-model.number="textConf.outlineThickness" type="range" min="0" max="2" step="0.1" :class="$style.rangeInput"/>
											<span :class="$style.rangeVal">{{ textConf.outlineThickness.toFixed(1) }}</span>
										</div>
										<div :class="$style.sliderRow">
											<span>位置(横)</span>
											<input v-model.number="textConf.outlineX" type="range" min="-1" max="1" step="0.1" :class="$style.rangeInput"/>
											<span :class="$style.rangeVal">{{ textConf.outlineX.toFixed(1) }}</span>
										</div>
										<div :class="$style.sliderRow">
											<span>位置(縦)</span>
											<input v-model.number="textConf.outlineY" type="range" min="-1" max="1" step="0.1" :class="$style.rangeInput"/>
											<span :class="$style.rangeVal">{{ textConf.outlineY.toFixed(1) }}</span>
										</div>
									</div>
								</div>
							</div>

							<div :class="$style.fieldGroup">
								<label :class="$style.fieldLabel">余白{{ textExpertMode ? '・行間' : '' }}</label>
								<div v-if="!textExpertMode" :class="$style.segmented">
									<button
										v-for="opt in PADDING_OPTIONS"
										:key="opt.id"
										type="button"
										class="_button"
										:class="[$style.segmentedBtn, { [$style.segmentedActive]: Math.abs(textConf.paddingValue - opt.value) < 0.001 }]"
										@click="textConf.paddingValue = opt.value"
									>
										{{ opt.label }}
									</button>
								</div>
								<div v-else :class="$style.sliderGrid">
									<div :class="$style.sliderRow">
										<span>行間</span>
										<input v-model.number="textConf.lineSpacing" type="range" min="0" max="1" step="0.01" :class="$style.rangeInput"/>
										<span :class="$style.rangeVal">{{ textConf.lineSpacing.toFixed(2) }}</span>
									</div>
									<div :class="$style.sliderRow">
										<span>余白</span>
										<input v-model.number="textConf.paddingValue" type="range" min="0" max="0.5" step="0.01" :class="$style.rangeInput"/>
										<span :class="$style.rangeVal">{{ textConf.paddingValue.toFixed(2) }}</span>
									</div>
								</div>
							</div>

							<div :class="$style.cardFooter">
								<label :class="$style.checkboxLabel">
									<input v-model="textExpertMode" type="checkbox"/>
									<span>職人モード（色・縁取り・行間を細かく調整）</span>
								</label>
								<MkButton small primary @click="activeTab = 'effect'">
									<i class="ti ti-sparkles"></i> 効果・アニメへ
								</MkButton>
							</div>
						</div>

						<!-- Step 2: Effect & Animation Settings -->
						<div v-else :class="$style.sectionBody">
							<div :class="$style.fieldGroup">
								<label :class="$style.fieldLabel">サイズ比率（幅広絵文字プリセット）</label>
								<div :class="$style.segmented">
									<button
										v-for="preset in ASPECT_PRESETS"
										:key="preset.id"
										type="button"
										class="_button"
										:class="[$style.segmentedBtn, { [$style.segmentedActive]: Math.abs(effectConf.targetAspect - preset.ratio) < 0.02 }]"
										:title="preset.description"
										@click="applyAspectPreset(preset.ratio)"
									>
										{{ preset.label }}
									</button>
								</div>
							</div>

							<div :class="$style.fieldGroup">
								<div :class="$style.fieldLabelRow">
									<label :class="$style.fieldLabel">アニメーション</label>
									<button
										v-if="activeEffectCount > 0"
										type="button"
										class="_button"
										:class="$style.resetBtn"
										@click="resetEffects"
									>
										<i class="ti ti-refresh"></i> 効果をすべてリセット
									</button>
								</div>
								<div :class="$style.selectRow">
									<select v-model="effectConf.animationId" :class="$style.selectInput">
										<option value="">なし</option>
										<option v-for="anim in ANIMATION_OPTIONS" :key="anim.id" :value="anim.id">
											{{ anim.label }}
										</option>
									</select>
									<label :class="$style.checkboxLabel">
										<input v-model="effectConf.animationInvert" type="checkbox"/>
										<span>逆再生</span>
									</label>
								</div>
							</div>

							<div v-for="group in WEBGL_EFFECT_GROUPS" :key="group.label" :class="$style.fieldGroup">
								<label :class="$style.fieldLabel">{{ group.label }}（複数選択可）</label>
								<div :class="$style.effectGrid">
									<button
										v-for="eff in group.effects"
										:key="eff.id"
										type="button"
										class="_button"
										:class="[$style.effectChip, { [$style.effectChipActive]: effectConf.webglEffectIds.includes(eff.id) }]"
										@click="toggleId(effectConf.webglEffectIds, eff.id)"
									>
										{{ eff.label }}
									</button>
								</div>
							</div>

							<div v-for="group in EFFECT_GROUPS" :key="group.label" :class="$style.fieldGroup">
								<label :class="$style.fieldLabel">{{ group.label }}（複数選択可）</label>
								<div :class="$style.effectGrid">
									<button
										v-for="eff in group.effects"
										:key="eff.id"
										type="button"
										class="_button"
										:class="[$style.effectChip, { [$style.effectChipActive]: effectConf.effectIds.includes(eff.id) }]"
										@click="toggleId(effectConf.effectIds, eff.id)"
									>
										{{ eff.label }}
									</button>
								</div>
							</div>

							<div v-for="group in STATIC_EFFECT_GROUPS" :key="group.label" :class="$style.fieldGroup">
								<label :class="$style.fieldLabel">{{ group.label }}</label>
								<div :class="$style.effectGrid">
									<button
										v-for="eff in group.effects"
										:key="eff.id"
										type="button"
										class="_button"
										:class="[$style.effectChip, { [$style.effectChipActive]: effectConf.staticEffectIds.includes(eff.id) }]"
										@click="toggleId(effectConf.staticEffectIds, eff.id)"
									>
										{{ eff.label }}
									</button>
								</div>
							</div>

							<template v-if="effectExpertMode">
								<div v-for="group in BG_EFFECT_GROUPS" :key="group.label" :class="$style.fieldGroup">
									<label :class="$style.fieldLabel">{{ group.label }}</label>
									<div :class="$style.effectGrid">
										<button
											v-for="eff in group.effects"
											:key="eff.id"
											type="button"
											class="_button"
											:class="[$style.effectChip, { [$style.effectChipActive]: effectConf.effectIds.includes(eff.id) }]"
											@click="toggleId(effectConf.effectIds, eff.id)"
										>
											{{ eff.label }}
										</button>
									</div>
								</div>
							</template>

							<div :class="$style.twoColGrid">
								<div :class="$style.fieldGroup">
									<label :class="$style.fieldLabel">切り抜き</label>
									<select v-model="effectConf.trimming" :class="$style.selectInput" @change="refreshDefaultTrimming">
										<option v-for="opt in TRIMMING_OPTIONS" :key="opt.id" :value="opt.value">
											{{ opt.label }}
										</option>
									</select>
								</div>

								<div :class="$style.fieldGroup">
									<label :class="$style.fieldLabel">速度（アニメ）</label>
									<select
										v-if="!effectExpertMode"
										v-model.number="effectConf.duration"
										:class="$style.selectInput"
									>
										<option v-for="spd in SPEED_OPTIONS" :key="spd.id" :value="spd.value">
											{{ spd.label }}
										</option>
									</select>
									<div v-else :class="$style.sliderRow">
										<input v-model.number="effectConf.duration" type="range" min="0.1" max="2.0" step="0.1" :class="$style.rangeInput"/>
										<span :class="$style.rangeVal">{{ effectConf.duration.toFixed(1) }}秒</span>
									</div>
								</div>

								<div :class="$style.fieldGroup">
									<label :class="$style.fieldLabel">イージング（アニメ）</label>
									<select v-model="effectConf.easingId" :class="$style.selectInput">
										<option v-for="ease in EASING_OPTIONS" :key="ease.id" :value="ease.id">
											{{ ease.label }}
										</option>
									</select>
								</div>

								<div :class="$style.fieldGroup">
									<label :class="$style.fieldLabel">出力形式（アニメ）</label>
									<select v-model="effectConf.format" :class="$style.selectInput">
										<option
											v-for="fmt in FORMAT_OPTIONS"
											:key="fmt.id"
											:value="fmt.id"
											:disabled="fmt.id === 'webp' && webpUnsupported"
										>
											{{ fmt.label }}{{ fmt.id === 'webp' && webpUnsupported ? ' (非対応)' : '' }}
										</option>
									</select>
								</div>
							</div>

							<div :class="$style.fieldGroup">
								<label :class="$style.fieldLabel">背景色</label>
								<div :class="$style.colorPickerRow">
									<input
										v-model="effectConf.backgroundColor"
										type="color"
										:class="$style.colorInput"
										@input="effectConf.transparent = false"
									/>
									<label :class="$style.checkboxLabel">
										<input v-model="effectConf.transparent" type="checkbox"/>
										<span>背景を透過する</span>
									</label>
								</div>
							</div>

							<div v-if="effectExpertMode" :class="$style.subPanel">
								<div :class="$style.sliderGrid">
									<div :class="$style.sliderRow">
										<span>アスペクト比</span>
										<input v-model.number="effectConf.targetAspect" type="range" min="0.25" max="4" step="0.05" :class="$style.rangeInput"/>
										<span :class="$style.rangeVal">{{ effectConf.targetAspect.toFixed(2) }}</span>
									</div>
									<div :class="$style.sliderRow">
										<span>横トリム左</span>
										<input
											v-model.number="effectConf.trimHStart"
											type="range"
											:min="baseImage ? -Math.floor(baseImage.width * 0.5) : -64"
											:max="baseImage ? Math.ceil(baseImage.width * 0.5) : 64"
											step="1"
											:class="$style.rangeInput"
										/>
										<span :class="$style.rangeVal">{{ effectConf.trimHStart }}</span>
									</div>
									<div :class="$style.sliderRow">
										<span>横トリム右</span>
										<input
											v-model.number="effectConf.trimHEnd"
											type="range"
											:min="baseImage ? Math.floor(baseImage.width * 0.5) : 64"
											:max="baseImage ? Math.ceil(baseImage.width * 1.5) : 256"
											step="1"
											:class="$style.rangeInput"
										/>
										<span :class="$style.rangeVal">{{ effectConf.trimHEnd }}</span>
									</div>
									<div :class="$style.sliderRow">
										<span>縦トリム上</span>
										<input
											v-model.number="effectConf.trimVStart"
											type="range"
											:min="baseImage ? -Math.floor(baseImage.height * 0.5) : -64"
											:max="baseImage ? Math.ceil(baseImage.height * 0.5) : 64"
											step="1"
											:class="$style.rangeInput"
										/>
										<span :class="$style.rangeVal">{{ effectConf.trimVStart }}</span>
									</div>
									<div :class="$style.sliderRow">
										<span>縦トリム下</span>
										<input
											v-model.number="effectConf.trimVEnd"
											type="range"
											:min="baseImage ? Math.floor(baseImage.height * 0.5) : 64"
											:max="baseImage ? Math.ceil(baseImage.height * 1.5) : 256"
											step="1"
											:class="$style.rangeInput"
										/>
										<span :class="$style.rangeVal">{{ effectConf.trimVEnd }}</span>
									</div>
									<div :class="$style.sliderRow">
										<span>基準高さ(px)</span>
										<label :class="$style.checkboxLabel">
											<input
												type="checkbox"
												:checked="customEmojiSize === null"
												@change="toggleAutoSize"
											/>
											<span>自動(128px)</span>
										</label>
										<input
											v-if="customEmojiSize !== null"
											v-model.number="customEmojiSize"
											type="number"
											min="32"
											max="512"
											step="16"
											:class="$style.numberInput"
										/>
									</div>
								</div>
							</div>

							<div :class="$style.cardFooter">
								<label :class="$style.checkboxLabel">
									<input v-model="effectExpertMode" type="checkbox"/>
									<span>職人モード（背景・トリミング・サイズ詳細）</span>
								</label>
								<MkButton small @click="activeTab = 'text'">
									<i class="ti ti-arrow-left"></i> テキストに戻る
								</MkButton>
							</div>
						</div>
					</div>
				</div>

				<!-- Right: Live Preview & Export -->
				<div :class="$style.previewColumn">
					<div class="_panel" :class="$style.card">
						<div :class="$style.previewHeader">
							<div :class="$style.cardTitle">プレビュー</div>
							<div v-if="renderMeta" :class="$style.metaTag">
								{{ renderMeta.width }}×{{ renderMeta.height }}px · {{ renderMeta.formatLabel }} · {{ renderMeta.sizeText }}
							</div>
						</div>

						<div :class="$style.checkerStage">
							<img
								v-if="resultUrl"
								:src="resultUrl"
								alt="プレビュー"
								:class="[$style.previewImg, { [$style.previewRounded]: previewRounded }]"
							/>
							<div v-else :class="$style.emptyPreview">
								テキストを入力するとここにプレビューが表示されます
							</div>
							<div v-if="isRendering" :class="$style.renderingBadge">
								<i class="ti ti-loader-2"></i> 生成中…
							</div>
						</div>

						<div v-if="renderError" :class="$style.errorText">
							{{ renderError }}
						</div>

						<div :class="$style.previewOptions">
							<label :class="$style.checkboxLabel">
								<input v-model="previewRounded" type="checkbox"/>
								<span>角丸プレビュー</span>
							</label>
						</div>

						<!-- Misskey Actual Size Preview (Light & Dark) -->
						<div v-if="resultUrl" :class="$style.misskeyPreviews">
							<div :class="$style.subLabel">Misskey実寸プレビュー（ノート本文・リアクション）</div>
							<div :class="$style.themePreviewGrid">
								<div :class="[$style.mockNote, $style.mockNoteLight]">
									<div :class="$style.mockHeader">
										<span :class="$style.mockAvatar"></span>
										<span :class="$style.mockName">ライト背景</span>
									</div>
									<div :class="$style.mockBody">
										<span>新着絵文字</span>
										<img :src="resultUrl" alt="" :class="$style.mockInlineEmoji"/>
										<span>できた！</span>
									</div>
									<div :class="$style.mockReactions">
										<span :class="[$style.mockReactionPill, $style.mockReactionLight]">
											<img :src="resultUrl" alt="" :class="$style.mockReactionEmoji"/>
											<span>3</span>
										</span>
									</div>
								</div>

								<div :class="[$style.mockNote, $style.mockNoteDark]">
									<div :class="$style.mockHeader">
										<span :class="$style.mockAvatar"></span>
										<span :class="$style.mockName">ダーク背景</span>
									</div>
									<div :class="$style.mockBody">
										<span>新着絵文字</span>
										<img :src="resultUrl" alt="" :class="$style.mockInlineEmoji"/>
										<span>できた！</span>
									</div>
									<div :class="$style.mockReactions">
										<span :class="[$style.mockReactionPill, $style.mockReactionDark]">
											<img :src="resultUrl" alt="" :class="$style.mockReactionEmoji"/>
											<span>3</span>
										</span>
									</div>
								</div>
							</div>
						</div>

						<div :class="$style.exportActions">
							<MkButton
								primary
								full
								rounded
								:disabled="resultBlob == null || isRendering || isUploading"
								@click="onDownload"
							>
								<i class="ti ti-download"></i> {{ i18n.ts._emojiMaker.downloadButton }}
							</MkButton>

							<MkButton
								full
								rounded
								:wait="uploadMode === 'drive'"
								:disabled="resultBlob == null || isRendering || isUploading"
								@click="onSaveToDrive(false)"
							>
								<i class="ti ti-cloud-upload"></i> {{ i18n.ts._emojiMaker.saveToDriveButton }}
							</MkButton>

							<MkButton
								full
								rounded
								:wait="uploadMode === 'post'"
								:disabled="resultBlob == null || isRendering || isUploading"
								@click="onSaveToDrive(true)"
							>
								<i class="ti ti-pencil-plus"></i> {{ i18n.ts._emojiMaker.saveAndPostButton }}
							</MkButton>
						</div>

						<div v-if="lastUploadedName" :class="$style.uploadSuccessHint">
							<i class="ti ti-check"></i> {{ i18n.ts._emojiMaker.savedToDrive }}（{{ lastUploadedName }}）
						</div>
					</div>
				</div>
			</div>

			<!-- Credit & Font Licenses -->
			<details class="_panel" :class="$style.creditPanel">
				<summary :class="$style.creditSummary">
					<i class="ti ti-license"></i> {{ i18n.ts._emojiMaker.creditSummary }}
				</summary>
				<div :class="$style.creditBody">
					<p>
						このツールは <a href="https://github.com/zk-phi/MEGAMOJI" target="_blank" rel="noopener noreferrer">MEGAMOJI</a>（Copyright (c) zk-phi / MIT License）をベースに neko.blue 向けに移植し、透過 Animated WebP・APNG 書き出しおよび Misskey 連携機能を追加したものです。
						一部の WebGL エフェクト実装は glfx.js（Copyright (c) Evan Wallace / MIT License）を参考にしています。
					</p>
					<p>
						作成した絵文字画像は各フォントのライセンスの範囲内でご自由に利用できます（選んだフォントが未対応の文字には OS 内蔵フォントが使用されます）。
					</p>
					<div :class="$style.licenseList">
						<div v-for="font in ALL_EMOJI_FONTS" :key="font.id" :class="$style.licenseRow">
							<strong>{{ font.label }}</strong>
							<span>(c) {{ font.copyright }} / {{ font.licenseName }}</span>
						</div>
					</div>
				</div>
			</details>
		</div>
	</div>
</PageWithHeader>
</template>

<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import MkButton from '@/components/MkButton.vue';
import MkInfo from '@/components/MkInfo.vue';
import * as os from '@/os.js';
import { $i } from '@/i.js';
import { i18n } from '@/i18n.js';
import { prefer } from '@/preferences.js';
import { definePage } from '@/page.js';
import { uploadFile } from '@/utility/drive.js';
import { ANIMATION_OPTIONS } from '@/utility/emoji-maker/animations.js';
import { resolveRelativeColor } from '@/utility/emoji-maker/color.js';
import {
	ALL_EMOJI_FONTS,
	ANIMATED_EMOJI_SIZE,
	ASPECT_PRESETS,
	BINARY_SIZE_LIMIT,
	EMOJI_FONT_GROUPS,
	EMOJI_SIZE,
	FONT_COLOR_PALETTE,
	FORMAT_OPTIONS,
	FRAMECOUNT_MAX,
	FRAMERATE_MAX,
	PADDING_OPTIONS,
	SPEED_OPTIONS,
	TRIMMING_OPTIONS,
	loadEmojiFont,
} from '@/utility/emoji-maker/constants.js';
import { EASING_OPTIONS } from '@/utility/emoji-maker/easings.js';
import {
	BG_EFFECT_GROUPS,
	EFFECT_GROUPS,
	OUTLINE_THICKNESS,
	STATIC_EFFECT_GROUPS,
} from '@/utility/emoji-maker/effects.js';
import {
	getEmojiFileExtension,
	renderEmoji,
	resolveTargetDimensions,
	sanitizeEmojiFilename,
} from '@/utility/emoji-maker/renderer.js';
import { makeTextImage } from '@/utility/emoji-maker/text-image.js';
import type {
	EmojiAnimationFormat,
	EmojiColorStop,
	EmojiFontItem,
	EmojiTextAlign,
	EmojiTrimmingMode,
} from '@/utility/emoji-maker/types.js';
import { WEBGL_EFFECT_GROUPS } from '@/utility/emoji-maker/webgl-effects.js';
import { isWebPEncodingSupported } from '@/utility/emoji-maker/webp.js';

const ALIGN_OPTIONS: { value: EmojiTextAlign; label: string; icon: string }[] = [
	{ value: 'stretch', label: '両端', icon: 'ti-align-justified' },
	{ value: 'center', label: '中央', icon: 'ti-align-center' },
	{ value: 'left', label: '左', icon: 'ti-align-left' },
	{ value: 'right', label: '右', icon: 'ti-align-right' },
];

const SAMPLE_TEXTS = [
	{ label: 'すごい絵文字', text: 'すごい\n絵文字' },
	{ label: 'わかりみ', text: 'わかり\nみ深い' },
	{ label: 'ありがとう', text: 'あり\nがとう' },
	{ label: 'ねむい', text: 'ねむい' },
];

const activeTab = ref<'text' | 'effect'>('text');
const textExpertMode = ref(false);
const effectExpertMode = ref(false);
const previewRounded = ref(false);
const customEmojiSize = ref<number | null>(null);

const webpUnsupported = ref(false);
const loadedFontIds = ref<Set<string>>(new Set());
const loadingFontId = ref<string | null>(null);

const baseImage = ref<HTMLCanvasElement | null>(null);
const resultBlob = ref<Blob | null>(null);
const resultUrl = ref<string | null>(null);
const resultWidth = ref(EMOJI_SIZE);
const resultHeight = ref(EMOJI_SIZE);
const resultFormat = ref<'png' | EmojiAnimationFormat>('png');
const isRendering = ref(false);
const renderError = ref<string | null>(null);

const uploadMode = ref<'drive' | 'post' | null>(null);
const lastUploadedName = ref<string | null>(null);
const isUploading = computed(() => uploadMode.value !== null);

const textConf = reactive({
	content: 'すごい\n絵文字',
	align: 'stretch' as EmojiTextAlign,
	fontId: ALL_EMOJI_FONTS[0].id,
	color: '#ffb700',
	gradient: [] as EmojiColorStop[],
	outlines: ['#000000'] as string[],
	outlineThickness: 1.0,
	outlineX: 0,
	outlineY: 0,
	lineSpacing: 0.05,
	paddingValue: 0.02,
});

const effectConf = reactive({
	trimming: '' as EmojiTrimmingMode,
	targetAspect: 1,
	trimHStart: 0,
	trimHEnd: EMOJI_SIZE,
	trimVStart: 0,
	trimVEnd: EMOJI_SIZE,
	animationId: '',
	animationInvert: false,
	effectIds: [] as string[],
	staticEffectIds: [] as string[],
	webglEffectIds: [] as string[],
	duration: 0.8,
	easingId: EASING_OPTIONS[0].id,
	format: 'webp' as EmojiAnimationFormat,
	backgroundColor: '#ffffff',
	transparent: true,
});

const selectedFont = computed<EmojiFontItem>(() => (
	ALL_EMOJI_FONTS.find((item) => item.id === textConf.fontId) ?? ALL_EMOJI_FONTS[0]
));

const outlineQuickOptions = computed(() => [
	{ value: '#000000', label: '黒', absColor: '#000000' },
	{ value: 'darker', label: '濃いめ', absColor: resolveRelativeColor('darker', textConf.color) },
	{ value: 'lighterer', label: '明るめ', absColor: resolveRelativeColor('lighterer', textConf.color) },
]);

const activeEffectCount = computed(() => (
	(effectConf.animationId ? 1 : 0)
	+ effectConf.effectIds.length
	+ effectConf.staticEffectIds.length
	+ effectConf.webglEffectIds.length
));

const renderMeta = computed(() => {
	if (!resultBlob.value) return null;
	const kb = (resultBlob.value.size / 1024).toFixed(1);
	const formatMap: Record<'png' | EmojiAnimationFormat, string> = {
		png: 'PNG',
		webp: 'Animated WebP',
		apng: 'APNG',
		gif: 'GIF',
	};
	return {
		width: resultWidth.value,
		height: resultHeight.value,
		formatLabel: formatMap[resultFormat.value],
		sizeText: `${kb} KiB`,
	};
});

function toggleId(list: string[], id: string): void {
	const idx = list.indexOf(id);
	if (idx >= 0) {
		list.splice(idx, 1);
	} else {
		list.push(id);
	}
}

function toggleQuickOutline(val: string): void {
	toggleId(textConf.outlines, val);
}

function toggle3DOutline(): void {
	if (textConf.outlineX === 0 && textConf.outlineY === 0) {
		textConf.outlineThickness = 0.5;
		textConf.outlineX = -0.9;
		textConf.outlineY = -0.9;
	} else {
		textConf.outlineThickness = 1.0;
		textConf.outlineX = 0;
		textConf.outlineY = 0;
	}
}

function addOutline(): void {
	textConf.outlines.push('identical');
}

function removeOutline(idx: number): void {
	textConf.outlines.splice(idx, 1);
}

function onOutlineColorInput(idx: number, ev: Event): void {
	const target = ev.target as HTMLInputElement | null;
	if (target) {
		textConf.outlines[idx] = target.value;
	}
}

function toggleGradient(): void {
	if (textConf.gradient.length === 0) {
		textConf.gradient = [
			{ color: 'lighter', pos: 0 },
			{ color: 'lighter', pos: 50 },
			{ color: 'darker', pos: 63 },
			{ color: 'lighter', pos: 100 },
		];
	} else {
		textConf.gradient = [];
	}
}

function addGradientStop(): void {
	textConf.gradient.push({ color: 'identical', pos: 50 });
}

function removeGradientStop(idx: number): void {
	textConf.gradient.splice(idx, 1);
}

function onGradientColorInput(idx: number, ev: Event): void {
	const target = ev.target as HTMLInputElement | null;
	if (target) {
		textConf.gradient[idx] = { ...textConf.gradient[idx], color: target.value };
	}
}

function onGradientPosInput(idx: number, ev: Event): void {
	const target = ev.target as HTMLInputElement | null;
	if (target) {
		textConf.gradient[idx] = { ...textConf.gradient[idx], pos: Number(target.value) };
	}
}

function toggleAutoSize(): void {
	customEmojiSize.value = customEmojiSize.value === null ? EMOJI_SIZE : null;
}

function applyAspectPreset(ratio: number): void {
	effectConf.targetAspect = ratio;
	if (effectConf.trimming === 'stretch') {
		effectConf.trimming = '';
	}
	if (baseImage.value) {
		effectConf.trimHStart = 0;
		effectConf.trimHEnd = baseImage.value.width;
		effectConf.trimVStart = 0;
		effectConf.trimVEnd = baseImage.value.height;
	}
}

function resetEffects(): void {
	effectConf.animationId = '';
	effectConf.animationInvert = false;
	effectConf.effectIds = [];
	effectConf.staticEffectIds = [];
	effectConf.webglEffectIds = [];
}

function refreshDefaultTrimming(): void {
	const img = baseImage.value;
	if (!img) return;

	const { width, height } = img;
	let widthPerCell = width;
	let heightPerCell = height;
	let aspect = effectConf.targetAspect;

	if (effectConf.trimming === 'cover') {
		widthPerCell = Math.min(width, height);
		heightPerCell = widthPerCell;
		aspect = 1;
	} else if (effectConf.trimming === 'contain') {
		widthPerCell = Math.max(width, height);
		heightPerCell = widthPerCell;
		aspect = 1;
	} else if (effectConf.trimming === 'stretch') {
		aspect = Math.min(4, Math.max(0.25, width / Math.max(1, height)));
	}

	const offsetH = Math.floor((width - widthPerCell) / 2);
	const offsetV = Math.floor((height - heightPerCell) / 2);
	effectConf.trimHStart = offsetH;
	effectConf.trimHEnd = width - offsetH;
	effectConf.trimVStart = offsetV < 0 ? offsetV : 0;
	effectConf.trimVEnd = offsetV < 0 ? height - offsetV : height - offsetV * 2;
	effectConf.targetAspect = aspect;
}

async function selectFont(font: EmojiFontItem): Promise<void> {
	textConf.fontId = font.id;
	if (!loadedFontIds.value.has(font.id)) {
		loadingFontId.value = font.id;
		try {
			await loadEmojiFont(font);
			loadedFontIds.value = new Set([...loadedFontIds.value, font.id]);
		} catch (err) {
			renderError.value = err instanceof Error ? err.message : 'フォントの読み込みに失敗しました。';
		} finally {
			if (loadingFontId.value === font.id) {
				loadingFontId.value = null;
			}
		}
	}
	scheduleTextRebuild();
}

let textTimer: number | null = null;
let renderTimer: number | null = null;
let renderGeneration = 0;

function clearResultUrl(): void {
	if (resultUrl.value) {
		URL.revokeObjectURL(resultUrl.value);
		resultUrl.value = null;
	}
}

function rebuildTextCanvas(): void {
	if (!textConf.content.trim()) {
		baseImage.value = null;
		resultBlob.value = null;
		clearResultUrl();
		return;
	}

	const baseSize = customEmojiSize.value ?? EMOJI_SIZE;
	const absOutlines = textConf.outlines.map((clr) => resolveRelativeColor(clr, textConf.color));
	const absGradient = textConf.gradient.map((stop) => ({
		color: resolveRelativeColor(stop.color, textConf.color),
		pos: stop.pos,
	}));

	const canvas = makeTextImage(
		textConf.content,
		textConf.color,
		selectedFont.value.value,
		baseSize * 1.5,
		textConf.align,
		Number(textConf.lineSpacing),
		absOutlines,
		textConf.outlineThickness * OUTLINE_THICKNESS * baseSize,
		textConf.outlineX,
		textConf.outlineY,
		absGradient,
		Number(textConf.paddingValue),
	);

	baseImage.value = canvas;
	refreshDefaultTrimming();
	scheduleEffectRender();
}

function scheduleTextRebuild(): void {
	if (textTimer !== null) {
		window.clearTimeout(textTimer);
	}
	textTimer = window.setTimeout(() => {
		textTimer = null;
		rebuildTextCanvas();
	}, 60);
}

function scheduleEffectRender(): void {
	if (renderTimer !== null) {
		window.clearTimeout(renderTimer);
	}
	renderTimer = window.setTimeout(() => {
		renderTimer = null;
		void runEffectRender();
	}, 70);
}

const all2dEffectsMap = new Map([
	...EFFECT_GROUPS.flatMap((g) => g.effects),
	...BG_EFFECT_GROUPS.flatMap((g) => g.effects),
	...STATIC_EFFECT_GROUPS.flatMap((g) => g.effects),
].map((item) => [item.id, item.value] as const));

const allWebglEffectsMap = new Map(
	WEBGL_EFFECT_GROUPS.flatMap((g) => g.effects).map((item) => [item.id, item.value] as const),
);

async function runEffectRender(): Promise<void> {
	const source = baseImage.value;
	if (!source) {
		resultBlob.value = null;
		clearResultUrl();
		return;
	}

	const gen = ++renderGeneration;
	isRendering.value = true;
	renderError.value = null;

	try {
		const animationOption = ANIMATION_OPTIONS.find((item) => item.id === effectConf.animationId) ?? null;
		const activeEffects = [
			...effectConf.effectIds,
			...effectConf.staticEffectIds,
		].map((id) => all2dEffectsMap.get(id)).filter((fn): fn is NonNullable<typeof fn> => fn != null);

		const activeWebglEffects = effectConf.webglEffectIds
			.map((id) => allWebglEffectsMap.get(id))
			.filter((fn): fn is NonNullable<typeof fn> => fn != null);

		const animated = Boolean(
			animationOption != null
			|| effectConf.effectIds.length > 0
			|| activeWebglEffects.length > 0,
		);

		const easingOption = EASING_OPTIONS.find((item) => item.id === effectConf.easingId) ?? EASING_OPTIONS[0];
		const safeDuration = Math.max(0.1, effectConf.duration);
		const framerate = Math.min(FRAMERATE_MAX, Math.ceil(FRAMECOUNT_MAX / safeDuration));
		const framecount = Math.max(1, Math.floor(safeDuration * framerate));

		const baseSize = customEmojiSize.value ?? (animated ? ANIMATED_EMOJI_SIZE : EMOJI_SIZE);
		const dims = resolveTargetDimensions(baseSize, effectConf.targetAspect);
		const binarySizeLimit = customEmojiSize.value ? Infinity : BINARY_SIZE_LIMIT;

		const srcWidth = Math.max(1, effectConf.trimHEnd - effectConf.trimHStart);
		const srcHeight = Math.max(1, effectConf.trimVEnd - effectConf.trimVStart);
		const effectiveFormat: EmojiAnimationFormat = (effectConf.format === 'webp' && webpUnsupported.value)
			? 'apng'
			: effectConf.format;

		const rendered = await renderEmoji({
			baseImage: source,
			offsetH: effectConf.trimHStart,
			offsetV: effectConf.trimVStart,
			srcWidth,
			srcHeight,
			maxWidth: dims.width,
			maxHeight: dims.height,
			animated,
			animation: animationOption ? animationOption.value : null,
			animationInvert: effectConf.animationInvert,
			effects: activeEffects,
			webglEffects: activeWebglEffects,
			easing: easingOption.value,
			framerate,
			framecount,
			backgroundColor: effectConf.backgroundColor,
			transparent: effectConf.transparent,
			binarySizeLimit,
			format: effectiveFormat,
		});

		if (gen !== renderGeneration) return;

		clearResultUrl();
		resultBlob.value = rendered.blob;
		resultUrl.value = URL.createObjectURL(rendered.blob);
		resultWidth.value = rendered.width;
		resultHeight.value = rendered.height;
		resultFormat.value = rendered.format;
	} catch (err) {
		if (gen !== renderGeneration) return;
		renderError.value = err instanceof Error ? err.message : '画像の生成中にエラーが発生しました。';
	} finally {
		if (gen === renderGeneration) {
			isRendering.value = false;
		}
	}
}

function currentFilename(): string {
	const ext = resultBlob.value ? getEmojiFileExtension(resultBlob.value) : 'png';
	return sanitizeEmojiFilename(textConf.content.replace(/\n/g, ''), ext);
}

function onDownload(): void {
	if (!resultBlob.value) return;
	const filename = currentFilename();
	const blobUrl = URL.createObjectURL(resultBlob.value);
	const link = window.document.createElement('a');
	link.href = blobUrl;
	link.download = filename;
	window.document.body.appendChild(link);
	link.click();
	link.remove();
	window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

async function onSaveToDrive(openPostComposer: boolean): Promise<void> {
	if (!resultBlob.value || !$i || isUploading.value) return;

	const filename = currentFilename();
	uploadMode.value = openPostComposer ? 'post' : 'drive';
	lastUploadedName.value = null;

	try {
		const { filePromise } = uploadFile(resultBlob.value, {
			name: filename,
			folderId: prefer.s.uploadFolder,
		});
		const driveFile = await filePromise;
		lastUploadedName.value = driveFile.name;

		if (openPostComposer) {
			await os.post({
				initialFiles: [driveFile],
			});
		} else {
			void os.success();
		}
	} catch {
		// uploadFile already alerts on server/validation errors
	} finally {
		uploadMode.value = null;
	}
}

watch(
	() => ({
		content: textConf.content,
		align: textConf.align,
		color: textConf.color,
		gradient: textConf.gradient.map((item) => `${item.color}:${item.pos}`).join(','),
		outlines: textConf.outlines.join(','),
		outlineThickness: textConf.outlineThickness,
		outlineX: textConf.outlineX,
		outlineY: textConf.outlineY,
		lineSpacing: textConf.lineSpacing,
		paddingValue: textConf.paddingValue,
		customEmojiSize: customEmojiSize.value,
	}),
	() => {
		scheduleTextRebuild();
	},
);

watch(
	() => ({
		trimming: effectConf.trimming,
		targetAspect: effectConf.targetAspect,
		trimHStart: effectConf.trimHStart,
		trimHEnd: effectConf.trimHEnd,
		trimVStart: effectConf.trimVStart,
		trimVEnd: effectConf.trimVEnd,
		animationId: effectConf.animationId,
		animationInvert: effectConf.animationInvert,
		effectIds: effectConf.effectIds.join(','),
		staticEffectIds: effectConf.staticEffectIds.join(','),
		webglEffectIds: effectConf.webglEffectIds.join(','),
		duration: effectConf.duration,
		easingId: effectConf.easingId,
		format: effectConf.format,
		backgroundColor: effectConf.backgroundColor,
		transparent: effectConf.transparent,
	}),
	() => {
		if (baseImage.value) {
			scheduleEffectRender();
		}
	},
);

onMounted(async () => {
	if (!isWebPEncodingSupported()) {
		webpUnsupported.value = true;
		effectConf.format = 'apng';
	}
	await selectFont(selectedFont.value);
});

onBeforeUnmount(() => {
	if (textTimer !== null) window.clearTimeout(textTimer);
	if (renderTimer !== null) window.clearTimeout(renderTimer);
	clearResultUrl();
});

definePage(() => ({
	title: i18n.ts._emojiMaker.title,
	icon: 'ti ti-mood-plus',
}));
</script>

<style lang="scss" module>
.layout {
	display: grid;
	grid-template-columns: minmax(0, 1.35fr) minmax(300px, 0.95fr);
	gap: 16px;
	align-items: start;

	@media (max-width: 860px) {
		grid-template-columns: 1fr;
	}
}

.editorColumn {
	min-width: 0;
}

.previewColumn {
	position: sticky;
	top: 16px;
	min-width: 0;

	@media (max-width: 860px) {
		position: static;
	}
}

.card {
	padding: 16px;
	border-radius: var(--MI-radius);
	display: flex;
	flex-direction: column;
	gap: 14px;
}

.cardTitle {
	font-weight: 700;
	font-size: 1em;
}

.stepTabs {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 8px;
	padding-bottom: 12px;
	border-bottom: solid 1px var(--MI_THEME-divider);
}

.stepTab {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 6px;
	padding: 10px 12px;
	border-radius: var(--MI-radius-sm);
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-panel);
	font-weight: 700;
	font-size: 0.92em;
	transition: background-color 0.15s, border-color 0.15s, color 0.15s;

	&:hover {
		background: var(--MI_THEME-buttonHoverBg);
	}
}

.stepTabActive {
	background: var(--MI_THEME-accentedBg);
	border-color: var(--MI_THEME-accent);
	color: var(--MI_THEME-accent);
}

.badge {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	min-width: 18px;
	height: 18px;
	padding: 0 5px;
	border-radius: 999px;
	font-size: 0.78em;
	background: var(--MI_THEME-accent);
	color: var(--MI_THEME-fgOnAccent);
}

.sectionBody {
	display: flex;
	flex-direction: column;
	gap: 16px;
}

.fieldGroup {
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.fieldLabelRow {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
}

.fieldLabel {
	font-weight: 700;
	font-size: 0.88em;
	color: var(--MI_THEME-fg);
}

.subLabel {
	font-size: 0.8em;
	color: var(--MI_THEME-fgTransparentWeak);
	font-weight: 700;
}

.loadingHint {
	font-size: 0.8em;
	color: var(--MI_THEME-accent);
}

.textarea {
	width: 100%;
	box-sizing: border-box;
	padding: 10px 12px;
	border-radius: var(--MI-radius-sm);
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	color: var(--MI_THEME-fg);
	font-family: inherit;
	font-size: 1em;
	line-height: 1.45;
	resize: vertical;

	&:focus {
		outline: none;
		border-color: var(--MI_THEME-accent);
	}
}

.inlineBar {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
}

.segmented {
	display: grid;
	grid-template-columns: repeat(3, minmax(0, 1fr));
	gap: 6px;
}

.segmentedSmall {
	display: inline-flex;
	flex-wrap: wrap;
	gap: 4px;
}

.segmentedBtn {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	gap: 4px;
	padding: 6px 10px;
	border-radius: var(--MI-radius-sm);
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	font-size: 0.84em;

	&:hover {
		background: var(--MI_THEME-buttonHoverBg);
	}
}

.segmentedActive {
	background: var(--MI_THEME-accentedBg);
	border-color: var(--MI_THEME-accent);
	color: var(--MI_THEME-accent);
	font-weight: 700;
}

.sampleChips {
	display: inline-flex;
	flex-wrap: wrap;
	gap: 4px;
}

.chipBtn {
	padding: 4px 8px;
	border-radius: 999px;
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	font-size: 0.78em;
	color: var(--MI_THEME-fgTransparentWeak);

	&:hover {
		border-color: var(--MI_THEME-accent);
		color: var(--MI_THEME-accent);
	}
}

.fontGroup {
	display: flex;
	flex-direction: column;
	gap: 6px;
}

.fontGrid {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(125px, 1fr));
	gap: 6px;
}

.fontBtn {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 4px;
	padding: 7px 10px;
	border-radius: var(--MI-radius-sm);
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	font-size: 0.86em;
	text-align: left;

	&:hover {
		background: var(--MI_THEME-buttonHoverBg);
	}
}

.fontBtnActive {
	background: var(--MI_THEME-accentedBg);
	border-color: var(--MI_THEME-accent);
	color: var(--MI_THEME-accent);
	font-weight: 700;
}

.paletteRows {
	display: flex;
	flex-direction: column;
	gap: 6px;
}

.paletteRow {
	display: flex;
	flex-wrap: wrap;
	gap: 6px;
}

.swatchBtn {
	width: 30px;
	height: 30px;
	padding: 3px;
	border-radius: 6px;
	border: solid 2px var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	display: inline-flex;
	align-items: center;
	justify-content: center;
}

.swatchActive {
	border-color: var(--MI_THEME-accent);
	box-shadow: 0 0 0 2px var(--MI_THEME-accentedBg);
}

.swatchFill {
	width: 100%;
	height: 100%;
	border-radius: 3px;
	border: solid 1px rgba(128, 128, 128, 0.25);
}

.swatchDot {
	width: 14px;
	height: 14px;
	border-radius: 50%;
	border: solid 1px rgba(128, 128, 128, 0.4);
	flex-shrink: 0;
}

.colorPickerRow {
	display: flex;
	align-items: center;
	gap: 10px;
	flex-wrap: wrap;
}

.colorInput {
	width: 44px;
	height: 32px;
	padding: 2px;
	border-radius: 6px;
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	cursor: pointer;
}

.colorInputSmall {
	width: 34px;
	height: 28px;
	padding: 2px;
	border-radius: 6px;
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	cursor: pointer;
	flex-shrink: 0;
}

.hexInput {
	width: 100px;
	padding: 6px 8px;
	border-radius: var(--MI-radius-sm);
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	color: var(--MI_THEME-fg);
	font-family: monospace;
	font-size: 0.9em;
}

.toggleLine {
	margin-top: 2px;
}

.checkboxLabel {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	font-size: 0.88em;
	cursor: pointer;
	user-select: none;
}

.outlineQuickRow {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
}

.outlineChip {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	padding: 6px 12px;
	border-radius: var(--MI-radius-sm);
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	font-size: 0.86em;
}

.outlineChipActive {
	background: var(--MI_THEME-accentedBg);
	border-color: var(--MI_THEME-accent);
	color: var(--MI_THEME-accent);
	font-weight: 700;
}

.subPanel {
	padding: 12px;
	border-radius: var(--MI-radius-sm);
	background: var(--MI_THEME-bg);
	border: solid 1px var(--MI_THEME-divider);
	display: flex;
	flex-direction: column;
	gap: 10px;
}

.stopRow {
	display: flex;
	align-items: center;
	gap: 8px;
}

.outlineIdxLabel {
	flex: 1;
	font-size: 0.84em;
}

.iconDangerBtn {
	width: 28px;
	height: 28px;
	border-radius: 6px;
	border: solid 1px var(--MI_THEME-divider);
	color: var(--MI_THEME-error);
	display: inline-flex;
	align-items: center;
	justify-content: center;
}

.dashedBtn {
	padding: 6px 10px;
	border-radius: var(--MI-radius-sm);
	border: dashed 1px var(--MI_THEME-divider);
	font-size: 0.84em;
	color: var(--MI_THEME-fgTransparentWeak);

	&:hover {
		border-color: var(--MI_THEME-accent);
		color: var(--MI_THEME-accent);
	}
}

.sliderGrid {
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.sliderRow {
	display: grid;
	grid-template-columns: 88px minmax(0, 1fr) 48px;
	align-items: center;
	gap: 8px;
	font-size: 0.84em;
}

.rangeInput {
	width: 100%;
	accent-color: var(--MI_THEME-accent);
}

.rangeVal {
	text-align: right;
	font-family: monospace;
	font-size: 0.9em;
	color: var(--MI_THEME-fgTransparentWeak);
}

.numberInput {
	width: 84px;
	padding: 4px 8px;
	border-radius: var(--MI-radius-sm);
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-panel);
	color: var(--MI_THEME-fg);
}

.selectRow {
	display: flex;
	align-items: center;
	gap: 12px;
	flex-wrap: wrap;
}

.selectInput {
	flex: 1;
	min-width: 160px;
	padding: 7px 10px;
	border-radius: var(--MI-radius-sm);
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	color: var(--MI_THEME-fg);
	font-family: inherit;
	font-size: 0.9em;
}

.twoColGrid {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 12px;

	@media (max-width: 560px) {
		grid-template-columns: 1fr;
	}
}

.effectGrid {
	display: flex;
	flex-wrap: wrap;
	gap: 6px;
}

.effectChip {
	padding: 5px 10px;
	border-radius: var(--MI-radius-sm);
	border: solid 1px var(--MI_THEME-divider);
	background: var(--MI_THEME-bg);
	font-size: 0.83em;

	&:hover {
		background: var(--MI_THEME-buttonHoverBg);
	}
}

.effectChipActive {
	background: var(--MI_THEME-accentedBg);
	border-color: var(--MI_THEME-accent);
	color: var(--MI_THEME-accent);
	font-weight: 700;
}

.resetBtn {
	font-size: 0.8em;
	color: var(--MI_THEME-fgTransparentWeak);
	display: inline-flex;
	align-items: center;
	gap: 4px;

	&:hover {
		color: var(--MI_THEME-accent);
	}
}

.cardFooter {
	display: flex;
	align-items: center;
	justify-content: space-between;
	flex-wrap: wrap;
	gap: 10px;
	padding-top: 12px;
	border-top: solid 1px var(--MI_THEME-divider);
}

.previewHeader {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	flex-wrap: wrap;
}

.metaTag {
	font-size: 0.78em;
	color: var(--MI_THEME-fgTransparentWeak);
	font-family: monospace;
}

.checkerStage {
	position: relative;
	min-height: 170px;
	padding: 20px;
	border-radius: var(--MI-radius-sm);
	border: solid 1px var(--MI_THEME-divider);
	display: flex;
	align-items: center;
	justify-content: center;
	background-color: #d8dce3;
	background-image:
		linear-gradient(45deg, #f3f5f8 25%, transparent 25%, transparent 75%, #f3f5f8 75%, #f3f5f8),
		linear-gradient(45deg, #f3f5f8 25%, transparent 25%, transparent 75%, #f3f5f8 75%, #f3f5f8);
	background-position: 0 0, 10px 10px;
	background-size: 20px 20px;
}

.previewImg {
	max-width: 100%;
	max-height: 160px;
	object-fit: contain;
	display: block;
}

.previewRounded {
	border-radius: 16%;
}

.emptyPreview {
	font-size: 0.86em;
	color: #4b5563;
	text-align: center;
}

.renderingBadge {
	position: absolute;
	right: 8px;
	bottom: 8px;
	padding: 3px 8px;
	border-radius: 999px;
	background: rgba(0, 0, 0, 0.72);
	color: #fff;
	font-size: 0.76em;
	display: inline-flex;
	align-items: center;
	gap: 4px;
}

.errorText {
	padding: 8px 10px;
	border-radius: var(--MI-radius-sm);
	background: var(--MI_THEME-warnBg, rgba(239, 68, 68, 0.12));
	color: var(--MI_THEME-error);
	font-size: 0.84em;
}

.previewOptions {
	display: flex;
	align-items: center;
	gap: 12px;
}

.misskeyPreviews {
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.themePreviewGrid {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 8px;

	@media (max-width: 480px) {
		grid-template-columns: 1fr;
	}
}

.mockNote {
	padding: 10px;
	border-radius: var(--MI-radius-sm);
	display: flex;
	flex-direction: column;
	gap: 6px;
	font-size: 0.86em;
}

.mockNoteLight {
	background: #ffffff;
	color: #2c2f36;
	border: solid 1px #e2e6ec;
}

.mockNoteDark {
	background: #1c1e24;
	color: #eceff4;
	border: solid 1px #323642;
}

.mockHeader {
	display: flex;
	align-items: center;
	gap: 6px;
}

.mockAvatar {
	width: 18px;
	height: 18px;
	border-radius: 50%;
	background: linear-gradient(135deg, #38bdf8, #6366f1);
	flex-shrink: 0;
}

.mockName {
	font-weight: 700;
	font-size: 0.85em;
	opacity: 0.85;
}

.mockBody {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 4px;
	line-height: 1.5;
}

.mockInlineEmoji {
	height: 2em;
	width: auto;
	max-width: 100%;
	object-fit: contain;
	vertical-align: middle;
}

.mockReactions {
	display: flex;
	align-items: center;
	gap: 6px;
}

.mockReactionPill {
	display: inline-flex;
	align-items: center;
	gap: 5px;
	padding: 2px 8px;
	border-radius: 6px;
	font-size: 0.85em;
	font-weight: 700;
}

.mockReactionLight {
	background: #f1f4f8;
	border: solid 1px #d9e0ea;
	color: #3a414d;
}

.mockReactionDark {
	background: #2b2f3a;
	border: solid 1px #3f4554;
	color: #dde3ee;
}

.mockReactionEmoji {
	height: 1.5em;
	width: auto;
	max-width: 140px;
	object-fit: contain;
}

.exportActions {
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.uploadSuccessHint {
	font-size: 0.83em;
	color: var(--MI_THEME-success, #16a34a);
	display: flex;
	align-items: center;
	gap: 5px;
}

.creditPanel {
	padding: 12px 16px;
	border-radius: var(--MI-radius);
}

.creditSummary {
	cursor: pointer;
	font-weight: 700;
	font-size: 0.9em;
	display: flex;
	align-items: center;
	gap: 6px;
	user-select: none;
}

.creditBody {
	margin-top: 12px;
	font-size: 0.84em;
	line-height: 1.65;
	color: var(--MI_THEME-fgTransparentWeak);
	display: flex;
	flex-direction: column;
	gap: 10px;

	p {
		margin: 0;
	}

	a {
		color: var(--MI_THEME-accent);
	}
}

.licenseList {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
	gap: 6px 14px;
	padding-top: 6px;
	border-top: solid 1px var(--MI_THEME-divider);
}

.licenseRow {
	display: flex;
	flex-direction: column;
	font-size: 0.92em;

	strong {
		color: var(--MI_THEME-fg);
	}
}
</style>
