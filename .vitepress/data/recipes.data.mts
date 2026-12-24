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
  fat: number
  carbs: number
  oil: string
  tags: string[]
}

declare const data: RecipeItem[]
export { data }

const CATEGORY_ORDER: Record<string, number> = {
  肉蛋: 1,
  蔬菜: 2,
  主食: 3,
  汤饮: 4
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
        fat: Number(frontmatter.fat ?? 0),
        carbs: Number(frontmatter.carbs ?? 0),
        oil: String(frontmatter.oil ?? '-'),
        tags: Array.isArray(frontmatter.tags) ? frontmatter.tags.map(String) : []
      }))
      .sort((a, b) => {
        const catDiff = (CATEGORY_ORDER[a.category] ?? 99) - (CATEGORY_ORDER[b.category] ?? 99)
        if (catDiff !== 0) return catDiff
        return a.kcal - b.kcal
      })
  }
})
