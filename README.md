# My Kitchen — 个人化减脂厨房知识库模板

一个面向**日常减脂 / 家庭做饭**的轻量级纯静态厨房知识库，由 **Markdown + VitePress** 驱动，零后端、可免费托管至 GitHub Pages。

灵感来源于 [`Anduin2017/HowToCook`](https://github.com/Anduin2017/HowToCook)，但更聚焦于**沉淀你自己的饮食约束、厨具参数、精确克重与新手避坑指南**，同时内置 AI 协作上下文规范（[`AGENT_CONTEXT.md`](./AGENT_CONTEXT.md)），方便你 Fork 后直接让 AI 助手帮你定制属于自己的菜谱库。

- **在线演示**：https://chinesepy.github.io/my-kitchen/
- **开源协议**：[MIT License](./LICENSE)

---

## 核心功能（精简双模块）

只保留做饭和买菜真正用得上的两个模块，移动端大字号优先：

1. **菜谱查询**（`/recipes/`）
   - 按餐桌角色分为 **肉蛋 / 蔬菜 / 主食 / 汤饮** 4 类，支持多关键词中文全文搜索。
   - 支持按 **热量 / 蛋白 / 脂肪 / 碳水** 升降序排序，方便按当天预算挑菜。
   - **「今晚凑一餐」浮条**：卡片点击 `+ 凑餐`，实时汇总整餐热量与三大营养素，并支持一键把主料加入采购清单。
   - **大字号实操步骤 + 彩色避坑高亮**：保留精确克重、温度、时长与新手易踩坑提示（橙色避坑 / 红色安全红线 / 绿色判熟技巧）。
   - **菜谱顶部工具栏**：一键 **「主料加入采购清单」**（智能去重）与 **「屏幕常亮」**（基于浏览器原生 Wake Lock API）。
2. **在线采购清单**（`/shopping/`）
   - 预置按耐放程度分层的常买项，支持增删、勾选完成、显示进度条、隐藏已买、清空已买与恢复默认。
   - 数据保存在当前设备浏览器 `localStorage`（零后端、零登录）。
   - **导出高清 PNG 图片**：浏览器原生 `<canvas>` 渲染，电脑端自动下载、手机端支持长按保存或系统分享。

---

## Fork 定制你自己的厨房（支持 AI 助手协作）

1. **Fork 本仓库**，在仓库 **Settings → Pages → Build and deployment → Source** 中选择 **GitHub Actions**。
2. **替换你的个人参数**：编辑根目录 [`AGENT_CONTEXT.md`](./AGENT_CONTEXT.md) 的第 3 节（用餐人数、热量/蛋白目标、口味忌口）与第 4 节（你家实际的厨具与量具）。
3. **让 AI 助手帮你维护菜谱**：用任意 AI 编程助手（如 Antigravity、Cursor、Claude Code 等）打开仓库，提示它先阅读 `AGENT_CONTEXT.md` 与 `recipes/_template.md`，即可直接按你的口味和厨具新增、改写或批量替换菜谱。
4. **按需调整默认采购清单**：修改 [`.vitepress/theme/utils/shoppingStorage.ts`](./.vitepress/theme/utils/shoppingStorage.ts) 中的 `PRESET_DATA`。
5. **推送到 `main`**：GitHub Actions（[`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml)）会自动构建并发布到 `https://<你的用户名>.github.io/<仓库名>/`。

> **隐私提示**：如果你不希望在公开仓库中记录个人饮食习惯或体征信息，请先对 `AGENT_CONTEXT.md` 做脱敏处理，或将 Fork 仓库设为 Private 并改用 Cloudflare Pages / Vercel / 内网 NAS 部署。

---

## 本地运行与构建

需要 Node.js 18+（推荐 Node 22+）：

```bash
npm install          # 安装依赖
npm run docs:dev     # 启动本地预览
npm run docs:build   # 构建静态站点（输出至 .vitepress/dist）
```

---

## 目录结构

```text
my-kitchen/
├── .github/workflows/deploy.yml        # GitHub Pages 自动构建部署流程
├── .vitepress/
│   ├── config.mts                      # 站点配置、侧边栏与中文分词本地搜索
│   ├── data/recipes.data.mts           # 菜谱 Frontmatter 构建期加载器
│   └── theme/
│       ├── custom.css                  # 大字号排版、侧边栏层级与避坑高亮样式
│       ├── index.ts                    # 注册全局组件与菜谱顶部工具栏插槽
│       ├── utils/shoppingStorage.ts    # 采购清单预设、本地存储与智能去重逻辑
│       └── components/
│           ├── RecipeFilter.vue        # 分类筛选、营养排序与「今晚凑一餐」浮条
│           ├── RecipeToolbar.vue       # 主料一键入清单与屏幕常亮开关
│           └── ShoppingList.vue        # 在线采购清单与 Canvas 图片导出
├── AGENT_CONTEXT.md                    # 给 AI 协作助手的项目规范与个人约束（Fork 后替换 §3/§4）
├── LICENSE                             # MIT 开源许可证
├── README.md                           # 本文件
├── index.md                            # 站点首页
├── shopping/index.md                   # 在线采购清单页面
├── reference/nutrition-table.md        # 预包装与常用食材精确营养参考表（仅留仓库，不展示在站点）
└── recipes/
    ├── index.md                        # 菜谱筛选与排序页
    ├── _template.md                    # 新增菜谱标准模板
    ├── air-fryer/                      # 空气炸锅相关菜谱（按 URL 目录保留）
    ├── pressure-cooker/                # 电压力锅相关菜谱
    ├── stir-fry/                       # 炒锅相关菜谱
    └── soup-and-fast/                  # 煮汤、蒸煮与免开火菜谱
```

---

## 示例实例基准说明

当前主分支中的菜谱以作者日常两人减脂晚餐为示例（男方晚餐约 550 千卡 / 蛋白 35–40g，女方约 450 千卡；不耐太辣、去鸡皮、默认无醋；使用非不粘铁炒锅、空气炸锅、无屏电压力锅、蒸烤箱、微波炉、电子秤与 1g 小调料勺）。所有克重、温度、时间与分餐表仅供参考，请根据自家食材规格与厨具功率实操微调。

---

## License

本项目采用 [MIT License](./LICENSE) 开源，欢迎 Fork、修改与分享。
