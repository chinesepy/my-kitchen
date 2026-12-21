import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import RecipeFilter from './components/RecipeFilter.vue'
import ShoppingList from './components/ShoppingList.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('RecipeFilter', RecipeFilter)
    app.component('ShoppingList', ShoppingList)
  }
} satisfies Theme
