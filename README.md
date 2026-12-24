# 个人减脂厨房知识库 (My Kitchen)

本项目用于沉淀日常两人减脂餐的**已验证菜谱、精确食材营养表、定期采购母版**及**厨具防踩坑规范**。

> 如果你是通过 AI 编程助手（如 Antigravity）打开本项目，请先阅读根目录下的 [`AGENT_CONTEXT.md`](./AGENT_CONTEXT.md) 以获取完整的饮食约束、硬件条件与开发规范。

---

## 目录结构

```text
my-kitchen-v1/
├── .github/workflows/deploy.yml        # GitHub Pages 自动构建部署流程
├── .vitepress/                         # 轻量移动端优先静态站配置与筛选组件
├── AGENT_CONTEXT.md                    # 给 Antigravity / AI 助手的项目意图与硬约束说明（已脱敏）
├── README.md                           # 本文件：营养基准、厨具原则与导航
├── index.md                            # 静态站首页
├── shopping/
│   └── index.md                        # 在线采购清单页面（浏览器本地保存，支持增删与勾选）
├── reference/
│   └── nutrition-table.md              # 预包装食品与常用食材精确营养表（仅留仓库，不展示在站点）
└── recipes/
    ├── index.md                        # 菜谱筛选页（按分类 / 耗时 / 关键词）
    ├── _template.md                    # 新增菜谱标准 Markdown 模板
    ├── air-fryer/                      # 空气炸锅菜谱
    │   ├── roast-chicken-thigh.md      # 烤鸡腿肉（去皮蒜香零油）
    │   ├── orleans-chicken-wings.md    # 烤奥尔良鸡翅（免解冻去皮）
    │   └── air-fryer-popcorn-chicken.md# 滤油版正大盐酥鸡（速冻生制品）
    ├── pressure-cooker/                # 电压力锅菜谱
    │   ├── corn-pork-rib-soup.md       # 零油玉米排骨汤（含苏泊尔无屏机安全泄压 SOP）
    │   └── tomato-beef-brisket-noodles.md # 少油番茄牛腩配宽面（电压力锅撇油版）
    ├── stir-fry/                       # 非不粘铁锅少油快炒菜谱
    │   ├── crispy-organic-cauliflower.md # 低油焦香小炒有机花菜
    │   ├── beef-cabbage-bell-pepper.md   # 无油焯水肥牛炒包菜彩椒
    │   ├── onion-cabbage-stir-fry.md     # 少油水油焖炒洋葱包菜
    │   ├── mushroom-chicken-dices.md     # 低油香菇滑鸡丁（水滑防粘版）
    │   ├── milk-scrambled-eggs.md        # 5 分钟嫩滑牛奶炒蛋
    │   ├── tomato-scrambled-eggs.md      # 少油番茄炒蛋
    │   └── stir-fried-baijimo.md         # 蒜苗肉丁炒白吉馍（炒馍花，含营养超标提示）
    └── soup-and-fast/                  # 快手煮汤与免开火菜谱
        ├── tomato-poached-egg-soup.md  # 零油番茄卧蛋汤
        ├── greens-poached-egg-soup.md  # 清汤青菜卧蛋汤
        ├── shredded-chicken-breast.md  # 熟鸡胸肉防柴手撕吃法
        ├── poached-shrimp.md           # 白灼基围虾
        ├── cabbage-tofu-shrimp-soup.md # 白菜豆腐虾滑汤
        ├── blanched-greens.md          # 通用白灼快烫青菜
        ├── steamed-staples-and-reheat.md # 零油蒸粗粮与白吉馍复热
        ├── boiled-frozen-dumplings.md  # 煮速冻水饺（含精确包装营养表）
        └── ginger-tea.md               # 红糖姜茶（祛寒饮品）
```

---

## 核心基准与换算标准

### 1. 营养预算基准（2 人份）
| 维度 | 男方基准 | 女方基准 |
| :--- | :--- | :--- |
| **晚餐热量预算** | 约 **550 千卡** | 约 **450 千卡** |
| **全天蛋白质目标** | **110–125 克**（单餐晚餐约 35–40 克） | 适中（晚餐约 25–35 克） |
| **饮食忌口** | 不耐太辣 | 不吃鱿鱼、不吃鸡皮、少吃醋、不耐太辣 |

### 2. 常用量化与防踩坑总则
- **食用油计量**：油瓶放电子秤上归零，倒出后看负数（**电子秤去皮减重法**），单道炒菜严格锁定 **4–6 克**。
- **调料勺基准**：家中盐、白糖、味精专用小勺均为 **1 克/勺**；普通陶瓷汤勺 1 勺生抽/料酒约 **15 克**，半瓷勺蚝油约 **10 克**。
- **非不粘铁锅防粘口诀**：小火少油爆香 → 中大火下菜翻炒 30 秒 → **沿锅边淋 30–50 ml 清水立刻盖盖焖 1–1.5 分钟** → 开盖淋汁大火收干。严禁因菜多或锅干而补倒食用油。
- **冻肉快速解冻原则**：
  - 带腌料冻肉（如奥尔良鸡翅）：**严禁泡水**，直接空气炸锅 150–160℃ 吹 4–5 分钟拨散。
  - 原味大坨冻肉（如鸡腿）：拆袋放盘子，微波炉「解冻档」分段转 2–3 分钟（中途翻面，切勿打白变熟），能掰散后泡 15–20℃ 微凉水 10 分钟。
  - 肥牛卷：**免解冻**，直接开水加姜片料酒焯 20–30 秒变色即捞，既熟又去油。
  - 排骨：冷水泡 5–8 分钟能掰散即可冷水下锅焯水，捞出后**必须用温水/热水冲洗**防肉质变柴。
