<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { withBase } from 'vitepress'
import { data as recipes } from '../../data/recipes.data'
import { addIngredientsToShoppingList } from '../utils/shoppingStorage'
import { expandTextWithSynonyms } from '../utils/ingredientSynonyms'

type SortField = 'default' | 'kcal' | 'protein' | 'fat' | 'carbs'
type SortDir = 'asc' | 'desc'

const MEAL_STORAGE_KEY = 'my-kitchen-meal-plan-v1'

const keyword = ref('')
const selectedCategory = ref('全部')
const sortBy = ref<SortField>('default')
const sortDir = ref<SortDir>('asc')
const mealUrls = ref<string[]>([])
const mealFeedback = ref('')
let mealHydrated = false

onMounted(() => {
  try {
    const raw = window.sessionStorage.getItem(MEAL_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        const validUrls = new Set(recipes.map((r) => r.url))
        mealUrls.value = parsed.filter((u): u is string => typeof u === 'string' && validUrls.has(u))
      }
    }
  } catch {
    // Ignore sessionStorage errors
  } finally {
    mealHydrated = true
  }
})

watch(
  mealUrls,
  (val) => {
    if (!mealHydrated || typeof window === 'undefined') return
    try {
      window.sessionStorage.setItem(MEAL_STORAGE_KEY, JSON.stringify(val))
    } catch {
      // Ignore sessionStorage errors
    }
  },
  { deep: true }
)

const CATEGORY_LIST = ['肉蛋', '蔬菜', '主食', '汤饮']

const categoryCounts = computed(() => {
  const counts: Record<string, number> = { 全部: recipes.length }
  for (const r of recipes) {
    counts[r.category] = (counts[r.category] ?? 0) + 1
  }
  return counts
})

const categories = computed(() => {
  const existing = new Set(recipes.map((r) => r.category))
  const ordered = CATEGORY_LIST.filter((c) => existing.has(c))
  for (const c of existing) {
    if (!ordered.includes(c)) ordered.push(c)
  }
  return ['全部', ...ordered]
})

function categoryClass(cat: string): string {
  if (cat === '肉蛋') return 'cat-protein'
  if (cat === '蔬菜') return 'cat-veg'
  if (cat === '主食') return 'cat-staple'
  if (cat === '汤饮') return 'cat-soup'
  return ''
}

const sortOptions: Array<{ label: string; value: SortField; defaultDir: SortDir }> = [
  { label: '默认', value: 'default', defaultDir: 'asc' },
  { label: '热量', value: 'kcal', defaultDir: 'asc' },
  { label: '蛋白', value: 'protein', defaultDir: 'desc' },
  { label: '脂肪', value: 'fat', defaultDir: 'asc' },
  { label: '碳水', value: 'carbs', defaultDir: 'asc' }
]

function selectSort(opt: { value: SortField; defaultDir: SortDir }) {
  if (opt.value === 'default') {
    sortBy.value = 'default'
    sortDir.value = 'asc'
    return
  }
  if (sortBy.value === opt.value) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortBy.value = opt.value
    sortDir.value = opt.defaultDir
  }
}

const filteredRecipes = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  const terms = kw ? kw.split(/\s+/).filter(Boolean) : []

  const list = recipes.filter((r) => {
    if (selectedCategory.value !== '全部' && r.category !== selectedCategory.value) {
      return false
    }
    if (terms.length > 0) {
      const haystack = expandTextWithSynonyms(
        [
          r.title,
          r.category,
          ...r.equipment,
          ...r.ingredients,
          ...r.tags
        ].join(' ')
      )
      return terms.every((t) => haystack.includes(t))
    }
    return true
  })

  if (sortBy.value === 'default') {
    return list
  }

  const field = sortBy.value
  const dir = sortDir.value === 'asc' ? 1 : -1
  return [...list].sort((a, b) => (a[field] - b[field]) * dir)
})

const hasActiveFilter = computed(
  () =>
    keyword.value.trim() !== '' ||
    selectedCategory.value !== '全部' ||
    sortBy.value !== 'default'
)

function resetFilters() {
  keyword.value = ''
  selectedCategory.value = '全部'
  sortBy.value = 'default'
  sortDir.value = 'asc'
}

function isInMeal(url: string): boolean {
  return mealUrls.value.includes(url)
}

function toggleMeal(url: string) {
  mealFeedback.value = ''
  if (isInMeal(url)) {
    mealUrls.value = mealUrls.value.filter((u) => u !== url)
  } else {
    mealUrls.value.push(url)
  }
}

function clearMeal() {
  mealUrls.value = []
  mealFeedback.value = ''
}

const plannedRecipes = computed(() =>
  mealUrls.value
    .map((url) => recipes.find((r) => r.url === url))
    .filter((r): r is NonNullable<typeof r> => Boolean(r))
)

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

const mealTotals = computed(() => {
  let kcal = 0
  let protein = 0
  let fat = 0
  let carbs = 0
  for (const r of plannedRecipes.value) {
    kcal += r.kcal
    protein += r.protein
    fat += r.fat
    carbs += r.carbs
  }
  return {
    kcal: Math.round(kcal),
    protein: round1(protein),
    fat: round1(fat),
    carbs: round1(carbs)
  }
})

function addMealToShopping() {
  const allIngredients = plannedRecipes.value.flatMap((r) => r.ingredients)
  if (allIngredients.length === 0) return
  const res = addIngredientsToShoppingList(allIngredients)
  const parts: string[] = []
  if (res.added.length > 0) parts.push(`新增 ${res.added.length} 项`)
  if (res.reactivated.length > 0) parts.push(`重置待买 ${res.reactivated.length} 项`)
  mealFeedback.value =
    parts.length > 0 ? `已加入采购清单（${parts.join('，')}）` : '所需主料均已在清单中'
}
</script>

<template>
  <div class="rf-wrapper" :class="{ 'rf-has-bar': plannedRecipes.length > 0 }">
    <div class="rf-search-row">
      <input
        v-model="keyword"
        type="search"
        class="rf-search"
        placeholder="搜索菜名、食材、厨具或标签（支持空格多词）..."
        aria-label="搜索菜谱"
      />
      <button
        v-if="hasActiveFilter"
        type="button"
        class="rf-reset"
        @click="resetFilters"
      >
        重置
      </button>
    </div>

    <div class="rf-group">
      <span class="rf-label">分类</span>
      <div class="rf-chips">
        <button
          v-for="cat in categories"
          :key="cat"
          type="button"
          class="rf-chip"
          :class="{ active: selectedCategory === cat }"
          @click="selectedCategory = cat"
        >
          {{ cat }}<span class="rf-cat-count">{{ categoryCounts[cat] ?? 0 }}</span>
        </button>
      </div>
    </div>

    <div class="rf-group">
      <span class="rf-label">排序</span>
      <div class="rf-sort-track" role="group" aria-label="按营养排序">
        <button
          v-for="opt in sortOptions"
          :key="opt.value"
          type="button"
          class="rf-sort-tab"
          :class="{ active: sortBy === opt.value }"
          :aria-pressed="sortBy === opt.value"
          @click="selectSort(opt)"
        >
          {{ opt.label }}<span v-if="sortBy === opt.value && opt.value !== 'default'" class="rf-arrow">{{ sortDir === 'asc' ? ' ↑' : ' ↓' }}</span>
        </button>
      </div>
    </div>

    <div class="rf-summary">
      共 <strong>{{ filteredRecipes.length }}</strong> / {{ recipes.length }} 道 · 点右上角「+ 凑餐」可汇总整餐营养
    </div>

    <div v-if="filteredRecipes.length > 0" class="rf-grid">
      <div
        v-for="recipe in filteredRecipes"
        :key="recipe.url"
        class="rf-card"
        :class="{ selected: isInMeal(recipe.url) }"
      >
        <div class="rf-card-head">
          <div class="rf-head-left">
            <span class="rf-category" :class="categoryClass(recipe.category)">{{ recipe.category }}</span>
            <span class="rf-time">{{ recipe.time }} 分钟</span>
          </div>
          <button
            type="button"
            class="rf-plan-btn"
            :class="{ active: isInMeal(recipe.url) }"
            :aria-pressed="isInMeal(recipe.url)"
            @click="toggleMeal(recipe.url)"
          >
            {{ isInMeal(recipe.url) ? '✓ 已选' : '+ 凑餐' }}
          </button>
        </div>

        <a class="rf-card-link" :href="withBase(recipe.url)">
          <h3 class="rf-title">{{ recipe.title }}</h3>

          <div class="rf-metrics">
            <span class="rf-metric-pill" :class="{ 'rf-metric-active': sortBy === 'kcal' }">
              <strong>{{ recipe.kcal }}</strong> 千卡
            </span>
            <span class="rf-metric-pill" :class="{ 'rf-metric-active': sortBy === 'protein' }">
              蛋白 <strong>{{ recipe.protein }}g</strong>
            </span>
            <span class="rf-metric-pill" :class="{ 'rf-metric-active': sortBy === 'fat' }">
              脂肪 <strong>{{ recipe.fat }}g</strong>
            </span>
            <span class="rf-metric-pill" :class="{ 'rf-metric-active': sortBy === 'carbs' }">
              碳水 <strong>{{ recipe.carbs }}g</strong>
            </span>
          </div>

          <div class="rf-equip">
            {{ recipe.ingredients.join(' · ') }}<template v-if="recipe.equipment.length"> ｜ {{ recipe.equipment[0] }}</template>
          </div>
        </a>
      </div>
    </div>

    <div v-else class="rf-empty">
      没有匹配的菜谱，点击上方“重置”查看全部。
    </div>

    <div v-if="plannedRecipes.length > 0" class="rf-meal-bar" role="region" aria-label="今晚凑一餐汇总">
      <div class="rf-meal-inner">
        <div class="rf-meal-chips">
          <span
            v-for="r in plannedRecipes"
            :key="r.url"
            class="rf-meal-chip"
          >
            <span class="rf-meal-chip-text">{{ r.title }}</span>
            <button
              type="button"
              class="rf-meal-chip-del"
              :aria-label="`移除 ${r.title}`"
              @click="toggleMeal(r.url)"
            >
              ×
            </button>
          </span>
        </div>

        <div class="rf-meal-bottom">
          <div class="rf-meal-totals">
            <span class="rf-meal-count">整餐 {{ plannedRecipes.length }} 道（2 人）</span>
            <strong>{{ mealTotals.kcal }} 千卡</strong>
            <span>蛋白 <strong>{{ mealTotals.protein }}g</strong></span>
            <span>脂肪 <strong>{{ mealTotals.fat }}g</strong></span>
            <span>碳水 <strong>{{ mealTotals.carbs }}g</strong></span>
          </div>

          <div class="rf-meal-actions">
            <button
              type="button"
              class="rf-meal-action primary"
              @click="addMealToShopping"
            >
              主料入清单
            </button>
            <button
              type="button"
              class="rf-meal-action"
              @click="clearMeal"
            >
              清空
            </button>
          </div>
        </div>

        <p v-if="mealFeedback" class="rf-meal-feedback">
          {{ mealFeedback }} ·
          <a :href="withBase('/shopping/')" class="rf-meal-link">查看清单 →</a>
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.rf-wrapper {
  margin-top: 14px;
}

.rf-wrapper.rf-has-bar {
  padding-bottom: 156px;
}

.rf-search-row {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.rf-search {
  flex: 1;
  min-width: 0;
  min-height: 44px;
  padding: 8px 14px;
  font-size: 16px;
  color: var(--vp-c-text-1);
  background-color: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  outline: none;
  transition: border-color 0.2s;
}

.rf-search:focus {
  border-color: var(--vp-c-brand-1);
}

.rf-reset {
  min-height: 44px;
  padding: 0 14px;
  font-size: 15px;
  color: var(--vp-c-text-2);
  background-color: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  cursor: pointer;
  white-space: nowrap;
}

.rf-reset:hover {
  color: var(--vp-c-text-1);
  border-color: var(--vp-c-brand-1);
}

.rf-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 10px;
}

.rf-label {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--vp-c-text-2);
}

.rf-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.rf-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 38px;
  padding: 5px 14px;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.2;
  color: var(--vp-c-text-2);
  background-color: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.rf-cat-count {
  font-size: 12px;
  opacity: 0.72;
  font-variant-numeric: tabular-nums;
}

.rf-chip:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.rf-chip.active {
  color: var(--vp-c-bg);
  background-color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  font-weight: 600;
}

.rf-chip.active .rf-cat-count {
  opacity: 0.9;
}

/* Segmented bar for sorting — clearly distinct from category pills */
.rf-sort-track {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  width: fit-content;
  max-width: 100%;
  padding: 4px;
  background-color: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 11px;
}

.rf-sort-tab {
  min-height: 34px;
  padding: 4px 13px;
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.2;
  color: var(--vp-c-text-2);
  background-color: transparent;
  border: 1px solid transparent;
  border-radius: 7px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.rf-sort-tab:hover {
  color: var(--vp-c-text-1);
}

.rf-sort-tab.active {
  color: var(--vp-c-brand-1);
  background-color: var(--vp-c-bg);
  border-color: var(--vp-c-brand-1);
  font-weight: 700;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.rf-arrow {
  font-weight: 700;
}

.rf-summary {
  margin: 12px 0;
  font-size: 13.5px;
  color: var(--vp-c-text-2);
}

.rf-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

@media (min-width: 640px) {
  .rf-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.rf-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 18px 16px;
  background-color: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  transition: border-color 0.2s, transform 0.15s;
}

.rf-card:hover {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.06);
  transform: translateY(-1px);
}

.rf-card.selected {
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 0 0 1.5px var(--vp-c-brand-1);
}

.rf-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
}

.rf-head-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.rf-category {
  padding: 2px 9px;
  border-radius: 6px;
  font-weight: 700;
  color: var(--vp-c-brand-1);
  background-color: var(--vp-c-brand-soft);
  white-space: nowrap;
}

.rf-category.cat-protein {
  color: #c2410c;
  background-color: rgba(234, 88, 12, 0.12);
}

.rf-category.cat-veg {
  color: #047857;
  background-color: rgba(16, 185, 129, 0.14);
}

.rf-category.cat-staple {
  color: #b45309;
  background-color: rgba(245, 158, 11, 0.14);
}

.rf-category.cat-soup {
  color: #0369a1;
  background-color: rgba(14, 165, 233, 0.13);
}

:global(.dark) .rf-category.cat-protein {
  color: #fdba74;
  background-color: rgba(251, 146, 60, 0.18);
}

:global(.dark) .rf-category.cat-veg {
  color: #6ee7b7;
  background-color: rgba(52, 211, 153, 0.18);
}

:global(.dark) .rf-category.cat-staple {
  color: #fcd34d;
  background-color: rgba(251, 191, 36, 0.18);
}

:global(.dark) .rf-category.cat-soup {
  color: #7dd3fc;
  background-color: rgba(56, 189, 248, 0.18);
}

.rf-time {
  color: var(--vp-c-text-2);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.rf-plan-btn {
  min-height: 30px;
  padding: 2px 10px;
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.2;
  color: var(--vp-c-text-2);
  background-color: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s ease;
}

.rf-plan-btn:hover {
  color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
}

.rf-plan-btn.active {
  color: var(--vp-c-bg);
  background-color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
}

.rf-card-link {
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: inherit;
  text-decoration: none !important;
}

.rf-title {
  margin: 0 !important;
  padding: 0 !important;
  border: none !important;
  font-size: 18px !important;
  font-weight: 700 !important;
  line-height: 1.35 !important;
  color: var(--vp-c-text-1);
}

.rf-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 13.5px;
  color: var(--vp-c-text-2);
  font-variant-numeric: tabular-nums;
}

.rf-metric-pill {
  padding: 2px 8px;
  border-radius: 6px;
  background-color: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
}

.rf-metrics strong {
  color: var(--vp-c-text-1);
}

.rf-metric-active {
  border-color: var(--vp-c-brand-1);
  background-color: var(--vp-c-brand-soft);
}

.rf-metric-active,
.rf-metric-active strong {
  color: var(--vp-c-brand-1) !important;
}

.rf-equip {
  font-size: 13px;
  color: var(--vp-c-text-3);
}

.rf-empty {
  padding: 28px 16px;
  text-align: center;
  font-size: 15px;
  color: var(--vp-c-text-2);
  background-color: var(--vp-c-bg-soft);
  border: 1px dashed var(--vp-c-divider);
  border-radius: 12px;
}

/* Floating meal planner summary bar */
.rf-meal-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 60;
  padding: 10px 14px calc(10px + env(safe-area-inset-bottom));
  background-color: color-mix(in srgb, var(--vp-c-bg) 90%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-top: 1px solid var(--vp-c-divider);
  box-shadow: 0 -6px 24px rgba(0, 0, 0, 0.12);
}

.rf-meal-inner {
  max-width: 960px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.rf-meal-chips {
  display: flex;
  flex-wrap: nowrap;
  gap: 6px;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  padding-bottom: 2px;
}

.rf-meal-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px 2px 10px;
  font-size: 12.5px;
  color: var(--vp-c-brand-1);
  background-color: var(--vp-c-brand-soft);
  border-radius: 999px;
  white-space: nowrap;
  flex-shrink: 0;
}

.rf-meal-chip-del {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  font-size: 14px;
  line-height: 1;
  color: var(--vp-c-brand-1);
  background: transparent;
  border: none;
  cursor: pointer;
}

.rf-meal-bottom {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
}

.rf-meal-totals {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 10px;
  font-size: 13.5px;
  color: var(--vp-c-text-2);
  font-variant-numeric: tabular-nums;
}

.rf-meal-totals strong {
  color: var(--vp-c-text-1);
}

.rf-meal-count {
  font-weight: 600;
  color: var(--vp-c-brand-1);
}

.rf-meal-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

.rf-meal-action {
  min-height: 36px;
  padding: 4px 12px;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--vp-c-text-2);
  background-color: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  cursor: pointer;
  white-space: nowrap;
}

.rf-meal-action.primary {
  color: var(--vp-c-bg);
  background-color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
}

.rf-meal-feedback {
  margin: 0;
  font-size: 12.5px;
  color: var(--vp-c-text-2);
}

.rf-meal-link {
  color: var(--vp-c-brand-1);
  font-weight: 600;
  text-decoration: none;
}

@media (min-width: 960px) {
  .rf-meal-bar {
    left: var(--vp-sidebar-width, 0px);
  }
}
</style>
