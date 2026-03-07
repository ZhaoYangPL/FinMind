# FinMind - 投资心理学模拟游戏

> 用游戏化的方式，让投资小白在10分钟内体验一场金融风暴，发现自己的认知偏差。

## 项目简介

FinMind 是一款面向投资新手的**行为金融学教育游戏**。玩家将在一个经过"时空压缩"的模拟环境中，体验类似2008年金融危机的市场波动，并在游戏结束后收到一份由AI生成的**投资人格审计报告**。

我们相信：**最好的投资教育不是告诉你该怎么做，而是让你亲身体验"人性的弱点"如何影响你的钱包。**
这不仅是一场游戏，更是一面“认知镜子”——它不评判你亏了多少钱，而是揭示你**为什么亏**。通过安全环境中的“失败演练”，用户得以在真实投资前建立心理防线。

## 核心功能

### 1. 时空压缩引擎
- 将历史金融事件压缩至3分钟内体验
- 脱敏后的真实市场数据驱动K线走势
- 随机触发的新闻事件影响市场动量

**教育价值**：通过将一年市场波动压缩至3分钟，系统刻意放大用户在压力下的决策惯性——追涨时的兴奋、杀跌时的恐慌、回本执念中的犹豫，都会被实时记录并映射为典型认知偏差。这种“加速回放”机制，让用户在安全环境中**一次性暴露长期隐藏的行为模式**，实现“看见即改变”的教育效果。
**娱乐设计**：K线以5倍速动态滚动，配合渐强的心跳音效、屏幕轻微震动（移动端）或边缘红光脉冲（桌面端），构建多感官沉浸体验。当重大新闻触发时，画面瞬间“冻结+模糊”，AI质询弹窗如深夜来电般切入——**用游戏化的戏剧张力，把枯燥的心理学概念转化为可感、可痛、可反思的瞬间**。

### 2. 深夜电台 - AI导师系统
- 当重大市场事件发生时，AI导师会弹窗质询玩家
- 迫使玩家在压力下做出买入/卖出/观望的决策
- 记录玩家的犹豫时间和决策模式

AI并非冷冰冰的裁判，而是一个带有关切甚至略带讽刺语气的“深夜老友”。它的提问直击心理软肋：
“你说这次不一样——上次你也是这么说的。”
这种人格化干预，既增强沉浸感，也促发元认知——对自身思考的反思。

### 3. 投资人格审计报告
游戏结束后，系统会生成一份包含以下内容的报告：

| 模块 | 说明 |
|------|------|
| **性格标签** | 如"直觉系赌徒"、"冷静的狙击手"等 |
| **认知偏差分析** | 损失厌恶、锚定效应、FOMO指数等 |
| **五维雷达图** | 逻辑性、抗压性、专注力、果断度、风险控制 |
| **AI导师点评** | 基于大模型生成的个性化复盘建议 |
| **金融知识陈列** | 本局游戏涉及的行为金融学知识点 |

报告采用“轻小说+数据可视化”混合风格——既有冲击力强的性格标签，适合社交分享，也有基于前景理论的量化分析，如损失厌恶系数 λ。
目标**不是羞辱，而是唤醒**：让用户意识到“原来我也会这样”，从而主动寻求改变。

### 4. 教育性设计
- 每次决策后实时展示盈亏变化，强化"痛感"
- 游戏时长不足3分钟时会提示继续体验
- 报告中科普损失厌恶、锚定效应等经典概念

所有金融术语均被转化为生活化隐喻，如“杠杆”=“借来的积木塔”，确保零基础用户也能理解底层逻辑。
我们不做知识灌输，而是**用情绪驱动认知更新**——当用户因FOMO追高而爆仓后，相关概念自然刻入记忆。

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
- Node.js 20+
- npm 或 pnpm 包管理器

### 本地部署

```bash
# 克隆项目
git clone https://www.modelscope.cn/studios/weekendCha/FinMind.git
cd FinMind

# 创建项目隔离环境
# Node.js 项目通过 node_modules 目录实现依赖隔离，每个项目独立管理
# 推荐创建 .nvmrc 文件锁定项目所需的 Node.js 版本
echo "20" > .nvmrc
# 之后进入项目目录时，运行 nvm use 即可自动切换到正确版本

# 配置 Node.js 环境 (推荐使用 nvm 管理版本)
# 1. 安装 nvm (如已安装可跳过)
#    Linux/macOS: curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
#    Windows: 下载 nvm-windows: https://github.com/coreybutler/nvm-windows/releases

# 2. 验证当前 Node.js 版本
node -v
# 如果版本低于 20，请继续下一步
# 如遇IDE终端命令报错提示，请将 nvm 路径添加至系统 PATH 路径中，教程链接：https://pinpe.top/posts/set-path/

# 3. 安装并使用 Node.js 20+
nvm install 20
nvm use 20

# 4. 确认版本符合要求
node -v  # 应显示 v20.x.x 或更高版本

# 安装依赖 (使用 npm 或 pnpm)
npm install

# 配置环境变量
# 创建 .env.local 文件，在 your_modelscope_api_token 中填入你的 ModelScope API Token
# 如何获取你的 ModelScope API Token ：https://modelscope.cn/my/myaccesstoken
echo "FinMindKey=your_modelscope_api_token" > .env.local

# 启动本地服务器
npm run dev
```

访问 http://localhost:7860 开始体验。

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

每个陷阱都对应游戏中的具体交互节点。例如：
-当用户死守亏损仓位时，系统记录其“割肉延迟时间”，用于计算鸵鸟效应强度；
-当新闻推送利好但用户仍犹豫时，AI会追问：“你是在等更多证据，还是只信自己愿意信的？”——直指确认偏差。

## 开发团队

FinMind 诞生于黑客松赛事，由三位同学分工协作完成：
- **同学 A** - 量化架构师：数据脱敏、流式引擎、行为分析
- **同学 B** - 交互体验师：前端界面、动效设计、报告可视化
- **同学 C** - 灵魂策划师：剧本编写、新闻文案、AI人设

## License

MIT License

---
# 详细文档见https://modelscope.cn/docs/%E5%88%9B%E7%A9%BA%E9%97%B4%E5%8D%A1%E7%89%87
domain: #领域：cv/nlp/audio/multi-modal/AutoML
# - cv
tags: #自定义标签
-
datasets: #关联数据集
  evaluation:
  #- iic/ICDAR13_HCTR_Dataset
  test:
  #- iic/MTWI
  train:
  #- iic/SIBR
models: #关联模型
#- iic/ofa_ocr-recognition_general_base_zh

## 启动文件(若SDK为Gradio/Streamlit，默认为app.py, 若为Static HTML, 默认为index.html)
# deployspec:
#   entry_file: app.py
license: Apache License 2.0
---
#### Clone with HTTP
```bash
 git clone https://www.modelscope.cn/studios/weekendCha/FinMind_New.git
```
