/**
 * Common Chinese ingredient synonym groups.
 * The first item in each group is the canonical name used for normalization.
 */
export const SYNONYM_GROUPS: readonly (readonly string[])[] = [
  ['圣女果', '小西红柿', '小番茄', '千禧果'],
  ['番茄', '西红柿'],
  ['土豆', '马铃薯', '洋芋'],
  ['包菜', '卷心菜', '圆白菜', '莲花白', '甘蓝'],
  ['西兰花', '绿花菜', '青花菜'],
  ['花菜', '花椰菜', '松花菜', '菜花'],
  ['红薯', '地瓜', '番薯', '白薯'],
  ['南瓜', '窝瓜'],
  ['彩椒', '灯笼椒', '甜椒', '菜椒'],
  ['青菜', '上海青', '小油菜', '油菜'],
  ['白菜', '黄芽白'],
  ['洋葱', '圆葱', '葱头'],
  ['蒜苗', '红头青蒜', '青蒜'],
  ['水饺', '饺子'],
  ['玉米', '包谷', '棒子'],
  ['西葫芦', '角瓜', '茭瓜'],
  ['生抽', '酱油']
]

const ALIAS_PAIRS: ReadonlyArray<readonly [string, string]> = SYNONYM_GROUPS.flatMap(
  (group) => {
    const canonical = group[0]
    return group.slice(1).map((alias) => [alias, canonical] as const)
  }
).sort((a, b) => b[0].length - a[0].length)

/**
 * Replaces known ingredient aliases with their canonical name.
 * Longer aliases are replaced first to avoid partial substring clashes.
 */
export function canonicalizeIngredient(text: string): string {
  let out = text.toLowerCase()
  for (const [alias, canonical] of ALIAS_PAIRS) {
    if (out.includes(alias)) {
      out = out.split(alias).join(canonical)
    }
  }
  return out
}

/**
 * Appends synonym siblings for any ingredient group present in `text`.
 * Enables partial and alias queries (e.g. "马铃" matching "土豆").
 */
export function expandTextWithSynonyms(text: string): string {
  const lower = text.toLowerCase()
  const canonical = canonicalizeIngredient(lower)
  const extras: string[] = []
  for (const group of SYNONYM_GROUPS) {
    const key = group[0]
    if (canonical.includes(key)) {
      for (const word of group) {
        if (!lower.includes(word)) extras.push(word)
      }
    }
  }
  return extras.length > 0 ? `${lower} ${extras.join(' ')}` : lower
}
