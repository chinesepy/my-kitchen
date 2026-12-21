<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import { data as recipes } from '../../data/recipes.data'

const keyword = ref('')
const selectedCategory = ref('全部')
const selectedEquipment = ref('全部')
const selectedTime = ref('全部')

const categories = computed(() => {
  const unique = Array.from(new Set(recipes.map((r) => r.category)))
  return ['全部', ...unique]
})

const equipments = computed(() => {
  const set = new Set<string>()
  recipes.forEach((r) => r.equipment.forEach((e) => set.add(e)))
  return ['全部', ...Array.from(set)]
})

const timeOptions = [
  { label: '全部', value: '全部' },
  { label: '≤ 10 分钟', value: 'fast' },
  { label: '15–20 分钟', value: 'medium' },
  { label: '30 分钟以上', value: 'long' }
]

const filteredRecipes = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return recipes.filter((r) => {
    if (selectedCategory.value !== '全部' && r.category !== selectedCategory.value) {
      return false
    }
    if (selectedEquipment.value !== '全部' && !r.equipment.includes(selectedEquipment.value)) {
      return false
    }
    if (selectedTime.value === 'fast' && r.time > 10) return false
    if (selectedTime.value === 'medium' && (r.time <= 10 || r.time > 25)) return false
    if (selectedTime.value === 'long' && r.time <= 25) return false

    if (kw) {
      const haystack = [
        r.title,
        r.category,
        ...r.equipment,
        ...r.ingredients,
        ...r.tags
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(kw)
    }
    return true
  })
})

const hasActiveFilter = computed(
  () =>
    keyword.value.trim() !== '' ||
    selectedCategory.value !== '全部' ||
    selectedEquipment.value !== '全部' ||
    selectedTime.value !== '全部'
)

function resetFilters() {
  keyword.value = ''
  selectedCategory.value = '全部'
  selectedEquipment.value = '全部'
  selectedTime.value = '全部'
}
</script>

<template>
  <div class="rf-wrapper">
    <div class="rf-search-row">
      <input
        v-model="keyword"
        type="search"
        class="rf-search"
        placeholder="搜索菜名、食材（如 鸡腿、包菜、鸡蛋）或标签..."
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
      <span class="rf-label">厨具</span>
      <div class="rf-chips">
        <button
          v-for="eq in equipments"
          :key="eq"
          type="button"
          class="rf-chip"
          :class="{ active: selectedEquipment === eq }"
          @click="selectedEquipment = eq"
        >
          {{ eq }}
        </button>
      </div>
    </div>

    <div class="rf-group">
      <span class="rf-label">耗时</span>
      <div class="rf-chips">
        <button
          v-for="opt in timeOptions"
          :key="opt.value"
          type="button"
          class="rf-chip"
          :class="{ active: selectedTime === opt.value }"
          @click="selectedTime = opt.value"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>

    <div class="rf-summary">
      共匹配 <strong>{{ filteredRecipes.length }}</strong> / {{ recipes.length }} 道菜谱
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
          <span><strong>{{ recipe.kcal }}</strong> 千卡</span>
          <span>蛋白 <strong>{{ recipe.protein }}g</strong></span>
          <span>用油 <strong>{{ recipe.oil }}</strong></span>
        </div>

        <div class="rf-meta-row">
          <span
            v-for="item in recipe.ingredients"
            :key="item"
            class="rf-pill"
          >
            {{ item }}
          </span>
        </div>

        <div class="rf-equip">
          {{ recipe.equipment.join(' · ') }}
        </div>
      </a>
    </div>

    <div v-else class="rf-empty">
      没有符合当前筛选条件的菜谱，可点击上方“重置”查看全部。
    </div>
  </div>
</template>

<style scoped>
.rf-wrapper {
  margin-top: 16px;
}

.rf-search-row {
  display: flex;
  gap: 8px;
  margin-bottom: 14px;
}

.rf-search {
  flex: 1;
  min-width: 0;
  min-height: 42px;
  padding: 8px 14px;
  font-size: 15px;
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
  min-height: 42px;
  padding: 0 14px;
  font-size: 14px;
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
  margin-bottom: 12px;
}

.rf-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--vp-c-text-2);
}

.rf-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.rf-chip {
  min-height: 36px;
  padding: 4px 12px;
  font-size: 13px;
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

.rf-summary {
  margin: 14px 0 12px;
  font-size: 13px;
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
  padding: 16px;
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
  font-size: 12px;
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
  font-size: 17px !important;
  line-height: 1.35 !important;
  color: var(--vp-c-text-1);
}

.rf-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 13px;
  color: var(--vp-c-text-2);
  font-variant-numeric: tabular-nums;
}

.rf-metrics strong {
  color: var(--vp-c-text-1);
}

.rf-meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.rf-pill {
  padding: 2px 8px;
  font-size: 12px;
  color: var(--vp-c-text-2);
  background-color: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
}

.rf-equip {
  margin-top: auto;
  padding-top: 4px;
  font-size: 12px;
  color: var(--vp-c-text-3);
}

.rf-empty {
  padding: 28px 16px;
  text-align: center;
  font-size: 14px;
  color: var(--vp-c-text-2);
  background-color: var(--vp-c-bg-soft);
  border: 1px dashed var(--vp-c-divider);
  border-radius: 12px;
}
</style>
