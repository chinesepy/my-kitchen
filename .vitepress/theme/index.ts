import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import RecipeFilter from './components/RecipeFilter.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('RecipeFilter', RecipeFilter)
  }
} satisfies Theme
