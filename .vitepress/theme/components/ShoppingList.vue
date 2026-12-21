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
      </div>
    </div>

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
</style>
