<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'

interface ShoppingItem {
  id: string
  category: string
  name: string
  done: boolean
}

const STORAGE_KEY = 'my-kitchen-shopping-v2'

const CATEGORIES = [
  '蛋白',
  '绿叶菜（前半周）',
  '耐放菜（后半周）',
  '主食与乳品水果',
  '葱姜蒜与调料'
] as const

const PRESET_DATA: Record<(typeof CATEGORIES)[number], string[]> = {
  蛋白: [
    '鸡蛋',
    '去骨去皮鸡腿肉',
    '鸡胸肉',
    '奥尔良鸡翅',
    '活基围虾 / 鲜虾滑',
    '虾仁 / 鱼片',
    '瘦牛腩',
    '排骨',
    '豆腐（嫩豆腐 / 北豆腐）'
  ],
  '绿叶菜（前半周）': [
    '生菜',
    '油麦菜',
    '小青菜',
    '菠菜',
    '娃娃菜'
  ],
  '耐放菜（后半周）': [
    '有机花菜',
    '小包菜',
    '大白菜',
    '西兰花',
    '彩椒',
    '西红柿',
    '洋葱',
    '蒜苗（红头青蒜）',
    '鲜香菇 / 菌菇',
    '白萝卜'
  ],
  主食与乳品水果: [
    '甜玉米',
    '贝贝南瓜 / 红薯 / 土豆',
    '鲜切宽面 / 挂面',
    '熟胚白吉馍',
    '大米',
    '全麦吐司',
    '纯牛奶',
    '无糖酸奶',
    '苹果 / 橙子 / 圣女果'
  ],
  葱姜蒜与调料: [
    '大葱',
    '小葱',
    '生姜',
    '大蒜',
    '薄盐生抽',
    '蚝油',
    '料酒',
    '食用油',
    '玉米淀粉',
    '盐',
    '白糖',
    '味精',
    '白/黑胡椒粉',
    '陕西油泼辣子'
  ]
}

function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function createDefaultItems(): ShoppingItem[] {
  const list: ShoppingItem[] = []
  for (const category of CATEGORIES) {
    for (const name of PRESET_DATA[category]) {
      list.push({ id: makeId(), category, name, done: false })
    }
  }
  return list
}

const items = ref<ShoppingItem[]>(createDefaultItems())
const newCategory = ref<string>(CATEGORIES[0])
const newName = ref('')
const hideDone = ref(false)
const confirmingReset = ref(false)
const exportPreviewUrl = ref<string | null>(null)
const exportFilename = ref('采购清单.png')
const exportBlob = ref<Blob | null>(null)
const canNativeShare = ref(false)
const exporting = ref(false)
const exportError = ref('')
let isHydrated = false
let resetTimer: ReturnType<typeof setTimeout> | null = null

onMounted(() => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        const valid = parsed.filter(
          (entry): entry is ShoppingItem =>
            entry &&
            typeof entry.id === 'string' &&
            typeof entry.category === 'string' &&
            typeof entry.name === 'string' &&
            typeof entry.done === 'boolean'
        )
        items.value = valid
      }
    }
  } catch {
    // Keep default preset list if localStorage is unavailable or corrupted
  } finally {
    isHydrated = true
  }
})

onBeforeUnmount(() => {
  if (resetTimer) {
    clearTimeout(resetTimer)
    resetTimer = null
  }
  closeExportPreview()
})

watch(
  items,
  (val) => {
    if (!isHydrated || typeof window === 'undefined') return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(val))
    } catch {
      // Ignore storage quota errors
    }
  },
  { deep: true }
)

const totalCount = computed(() => items.value.length)
const doneCount = computed(() => items.value.filter((i) => i.done).length)

const groupedCategories = computed(() => {
  const extraCategories = Array.from(
    new Set(
      items.value
        .map((i) => i.category)
        .filter((cat) => !(CATEGORIES as readonly string[]).includes(cat))
    )
  )
  const ordered = [...CATEGORIES, ...extraCategories]
  return ordered
    .map((category) => {
      const all = items.value.filter((i) => i.category === category)
      const visible = hideDone.value ? all.filter((i) => !i.done) : all
      const doneInCat = all.filter((i) => i.done).length
      return {
        category,
        total: all.length,
        done: doneInCat,
        items: visible
      }
    })
    .filter((group) => group.items.length > 0)
})

function addItem() {
  const trimmed = newName.value.trim()
  if (!trimmed) return
  items.value.push({
    id: makeId(),
    category: newCategory.value,
    name: trimmed,
    done: false
  })
  newName.value = ''
}

function toggleItem(id: string) {
  const target = items.value.find((i) => i.id === id)
  if (target) target.done = !target.done
}

function removeItem(id: string) {
  items.value = items.value.filter((i) => i.id !== id)
}

function clearDone() {
  items.value = items.value.filter((i) => !i.done)
}

function uncheckAll() {
  items.value.forEach((i) => {
    i.done = false
  })
}

function handleRestoreDefaults() {
  if (!confirmingReset.value) {
    confirmingReset.value = true
    if (resetTimer) clearTimeout(resetTimer)
    resetTimer = setTimeout(() => {
      confirmingReset.value = false
    }, 3500)
    return
  }
  if (resetTimer) clearTimeout(resetTimer)
  confirmingReset.value = false
  hideDone.value = false
  items.value = createDefaultItems()
}

function getDateStamp(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const lines: string[] = []
  let current = ''
  for (const ch of text) {
    const next = current + ch
    if (current && ctx.measureText(next).width > maxWidth) {
      lines.push(current)
      current = ch
    } else {
      current = next
    }
  }
  if (current) lines.push(current)
  return lines.length > 0 ? lines : [text]
}

interface LayoutRow {
  items: Array<{
    item: ShoppingItem
    col: 0 | 1
    spanFull: boolean
    lines: string[]
  }>
  height: number
}

interface LayoutGroup {
  category: string
  metaText: string
  rows: LayoutRow[]
  height: number
}

function triggerDownload(url: string, filename: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

function closeExportPreview() {
  if (exportPreviewUrl.value) {
    URL.revokeObjectURL(exportPreviewUrl.value)
    exportPreviewUrl.value = null
  }
  exportBlob.value = null
  canNativeShare.value = false
  exportError.value = ''
}

function redownloadExport() {
  if (!exportPreviewUrl.value) return
  triggerDownload(exportPreviewUrl.value, exportFilename.value)
}

async function shareExport() {
  if (!exportBlob.value || typeof navigator === 'undefined') return
  try {
    const file = new File([exportBlob.value], exportFilename.value, {
      type: 'image/png'
    })
    if (typeof navigator.share === 'function') {
      await navigator.share({
        files: [file],
        title: '采购清单'
      })
    }
  } catch {
    // User cancelled or share failed silently; preview stays open for saving
  }
}

async function exportAsImage() {
  if (typeof window === 'undefined' || exporting.value) return
  const groups = groupedCategories.value
  if (groups.length === 0) return

  exporting.value = true
  exportError.value = ''

  try {
    const dpr = 2
    const canvasWidth = 750
    const outerPadX = 32
    const cardWidth = canvasWidth - outerPadX * 2
    const cardPadX = 28
    const headerBlockH = 128
    const footerBlockH = 64
    const groupGap = 20
    const groupHeaderH = 56
    const groupBottomPad = 16
    const colGap = 24
    const innerWidth = cardWidth - cardPadX * 2
    const colWidth = (innerWidth - colGap) / 2
    const checkSize = 24
    const checkGap = 12
    const singleTextMaxW = colWidth - checkSize - checkGap
    const fullTextMaxW = innerWidth - checkSize - checkGap
    const lineHeight = 34
    const rowPadY = 10
    const fontFamily =
      '"PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", "Noto Sans CJK SC", system-ui, sans-serif'
    const itemFont = `400 24px ${fontFamily}`

    const measureCanvas = document.createElement('canvas')
    const mctx = measureCanvas.getContext('2d')
    if (!mctx) throw new Error('canvas unavailable')
    mctx.font = itemFont

    const layoutGroups: LayoutGroup[] = groups.map((group) => {
      const rows: LayoutRow[] = []
      let pendingLeft: LayoutRow['items'][number] | null = null

      for (const item of group.items) {
        const singleLines = wrapTextLines(mctx, item.name, singleTextMaxW)
        const needsFull = singleLines.length > 1

        if (needsFull) {
          if (pendingLeft) {
            rows.push({
              items: [pendingLeft],
              height: lineHeight + rowPadY * 2
            })
            pendingLeft = null
          }
          const fullLines = wrapTextLines(mctx, item.name, fullTextMaxW)
          rows.push({
            items: [{ item, col: 0, spanFull: true, lines: fullLines }],
            height: fullLines.length * lineHeight + rowPadY * 2
          })
        } else if (!pendingLeft) {
          pendingLeft = { item, col: 0, spanFull: false, lines: singleLines }
        } else {
          rows.push({
            items: [
              pendingLeft,
              { item, col: 1, spanFull: false, lines: singleLines }
            ],
            height: lineHeight + rowPadY * 2
          })
          pendingLeft = null
        }
      }

      if (pendingLeft) {
        rows.push({
          items: [pendingLeft],
          height: lineHeight + rowPadY * 2
        })
      }

      const bodyH = rows.reduce((sum, r) => sum + r.height, 0)
      return {
        category: group.category,
        metaText: hideDone.value ? `${group.items.length} 项` : `${group.done} / ${group.total}`,
        rows,
        height: groupHeaderH + 10 + bodyH + groupBottomPad
      }
    })

    const totalGroupsH =
      layoutGroups.reduce((sum, g) => sum + g.height, 0) +
      Math.max(0, layoutGroups.length - 1) * groupGap
    const canvasHeight = headerBlockH + totalGroupsH + footerBlockH

    const canvas = document.createElement('canvas')
    canvas.width = canvasWidth * dpr
    canvas.height = canvasHeight * dpr
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas unavailable')

    ctx.scale(dpr, dpr)

    // Soft outer paper background
    ctx.fillStyle = '#f1f5f9'
    ctx.fillRect(0, 0, canvasWidth, canvasHeight)

    // Top emerald accent bar
    ctx.fillStyle = '#059669'
    ctx.fillRect(0, 0, canvasWidth, 8)

    const dateStr = getDateStamp()
    const visibleCount = groups.reduce((sum, g) => sum + g.items.length, 0)
    const subtitle = hideDone.value
      ? `${dateStr} · 待买 ${visibleCount} 项`
      : `${dateStr} · 共 ${totalCount.value} 项 · 已买 ${doneCount.value} 项`

    // Header
    ctx.fillStyle = '#0f172a'
    ctx.font = `700 38px ${fontFamily}`
    ctx.textBaseline = 'top'
    ctx.fillText('采购清单', outerPadX, 34)

    ctx.fillStyle = '#475569'
    ctx.font = `400 22px ${fontFamily}`
    ctx.fillText(subtitle, outerPadX, 84)

    // Category cards
    let cursorY = headerBlockH
    for (const group of layoutGroups) {
      drawRoundedRect(ctx, outerPadX, cursorY, cardWidth, group.height, 16)
      ctx.fillStyle = '#ffffff'
      ctx.fill()
      ctx.strokeStyle = '#e2e8f0'
      ctx.lineWidth = 1.5
      ctx.stroke()

      // Card header
      ctx.fillStyle = '#059669'
      ctx.font = `700 25px ${fontFamily}`
      ctx.textBaseline = 'middle'
      ctx.fillText(group.category, outerPadX + cardPadX, cursorY + groupHeaderH / 2)

      ctx.fillStyle = '#64748b'
      ctx.font = `500 20px ${fontFamily}`
      ctx.textAlign = 'right'
      ctx.fillText(group.metaText, outerPadX + cardWidth - cardPadX, cursorY + groupHeaderH / 2)
      ctx.textAlign = 'left'

      // Header divider
      ctx.strokeStyle = '#f1f5f9'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(outerPadX + cardPadX, cursorY + groupHeaderH)
      ctx.lineTo(outerPadX + cardWidth - cardPadX, cursorY + groupHeaderH)
      ctx.stroke()

      // Items
      let rowY = cursorY + groupHeaderH + 10
      ctx.font = itemFont
      ctx.textBaseline = 'middle'

      for (const row of group.rows) {
        for (const entry of row.items) {
          const itemX =
            outerPadX + cardPadX + (entry.col === 1 ? colWidth + colGap : 0)
          const boxY = rowY + rowPadY + (lineHeight - checkSize) / 2

          drawRoundedRect(ctx, itemX, boxY, checkSize, checkSize, 6)
          if (entry.item.done) {
            ctx.fillStyle = '#059669'
            ctx.fill()
            ctx.strokeStyle = '#ffffff'
            ctx.lineWidth = 3
            ctx.lineCap = 'round'
            ctx.lineJoin = 'round'
            ctx.beginPath()
            ctx.moveTo(itemX + 6, boxY + 12.5)
            ctx.lineTo(itemX + 10.5, boxY + 17)
            ctx.lineTo(itemX + 18.5, boxY + 7.5)
            ctx.stroke()
          } else {
            ctx.fillStyle = '#ffffff'
            ctx.fill()
            ctx.strokeStyle = '#94a3b8'
            ctx.lineWidth = 2
            ctx.stroke()
          }

          const textX = itemX + checkSize + checkGap
          ctx.fillStyle = entry.item.done ? '#94a3b8' : '#1e293b'
          entry.lines.forEach((line, idx) => {
            const lineCenterY = rowY + rowPadY + idx * lineHeight + lineHeight / 2
            ctx.fillText(line, textX, lineCenterY)
            if (entry.item.done) {
              const tw = ctx.measureText(line).width
              ctx.strokeStyle = '#94a3b8'
              ctx.lineWidth = 1.8
              ctx.beginPath()
              ctx.moveTo(textX, lineCenterY)
              ctx.lineTo(textX + tw, lineCenterY)
              ctx.stroke()
            }
          })
        }
        rowY += row.height
      }

      cursorY += group.height + groupGap
    }

    // Footer watermark
    ctx.fillStyle = '#94a3b8'
    ctx.font = `500 18px ${fontFamily}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('My Kitchen', canvasWidth / 2, canvasHeight - footerBlockH / 2 - 2)
    ctx.textAlign = 'left'

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png')
    )
    if (!blob) throw new Error('export failed')

    closeExportPreview()
    const filename = `采购清单-${dateStr}.png`
    const url = URL.createObjectURL(blob)
    exportBlob.value = blob
    exportFilename.value = filename
    exportPreviewUrl.value = url

    try {
      const testFile = new File([blob], filename, { type: 'image/png' })
      canNativeShare.value =
        typeof navigator !== 'undefined' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [testFile] })
    } catch {
      canNativeShare.value = false
    }

    triggerDownload(url, filename)
  } catch {
    exportError.value = '生成图片失败，请重试或直接截图保存。'
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <div class="sl-wrapper">
    <div class="sl-status-bar">
      <div class="sl-progress">
        已买 <strong>{{ doneCount }}</strong> / 共 <strong>{{ totalCount }}</strong> 项
      </div>
      <div class="sl-actions">
        <button
          type="button"
          class="sl-action-btn"
          :class="{ active: hideDone }"
          @click="hideDone = !hideDone"
        >
          {{ hideDone ? '显示已买' : '隐藏已买' }}
        </button>
        <button
          type="button"
          class="sl-action-btn"
          :disabled="doneCount === 0"
          @click="clearDone"
        >
          清空已买
        </button>
        <button
          type="button"
          class="sl-action-btn"
          :disabled="doneCount === 0"
          @click="uncheckAll"
        >
          全部重置未买
        </button>
        <button
          type="button"
          class="sl-action-btn"
          :class="{ danger: confirmingReset }"
          @click="handleRestoreDefaults"
        >
          {{ confirmingReset ? '确认恢复？' : '恢复默认清单' }}
        </button>
        <button
          type="button"
          class="sl-action-btn sl-export-btn"
          :disabled="groupedCategories.length === 0 || exporting"
          @click="exportAsImage"
        >
          {{ exporting ? '生成中…' : '导出图片' }}
        </button>
      </div>
    </div>

    <p v-if="exportError" class="sl-error">{{ exportError }}</p>

    <form class="sl-add-form" @submit.prevent="addItem">
      <select
        v-model="newCategory"
        class="sl-select"
        aria-label="选择分类"
      >
        <option v-for="cat in CATEGORIES" :key="cat" :value="cat">
          {{ cat }}
        </option>
      </select>
      <input
        v-model="newName"
        type="text"
        class="sl-input"
        placeholder="新增采购项目（回车添加）"
        aria-label="新增采购项目"
      />
      <button type="submit" class="sl-add-btn" :disabled="!newName.trim()">
        添加
      </button>
    </form>

    <div v-if="groupedCategories.length > 0" class="sl-groups">
      <section
        v-for="group in groupedCategories"
        :key="group.category"
        class="sl-group"
      >
        <header class="sl-group-head">
          <h2>{{ group.category }}</h2>
          <span class="sl-group-count">{{ group.done }} / {{ group.total }}</span>
        </header>

        <ul class="sl-list">
          <li
            v-for="item in group.items"
            :key="item.id"
            class="sl-row"
            :class="{ done: item.done }"
          >
            <label class="sl-row-main">
              <input
                type="checkbox"
                class="sl-checkbox"
                :checked="item.done"
                @change="toggleItem(item.id)"
              />
              <span class="sl-item-name">{{ item.name }}</span>
            </label>
            <button
              type="button"
              class="sl-del-btn"
              :aria-label="`删除 ${item.name}`"
              @click="removeItem(item.id)"
            >
              ×
            </button>
          </li>
        </ul>
      </section>
    </div>

    <div v-else class="sl-empty">
      <span v-if="totalCount > 0 && hideDone">所有项目均已勾选完成，可点击“显示已买”或“清空已买”。</span>
      <span v-else>清单为空，可在上方添加项目或点击“恢复默认清单”。</span>
    </div>

    <p class="sl-hint">变更自动保存在当前浏览器本地，刷新页面不会丢失。</p>

    <div
      v-if="exportPreviewUrl"
      class="sl-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="采购清单图片预览"
      @click.self="closeExportPreview"
    >
      <div class="sl-modal">
        <div class="sl-modal-head">
          <h3>采购清单图片</h3>
          <button
            type="button"
            class="sl-modal-close"
            aria-label="关闭预览"
            @click="closeExportPreview"
          >
            ×
          </button>
        </div>

        <p class="sl-modal-tip">
          图片已生成（电脑端已自动下载，手机端可长按图片保存或直接转发）。
        </p>

        <div class="sl-modal-body">
          <img :src="exportPreviewUrl" alt="采购清单图片" class="sl-preview-img" />
        </div>

        <div class="sl-modal-actions">
          <button
            v-if="canNativeShare"
            type="button"
            class="sl-modal-btn primary"
            @click="shareExport"
          >
            系统分享
          </button>
          <button
            type="button"
            class="sl-modal-btn"
            @click="redownloadExport"
          >
            重新下载
          </button>
          <button
            type="button"
            class="sl-modal-btn"
            @click="closeExportPreview"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sl-wrapper {
  margin-top: 16px;
}

.sl-status-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 12px;
  padding: 12px 14px;
  margin-bottom: 14px;
  background-color: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
}

.sl-progress {
  font-size: 16px;
  color: var(--vp-c-text-2);
  font-variant-numeric: tabular-nums;
}

.sl-progress strong {
  color: var(--vp-c-text-1);
}

.sl-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.sl-action-btn {
  min-height: 36px;
  padding: 4px 12px;
  font-size: 13.5px;
  color: var(--vp-c-text-2);
  background-color: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s, background-color 0.15s;
}

.sl-action-btn:hover:not(:disabled) {
  color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
}

.sl-action-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.sl-action-btn.active {
  color: var(--vp-c-bg);
  background-color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  font-weight: 600;
}

.sl-action-btn.danger {
  color: #fff;
  background-color: #dc2626;
  border-color: #dc2626;
  font-weight: 600;
}

.sl-export-btn {
  color: var(--vp-c-bg);
  background-color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  font-weight: 600;
}

.sl-export-btn:hover:not(:disabled) {
  color: var(--vp-c-bg);
  opacity: 0.92;
}

.sl-error {
  margin: -4px 0 12px;
  font-size: 13.5px;
  color: #dc2626;
}

.sl-add-form {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px;
  margin-bottom: 18px;
}

.sl-select {
  grid-column: 1 / -1;
  min-height: 44px;
  padding: 8px 12px;
  font-size: 15px;
  color: var(--vp-c-text-1);
  background-color: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  outline: none;
}

.sl-input {
  min-width: 0;
  min-height: 44px;
  padding: 8px 14px;
  font-size: 16px;
  color: var(--vp-c-text-1);
  background-color: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  outline: none;
}

.sl-select:focus,
.sl-input:focus {
  border-color: var(--vp-c-brand-1);
}

.sl-add-btn {
  min-height: 44px;
  padding: 0 20px;
  font-size: 15px;
  font-weight: 600;
  color: var(--vp-c-bg);
  background-color: var(--vp-c-brand-1);
  border: none;
  border-radius: 10px;
  cursor: pointer;
  white-space: nowrap;
}

.sl-add-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

@media (min-width: 640px) {
  .sl-add-form {
    grid-template-columns: 170px 1fr auto;
  }

  .sl-select {
    grid-column: auto;
  }
}

.sl-groups {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

@media (min-width: 768px) {
  .sl-groups {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.sl-group {
  background-color: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  overflow: hidden;
}

.sl-group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 11px 16px;
  border-bottom: 1px solid var(--vp-c-divider);
}

.sl-group-head h2 {
  margin: 0 !important;
  padding: 0 !important;
  border: none !important;
  font-size: 17px !important;
  font-weight: 700;
  line-height: 1.3;
  color: var(--vp-c-text-1);
}

.sl-group-count {
  font-size: 13px;
  color: var(--vp-c-text-2);
  font-variant-numeric: tabular-nums;
}

.sl-list {
  list-style: none !important;
  margin: 0 !important;
  padding: 0 !important;
}

.sl-row {
  display: flex;
  align-items: center;
  border-bottom: 1px solid var(--vp-c-divider);
  transition: background-color 0.12s;
  margin: 0 !important;
}

.sl-row:last-child {
  border-bottom: none;
}

.sl-row-main {
  flex: 1;
  min-width: 0;
  min-height: 48px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px 10px 16px;
  cursor: pointer;
  user-select: none;
}

.sl-checkbox {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  accent-color: var(--vp-c-brand-1);
  cursor: pointer;
}

.sl-item-name {
  font-size: 16.5px;
  line-height: 1.4;
  color: var(--vp-c-text-1);
  word-break: break-word;
}

.sl-row.done .sl-item-name {
  color: var(--vp-c-text-3);
  text-decoration: line-through;
}

.sl-del-btn {
  width: 44px;
  min-height: 48px;
  flex-shrink: 0;
  font-size: 22px;
  line-height: 1;
  color: var(--vp-c-text-3);
  background: transparent;
  border: none;
  cursor: pointer;
  transition: color 0.15s;
}

.sl-del-btn:hover {
  color: #dc2626;
}

.sl-empty {
  padding: 28px 16px;
  text-align: center;
  font-size: 15px;
  color: var(--vp-c-text-2);
  background-color: var(--vp-c-bg-soft);
  border: 1px dashed var(--vp-c-divider);
  border-radius: 12px;
}

.sl-hint {
  margin: 14px 0 0;
  font-size: 13px;
  color: var(--vp-c-text-3);
}

.sl-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background-color: rgba(15, 23, 42, 0.65);
}

.sl-modal {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 520px;
  max-height: 90vh;
  background-color: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  overflow: hidden;
}

.sl-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid var(--vp-c-divider);
}

.sl-modal-head h3 {
  margin: 0 !important;
  padding: 0 !important;
  border: none !important;
  font-size: 17px !important;
  font-weight: 700;
  color: var(--vp-c-text-1);
}

.sl-modal-close {
  width: 36px;
  height: 36px;
  font-size: 24px;
  line-height: 1;
  color: var(--vp-c-text-2);
  background: transparent;
  border: none;
  cursor: pointer;
}

.sl-modal-tip {
  margin: 0;
  padding: 10px 16px;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--vp-c-text-2);
  background-color: var(--vp-c-bg-soft);
  border-bottom: 1px solid var(--vp-c-divider);
}

.sl-modal-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 12px;
  background-color: #f1f5f9;
}

.sl-preview-img {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 8px;
}

.sl-modal-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid var(--vp-c-divider);
}

.sl-modal-btn {
  min-height: 40px;
  padding: 6px 16px;
  font-size: 14.5px;
  color: var(--vp-c-text-1);
  background-color: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  cursor: pointer;
}

.sl-modal-btn.primary {
  color: var(--vp-c-bg);
  background-color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  font-weight: 600;
}
</style>
