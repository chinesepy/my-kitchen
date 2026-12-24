<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import { data as recipes } from '../../data/recipes.data'

type SortField = 'default' | 'kcal' | 'protein' | 'fat' | 'carbs'
type SortDir = 'asc' | 'desc'

const keyword = ref('')
const selectedCategory = ref('全部')
const sortBy = ref<SortField>('default')
const sortDir = ref<SortDir>('asc')

const CATEGORY_LIST = ['肉蛋', '蔬菜', '主食', '汤饮']

const categories = computed(() => {
  const existing = new Set(recipes.map((r) => r.category))
  const ordered = CATEGORY_LIST.filter((c) => existing.has(c))
  for (const c of existing) {
    if (!ordered.includes(c)) ordered.push(c)
  }
  return ['全部', ...ordered]
})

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
      const haystack = [
        r.title,
        r.category,
        ...r.equipment,
        ...r.ingredients,
        ...r.tags
      ]
        .join(' ')
        .toLowerCase()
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
</script>

<template>
  <div class="rf-wrapper">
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
          {{ cat }}
        </button>
      </div>
    </div>

    <div class="rf-group">
      <span class="rf-label">排序</span>
      <div class="rf-chips">
        <button
          v-for="opt in sortOptions"
          :key="opt.value"
          type="button"
          class="rf-chip"
          :class="{ active: sortBy === opt.value }"
          @click="selectSort(opt)"
        >
          {{ opt.label }}<span v-if="sortBy === opt.value && opt.value !== 'default'" class="rf-arrow">{{ sortDir === 'asc' ? ' ↑' : ' ↓' }}</span>
        </button>
      </div>
    </div>

    <div class="rf-summary">
      共 <strong>{{ filteredRecipes.length }}</strong> / {{ recipes.length }} 道 · 数值为整份估算（再点排序项切换升/降序）
    </div>

    <div v-if="filteredRecipes.length > 0" class="rf-grid">
      <a
        v-for="recipe in filteredRecipes"
        :key="recipe.url"
        class="rf-card"
        :href="withBase(recipe.url)"
      >
        <div class="rf-card-head">
          <span class="rf-category">{{ recipe.category }}</span>
          <span class="rf-time">{{ recipe.time }} 分钟</span>
        </div>

        <h3 class="rf-title">{{ recipe.title }}</h3>

        <div class="rf-metrics">
          <span :class="{ 'rf-metric-active': sortBy === 'kcal' }">
            <strong>{{ recipe.kcal }}</strong> 千卡
          </span>
          <span :class="{ 'rf-metric-active': sortBy === 'protein' }">
            蛋白 <strong>{{ recipe.protein }}g</strong>
          </span>
          <span :class="{ 'rf-metric-active': sortBy === 'fat' }">
            脂肪 <strong>{{ recipe.fat }}g</strong>
          </span>
          <span :class="{ 'rf-metric-active': sortBy === 'carbs' }">
            碳水 <strong>{{ recipe.carbs }}g</strong>
          </span>
        </div>

        <div class="rf-equip">
          {{ recipe.ingredients.join(' · ') }}<template v-if="recipe.equipment.length"> ｜ {{ recipe.equipment[0] }}</template>
        </div>
      </a>
    </div>

    <div v-else class="rf-empty">
      没有匹配的菜谱，点击上方“重置”查看全部。
    </div>
  </div>
</template>

<style scoped>
.rf-wrapper {
  margin-top: 14px;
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
  min-height: 38px;
  padding: 5px 13px;
  font-size: 14px;
  line-height: 1.2;
  color: var(--vp-c-text-2);
  background-color: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.15s ease;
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
  padding: 16px 18px;
  color: inherit;
  text-decoration: none !important;
  background-color: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  transition: border-color 0.2s, transform 0.15s;
}

.rf-card:hover {
  border-color: var(--vp-c-brand-1);
  transform: translateY(-1px);
}

.rf-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
}

.rf-category {
  padding: 2px 8px;
  border-radius: 6px;
  font-weight: 600;
  color: var(--vp-c-brand-1);
  background-color: var(--vp-c-brand-soft);
}

.rf-time {
  color: var(--vp-c-text-2);
  font-variant-numeric: tabular-nums;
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
  gap: 8px 12px;
  font-size: 14px;
  color: var(--vp-c-text-2);
  font-variant-numeric: tabular-nums;
}

.rf-metrics strong {
  color: var(--vp-c-text-1);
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
</style>
