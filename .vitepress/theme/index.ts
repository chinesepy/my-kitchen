import { h } from 'vue'
import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import RecipeFilter from './components/RecipeFilter.vue'
import ShoppingList from './components/ShoppingList.vue'
import RecipeToolbar from './components/RecipeToolbar.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'doc-before': () => h(RecipeToolbar)
    })
  },
  enhanceApp({ app }) {
    app.component('RecipeFilter', RecipeFilter)
    app.component('ShoppingList', ShoppingList)
    app.component('RecipeToolbar', RecipeToolbar)
  }
} satisfies Theme
