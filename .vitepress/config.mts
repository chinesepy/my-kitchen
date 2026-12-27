import { defineConfig } from 'vitepress'

export default defineConfig({
  lang: 'zh-CN',
  title: 'My Kitchen',
  description: '简洁查菜谱，在线编采购清单。',
  base: process.env.VITEPRESS_BASE || '/',
  srcExclude: ['AGENT_CONTEXT.md', 'README.md', 'recipes/_template.md', 'reference/**'],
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
        miniSearch: {
          options: {
            tokenize: (text: string) => {
              let normalized = text.toLowerCase()
              const aliases: [string, string][] = [
                ['小西红柿', '圣女果'],
                ['小番茄', '圣女果'],
                ['千禧果', '圣女果'],
                ['西红柿', '番茄'],
                ['马铃薯', '土豆'],
                ['洋芋', '土豆'],
                ['卷心菜', '包菜'],
                ['圆白菜', '包菜'],
                ['莲花白', '包菜'],
                ['甘蓝', '包菜'],
                ['绿花菜', '西兰花'],
                ['青花菜', '西兰花'],
                ['花椰菜', '花菜'],
                ['松花菜', '花菜'],
                ['菜花', '花菜'],
                ['地瓜', '红薯'],
                ['番薯', '红薯'],
                ['白薯', '红薯'],
                ['窝瓜', '南瓜'],
                ['灯笼椒', '彩椒'],
                ['甜椒', '彩椒'],
                ['菜椒', '彩椒'],
                ['上海青', '青菜'],
                ['小油菜', '青菜'],
                ['油菜', '青菜'],
                ['黄芽白', '白菜'],
                ['圆葱', '洋葱'],
                ['葱头', '洋葱'],
                ['红头青蒜', '蒜苗'],
                ['青蒜', '蒜苗'],
                ['饺子', '水饺'],
                ['包谷', '玉米'],
                ['棒子', '玉米'],
                ['角瓜', '西葫芦'],
                ['茭瓜', '西葫芦'],
                ['酱油', '生抽']
              ]
              for (const [alias, canonical] of aliases) {
                if (normalized.includes(alias)) {
                  normalized = normalized.split(alias).join(canonical)
                }
              }
              const tokens: string[] = []
              const matches = normalized.match(/[\u4e00-\u9fff]+|[a-z0-9]+/g)
              if (!matches) return tokens
              for (const seg of matches) {
                if (/^[\u4e00-\u9fff]+$/.test(seg)) {
                  for (let i = 0; i < seg.length; i++) {
                    tokens.push(seg[i])
                    if (i + 1 < seg.length) {
                      tokens.push(seg.slice(i, i + 2))
                    }
                  }
                } else {
                  tokens.push(seg)
                }
              }
              return tokens
            }
          },
          searchOptions: {
            combineWith: 'AND',
            fuzzy: false,
            prefix: true,
            boost: { title: 4, text: 2, titles: 1 }
          }
        },
        translations: {
          button: {
            buttonText: '搜索菜谱',
            buttonAriaLabel: '搜索菜谱'
          },
          modal: {
            noResultsText: '未找到相关菜谱',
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
      { text: '菜谱', link: '/recipes/' },
      { text: '采购清单', link: '/shopping/' }
    ],
    sidebar: [
      {
        text: '菜谱',
        items: [
          { text: '菜谱筛选', link: '/recipes/' },
          {
            text: '肉蛋',
            collapsed: false,
            items: [
              { text: '手撕水煮鸡胸肉', link: '/recipes/soup-and-fast/shredded-chicken-breast' },
              { text: '白灼基围虾', link: '/recipes/soup-and-fast/poached-shrimp' },
              { text: '烤奥尔良鸡翅', link: '/recipes/air-fryer/orleans-chicken-wings' },
              { text: '少油番茄炒蛋', link: '/recipes/stir-fry/tomato-scrambled-eggs' },
              { text: '烤鸡腿肉', link: '/recipes/air-fryer/roast-chicken-thigh' },
              { text: '5 分钟嫩滑牛奶炒蛋', link: '/recipes/stir-fry/milk-scrambled-eggs' },
              { text: '滤油版盐酥鸡', link: '/recipes/air-fryer/air-fryer-popcorn-chicken' },
              { text: '焯水肥牛炒包菜彩椒', link: '/recipes/stir-fry/beef-cabbage-bell-pepper' },
              { text: '低油香菇滑鸡丁', link: '/recipes/stir-fry/mushroom-chicken-dices' }
            ]
          },
          {
            text: '蔬菜',
            collapsed: false,
            items: [
              { text: '通用白灼快烫青菜', link: '/recipes/soup-and-fast/blanched-greens' },
              { text: '水油焖炒洋葱包菜', link: '/recipes/stir-fry/onion-cabbage-stir-fry' },
              { text: '焦香小炒有机花菜', link: '/recipes/stir-fry/crispy-organic-cauliflower' }
            ]
          },
          {
            text: '主食',
            collapsed: false,
            items: [
              { text: '零油蒸粗粮与白吉馍复热', link: '/recipes/soup-and-fast/steamed-staples-and-reheat' },
              { text: '煮速冻水饺', link: '/recipes/soup-and-fast/boiled-frozen-dumplings' },
              { text: '少油番茄牛腩配宽面', link: '/recipes/pressure-cooker/tomato-beef-brisket-noodles' },
              { text: '蒜苗肉丁炒白吉馍（炒馍花）', link: '/recipes/stir-fry/stir-fried-baijimo' }
            ]
          },
          {
            text: '汤饮',
            collapsed: false,
            items: [
              { text: '红糖姜茶（祛寒）', link: '/recipes/soup-and-fast/ginger-tea' },
              { text: '清汤青菜卧蛋汤', link: '/recipes/soup-and-fast/greens-poached-egg-soup' },
              { text: '零油番茄卧蛋汤', link: '/recipes/soup-and-fast/tomato-poached-egg-soup' },
              { text: '白菜豆腐虾滑汤', link: '/recipes/soup-and-fast/cabbage-tofu-shrimp-soup' },
              { text: '零油玉米排骨汤', link: '/recipes/pressure-cooker/corn-pork-rib-soup' }
            ]
          }
        ]
      },
      {
        text: '采购清单',
        items: [
          { text: '在线采购清单', link: '/shopping/' }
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
