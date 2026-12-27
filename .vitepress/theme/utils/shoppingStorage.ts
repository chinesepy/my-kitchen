import { canonicalizeIngredient } from './ingredientSynonyms'

export interface ShoppingItem {
  id: string
  category: string
  name: string
  done: boolean
}

export const STORAGE_KEY = 'my-kitchen-shopping-v2'

export const CATEGORIES = [
  '蛋白',
  '绿叶菜（前半周）',
  '耐放菜（后半周）',
  '主食与乳品水果',
  '葱姜蒜与调料'
] as const

export type CategoryName = (typeof CATEGORIES)[number]

export const PRESET_DATA: Record<CategoryName, string[]> = {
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

export function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function createDefaultItems(): ShoppingItem[] {
  const list: ShoppingItem[] = []
  for (const category of CATEGORIES) {
    for (const name of PRESET_DATA[category]) {
      list.push({ id: makeId(), category, name, done: false })
    }
  }
  return list
}

export function loadShoppingItems(): ShoppingItem[] {
  if (typeof window === 'undefined') return createDefaultItems()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDefaultItems()
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return createDefaultItems()
    return parsed.filter(
      (entry): entry is ShoppingItem =>
        Boolean(entry) &&
        typeof entry.id === 'string' &&
        typeof entry.category === 'string' &&
        typeof entry.name === 'string' &&
        typeof entry.done === 'boolean'
    )
  } catch {
    return createDefaultItems()
  }
}

export function saveShoppingItems(items: ShoppingItem[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  } catch {
    // Ignore storage quota errors
  }
}

export function guessShoppingCategory(rawName: string): CategoryName {
  const name = canonicalizeIngredient(rawName.trim())
  if (/盐酥鸡|鸡|肉|虾|鱼|排骨|牛|肥牛|蛋|豆腐|豆干|肠/.test(name)) return '蛋白'
  if (/生菜|油麦菜|青菜|菠菜|娃娃菜/.test(name)) return '绿叶菜（前半周）'
  if (/花菜|包菜|白菜|西兰花|彩椒|番茄|洋葱|蒜苗|香菇|菌菇|萝卜|西葫芦/.test(name)) {
    return '耐放菜（后半周）'
  }
  if (/玉米|南瓜|红薯|土豆|宽面|挂面|白吉馍|水饺|大米|吐司|牛奶|酸奶|苹果|橙子|圣女果/.test(name)) {
    return '主食与乳品水果'
  }
  if (/大葱|小葱|生姜|大蒜|生抽|蚝油|料酒|食用油|淀粉|盐|白糖|红糖|味精|胡椒|辣子/.test(name)) {
    return '葱姜蒜与调料'
  }
  return '耐放菜（后半周）'
}

function splitSegments(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[/／（）()、，,]/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function normalizeIngredient(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/^(去皮|去骨|鲜|熟|老|冷|冷冻|熟胚|大|小)/, '')
}

function matchesExistingItem(existingName: string, incomingName: string): boolean {
  const a = canonicalizeIngredient(existingName.trim())
  const b = canonicalizeIngredient(incomingName.trim())
  if (a === b) return true

  const segs = splitSegments(a)
  const normB = normalizeIngredient(b)

  for (const seg of segs) {
    if (seg === b) return true
    if (b.length >= 2 && seg.includes(b)) return true
    if (seg.length >= 2 && b.includes(seg)) return true
    if (normB.length >= 2 && seg.includes(normB)) return true
  }
  return false
}

export interface AddIngredientsResult {
  added: string[]
  reactivated: string[]
  existing: string[]
}

export function addIngredientsToShoppingList(names: string[]): AddIngredientsResult {
  const items = loadShoppingItems()
  const result: AddIngredientsResult = {
    added: [],
    reactivated: [],
    existing: []
  }
  const seenIncoming = new Set<string>()

  for (const raw of names) {
    const clean = raw.trim()
    if (!clean) continue
    const key = clean.toLowerCase()
    if (seenIncoming.has(key)) continue
    seenIncoming.add(key)

    const matched = items.find((item) => matchesExistingItem(item.name, clean))
    if (matched) {
      if (matched.done) {
        matched.done = false
        result.reactivated.push(matched.name)
      } else {
        result.existing.push(matched.name)
      }
    } else {
      items.push({
        id: makeId(),
        category: guessShoppingCategory(clean),
        name: clean,
        done: false
      })
      result.added.push(clean)
    }
  }

  if (result.added.length > 0 || result.reactivated.length > 0) {
    saveShoppingItems(items)
  }

  return result
}
