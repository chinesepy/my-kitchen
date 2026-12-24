<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useData, withBase } from 'vitepress'
import { addIngredientsToShoppingList } from '../utils/shoppingStorage'

const { frontmatter, page } = useData()

const recipeIngredients = computed(() =>
  Array.isArray(frontmatter.value?.ingredients)
    ? frontmatter.value.ingredients.map(String).filter(Boolean)
    : []
)

const feedback = ref('')
const wakeSupported = ref(false)
const wakeActive = ref(false)
const wakeError = ref('')
let wakeSentinel: { release: () => Promise<void>; addEventListener: (event: string, cb: () => void) => void } | null = null
let wantWakeLock = false

function clearFeedback() {
  feedback.value = ''
}

function handleAddIngredients() {
  if (recipeIngredients.value.length === 0) return
  const res = addIngredientsToShoppingList(recipeIngredients.value)
  const parts: string[] = []
  if (res.added.length > 0) {
    parts.push(`已新增 ${res.added.length} 项（${res.added.join('、')}）`)
  }
  if (res.reactivated.length > 0) {
    parts.push(`已重置为待买 ${res.reactivated.length} 项（${res.reactivated.join('、')}）`)
  }
  if (parts.length === 0) {
    feedback.value = '主料均已在采购清单中'
  } else {
    feedback.value = parts.join('；')
  }
}

async function acquireWakeLock() {
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
    wakeSupported.value = false
    wakeError.value = '当前浏览器不支持屏幕常亮'
    return
  }
  try {
    const wl = await (navigator as Navigator & {
      wakeLock: { request: (type: 'screen') => Promise<typeof wakeSentinel> }
    }).wakeLock.request('screen')
    wakeSentinel = wl
    wakeActive.value = true
    wakeError.value = ''
    wakeSentinel?.addEventListener('release', () => {
      wakeActive.value = false
      wakeSentinel = null
    })
  } catch {
    wakeActive.value = false
    wantWakeLock = false
    wakeError.value = '未能开启常亮（可能受低电量模式限制）'
  }
}

async function releaseWakeLock() {
  wantWakeLock = false
  wakeError.value = ''
  if (wakeSentinel) {
    try {
      await wakeSentinel.release()
    } catch {
      // Ignore release errors
    } finally {
      wakeSentinel = null
      wakeActive.value = false
    }
  } else {
    wakeActive.value = false
  }
}

async function toggleWakeLock() {
  if (wakeActive.value || wantWakeLock) {
    await releaseWakeLock()
  } else {
    wantWakeLock = true
    await acquireWakeLock()
  }
}

function handleVisibilityChange() {
  if (
    typeof document !== 'undefined' &&
    document.visibilityState === 'visible' &&
    wantWakeLock &&
    !wakeActive.value
  ) {
    acquireWakeLock()
  }
}

onMounted(() => {
  wakeSupported.value = typeof navigator !== 'undefined' && 'wakeLock' in navigator
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange)
  }
})

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  }
  releaseWakeLock()
})

watch(
  () => page.value.relativePath,
  () => {
    clearFeedback()
  }
)
</script>

<template>
  <div v-if="recipeIngredients.length > 0" class="rt-wrapper">
    <div class="rt-bar">
      <button
        type="button"
        class="rt-btn rt-btn-primary"
        @click="handleAddIngredients"
      >
        + 主料加入采购清单
      </button>

      <button
        type="button"
        class="rt-btn"
        :class="{ active: wakeActive }"
        :disabled="!wakeSupported"
        :title="wakeSupported ? '防止做饭时手机自动熄屏' : '当前浏览器不支持屏幕常亮'"
        @click="toggleWakeLock"
      >
        {{ wakeActive ? '☀ 常亮已开启' : '屏幕常亮' }}
      </button>
    </div>

    <p v-if="feedback" class="rt-feedback">
      {{ feedback }} ·
      <a :href="withBase('/shopping/')" class="rt-link">查看清单 →</a>
    </p>
    <p v-if="wakeError" class="rt-error">{{ wakeError }}</p>
  </div>
</template>

<style scoped>
.rt-wrapper {
  margin-bottom: 18px;
}

.rt-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.rt-btn {
  min-height: 38px;
  padding: 6px 14px;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.2;
  color: var(--vp-c-text-1);
  background-color: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 9px;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s, background-color 0.15s;
}

.rt-btn:hover:not(:disabled) {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

.rt-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.rt-btn-primary {
  color: var(--vp-c-brand-1);
  background-color: var(--vp-c-brand-soft);
  border-color: transparent;
}

.rt-btn-primary:hover:not(:disabled) {
  border-color: var(--vp-c-brand-1);
}

.rt-btn.active {
  color: var(--vp-c-bg);
  background-color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
}

.rt-feedback {
  margin: 8px 0 0;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--vp-c-text-2);
}

.rt-link {
  color: var(--vp-c-brand-1);
  font-weight: 600;
  text-decoration: none;
}

.rt-link:hover {
  text-decoration: underline;
}

.rt-error {
  margin: 6px 0 0;
  font-size: 13px;
  color: #dc2626;
}
</style>
