import { createContentLoader } from 'vitepress'

export interface RecipeItem {
  url: string
  title: string
  category: string
  equipment: string[]
  ingredients: string[]
  time: number
  kcal: number
  protein: number
  oil: string
  tags: string[]
}

declare const data: RecipeItem[]
export { data }

const CATEGORY_ORDER: Record<string, number> = {
  空气炸锅: 1,
  电压力锅: 2,
  铁锅少油快炒: 3,
  快手汤与免开火: 4
}

export default createContentLoader('recipes/*/*.md', {
  transform(rawData): RecipeItem[] {
    return rawData
      .map(({ url, frontmatter }) => ({
        url,
        title: String(frontmatter.title ?? '未命名菜谱'),
        category: String(frontmatter.category ?? '其他'),
        equipment: Array.isArray(frontmatter.equipment) ? frontmatter.equipment.map(String) : [],
        ingredients: Array.isArray(frontmatter.ingredients) ? frontmatter.ingredients.map(String) : [],
        time: Number(frontmatter.time ?? 0),
        kcal: Number(frontmatter.kcal ?? 0),
        protein: Number(frontmatter.protein ?? 0),
        oil: String(frontmatter.oil ?? '-'),
        tags: Array.isArray(frontmatter.tags) ? frontmatter.tags.map(String) : []
      }))
      .sort((a, b) => {
        const catDiff = (CATEGORY_ORDER[a.category] ?? 99) - (CATEGORY_ORDER[b.category] ?? 99)
        if (catDiff !== 0) return catDiff
        return a.time - b.time
      })
  }
})
