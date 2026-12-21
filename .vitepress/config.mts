import { defineConfig } from 'vitepress'

export default defineConfig({
  lang: 'zh-CN',
  title: 'My Kitchen',
  description: '两人日常减脂厨房知识库 — 已验证低油菜谱、营养表与采购母版',
  base: process.env.VITEPRESS_BASE || '/',
  srcExclude: ['AGENT_CONTEXT.md', 'README.md', 'recipes/_template.md'],
  lastUpdated: false,
  cleanUrls: false,
  head: [
    ['meta', { name: 'viewport', content: 'width=device-width, initial-scale=1.0, viewport-fit=cover' }],
    ['meta', { name: 'theme-color', content: '#10b981' }]
  ],
  themeConfig: {
    siteTitle: 'My Kitchen',
    search: {
      provider: 'local',
      options: {
        translations: {
          button: {
            buttonText: '搜索菜谱与食材',
            buttonAriaLabel: '搜索菜谱与食材'
          },
          modal: {
            noResultsText: '未找到相关内容',
            resetButtonTitle: '清除条件',
            footer: {
              selectText: '选择',
              navigateText: '切换',
              closeText: '关闭'
            }
          }
        }
      }
    },
    nav: [
      { text: '首页', link: '/' },
      { text: '菜谱筛选', link: '/recipes/' },
      { text: '采购母版', link: '/shopping/base-checklist' },
      { text: '营养表', link: '/reference/nutrition-table' },
      { text: '厨具与搭配', link: '/reference/equipment-sop' }
    ],
    sidebar: [
      {
        text: '菜谱库',
        items: [
          { text: '菜谱总览与筛选', link: '/recipes/' },
          {
            text: '空气炸锅',
            collapsed: false,
            items: [
              { text: '双拼烤鸡', link: '/recipes/air-fryer/roast-chicken-combo' },
              { text: '滤油版盐酥鸡', link: '/recipes/air-fryer/air-fryer-popcorn-chicken' }
            ]
          },
          {
            text: '电压力锅',
            collapsed: false,
            items: [
              { text: '零油玉米排骨汤', link: '/recipes/pressure-cooker/corn-pork-rib-soup' }
            ]
          },
          {
            text: '铁锅少油快炒',
            collapsed: false,
            items: [
              { text: '焦香小炒有机花菜', link: '/recipes/stir-fry/crispy-organic-cauliflower' },
              { text: '焯水肥牛炒包菜彩椒', link: '/recipes/stir-fry/beef-cabbage-bell-pepper' },
              { text: '水油焖炒洋葱包菜', link: '/recipes/stir-fry/onion-cabbage-stir-fry' }
            ]
          },
          {
            text: '快手汤与免开火',
            collapsed: false,
            items: [
              { text: '零油番茄卧蛋汤', link: '/recipes/soup-and-fast/tomato-poached-egg-soup' },
              { text: '清汤青菜卧蛋汤', link: '/recipes/soup-and-fast/greens-poached-egg-soup' },
              { text: '熟鸡胸肉手撕吃法', link: '/recipes/soup-and-fast/shredded-chicken-breast' }
            ]
          }
        ]
      },
      {
        text: '采购与参考',
        items: [
          { text: '定期采购母版', link: '/shopping/base-checklist' },
          { text: '常用食材营养表', link: '/reference/nutrition-table' },
          { text: '厨具与解冻 SOP', link: '/reference/equipment-sop' },
          { text: '晚餐搭配组合', link: '/reference/meal-combos' }
        ]
      }
    ],
    outline: {
      level: [2, 3],
      label: '本页目录'
    },
    docFooter: {
      prev: '上一篇',
      next: '下一篇'
    },
    returnToTopLabel: '回到顶部',
    sidebarMenuLabel: '菜单',
    darkModeSwitchLabel: '深色模式',
    lightModeSwitchTitle: '切换浅色模式',
    darkModeSwitchTitle: '切换深色模式'
  }
})
