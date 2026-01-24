# FinMind - 投资心理学模拟游戏

> 用游戏化的方式，让投资小白在10分钟内体验一场金融风暴，发现自己的认知偏差。

## 项目简介

FinMind 是一款面向投资新手的**行为金融学教育游戏**。玩家将在一个经过"时空压缩"的模拟环境中，体验类似2008年金融危机的市场波动，并在游戏结束后收到一份由AI生成的**投资人格审计报告**。

我们相信：**最好的投资教育不是告诉你该怎么做，而是让你亲身体验"人性的弱点"如何影响你的钱包。**

## 核心功能

### 1. 时空压缩引擎
- 将历史金融事件压缩至10分钟内体验
- 脱敏后的真实市场数据驱动K线走势
- 随机触发的新闻事件影响市场动量

### 2. 深夜电台 - AI导师系统
- 当重大市场事件发生时，AI导师会弹窗质询玩家
- 迫使玩家在压力下做出买入/卖出/观望的决策
- 记录玩家的犹豫时间和决策模式

### 3. 投资人格审计报告
游戏结束后，系统会生成一份包含以下内容的报告：

| 模块 | 说明 |
|------|------|
| **性格标签** | 如"直觉系赌徒"、"冷静的狙击手"等 |
| **认知偏差分析** | 损失厌恶、锚定效应、FOMO指数等 |
| **五维雷达图** | 逻辑性、抗压性、专注力、果断度、风险控制 |
| **AI导师点评** | 基于大模型生成的个性化复盘建议 |
| **金融知识陈列** | 本局游戏涉及的行为金融学知识点 |

### 4. 教育性设计
- 每次决策后实时展示盈亏变化，强化"痛感"
- 游戏时长不足3分钟时会提示继续体验
- 报告中科普损失厌恶、锚定效应等经典概念

## 技术栈

| 层级 | 技术选型 |
|------|----------|
| 前端框架 | Next.js 14 (App Router) |
| UI组件 | React 19 + Tailwind CSS |
| 动画效果 | Framer Motion |
| K线图表 | Lightweight Charts |
| AI推理 | ModelScope API (Qwen2.5-72B-Instruct) |
| 部署平台 | 魔搭创空间 (Docker) |

## 快速开始

### 环境要求
- Node.js 18+
- pnpm 包管理器

### 本地开发

```bash
# 克隆项目
git clone <your-repo-url>
cd finmind-frontend

# 安装依赖
pnpm install

# 配置环境变量
cp .env.example .env.local
# 编辑 .env.local，填入你的 API Key

# 启动开发服务器
pnpm dev
```

访问 http://localhost:3000 开始体验。

### 环境变量配置

```env
# ModelScope API Token (用于AI报告生成)
FinMindKey=your_modelscope_api_token

# 或使用其他命名
MODELSCOPE_API_TOKEN=your_token
LLM_KEY=your_token
```

## 项目结构

```
finmind-frontend/
├── src/app/
│   ├── page.tsx                 # 主游戏页面
│   ├── api/game/
│   │   ├── end/route.ts         # 游戏结算API (生成报告)
│   │   ├── log-action/route.ts  # 决策记录API
│   │   ├── store.ts             # 会话数据存储
│   │   └── utils/analyzer.ts    # 行为分析算法
│   ├── components/
│   │   ├── Chart.tsx            # K线图表组件
│   │   ├── NewsFeed.tsx         # 新闻流组件
│   │   ├── BreakingNewsModal.tsx # AI质询弹窗
│   │   ├── ReportModal.tsx      # 报告展示组件
│   │   ├── TradeConsole.tsx     # 交易控制台
│   │   └── TopDashboard.tsx     # 顶部数据看板
│   └── hooks/
│       └── useTradingLogic.ts   # 交易逻辑Hook
├── level_config.json            # 新闻事件配置
├── historical_data.json         # 历史K线数据
├── Dockerfile                   # 容器化部署配置
└── package.json
```

## 部署到魔搭创空间

```bash
# 1. 克隆魔搭仓库
git lfs install
git clone http://oauth2:<your_token>@www.modelscope.cn/studios/<your_path>.git

# 2. 复制项目文件到仓库

# 3. 配置环境变量
# 在魔搭创空间「设置」页面添加 FinMindKey 环境变量

# 4. 提交并部署
git add .
git commit -m "Deploy FinMind"
git push
```

## 游戏玩法

1. **开始游戏** - 进入页面后，K线图会自动运行，新闻会随机推送
2. **做出决策** - 点击「全仓买入」或「全仓卖出」进行交易
3. **应对质询** - 重大新闻触发时，AI导师会弹窗要求你表态
4. **查看报告** - 游戏满3分钟后点击「TERMINATE」生成报告
5. **学习反思** - 阅读报告中的认知偏差分析和金融知识点

## 行为金融学概念

本游戏旨在帮助玩家认识以下常见的投资心理陷阱：

- **损失厌恶 (Loss Aversion)** - 亏损带来的痛苦是同等收益快乐的2倍
- **锚定效应 (Anchoring)** - 过度关注买入价格而忽视市场变化
- **FOMO (Fear of Missing Out)** - 害怕错过而追高买入
- **鸵鸟效应 (Ostrich Effect)** - 逃避面对亏损的现实
- **确认偏差 (Confirmation Bias)** - 只相信符合预期的信息

## 开发团队

FinMind 诞生于黑客松赛事，由三位同学分工协作完成：
- **同学 A** - 量化架构师：数据脱敏、流式引擎、行为分析
- **同学 B** - 交互体验师：前端界面、动效设计、报告可视化
- **同学 C** - 灵魂策划师：剧本编写、新闻文案、AI人设

## License

MIT License

---

> "投资不是为了证明你有多聪明，而是为了证明你有多自律。" — FinMind AI导师
