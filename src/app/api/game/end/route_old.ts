/**
 * 💡 强制屏蔽代理：在 Node.js 进程启动初期彻底切断所有系统级代理环境变量
 */
process.env.HTTPS_PROXY = "";
process.env.HTTP_PROXY = "";
process.env.all_proxy = "";
process.env.ALL_PROXY = "";

import { NextResponse } from 'next/server';
import { 
  extractFeatures, 
  generateProfile, 
} from '../utils/analyzer'; 
import dns from 'node:dns';
import { GameSubmitPayload, UserDecision, ExtractedFeatures, PersonalityProfile, GameScores, SignificantTrade } from '@/app/types/game';

// 💡 强制 DNS 优先解析 IPv4，避开 IPv6 造成的 30 秒超时陷阱
dns.setDefaultResultOrder('ipv4first');

// 扩展 UserDecision 以便在处理逻辑中使用（如果原始类型中没有 ticker 等字段）
interface ProcessedDecision extends UserDecision {
  ticker?: string;
  pnl?: number;
  relatedNewsContent?: string;
}

const MODEL_ID = "Qwen/Qwen3-1.7B";
const DEFAULT_API_URL = "https://api-inference.modelscope.cn/v1";
const DEFAULT_TIMEOUT_MS = 60000;
const DEFAULT_RETRIES = 2;
const DEFAULT_RETRY_DELAY_MS = 800;

function resolveTimeoutMs(): number {
  const raw = process.env.LLM_TIMEOUT_MS?.trim();
  const parsed = raw ? Number(raw) : NaN;
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_TIMEOUT_MS;
  return Math.max(parsed, 5000);
}

function resolveRetries(): number {
  const raw = process.env.LLM_RETRIES?.trim();
  const parsed = raw ? Number(raw) : NaN;
  if (!Number.isFinite(parsed)) return DEFAULT_RETRIES;
  return Math.max(0, Math.min(5, Math.floor(parsed)));
}

function resolveRetryDelayMs(): number {
  const raw = process.env.LLM_RETRY_DELAY_MS?.trim();
  const parsed = raw ? Number(raw) : NaN;
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_RETRY_DELAY_MS;
  return Math.max(parsed, 200);
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status <= 599);
}

function isRetryableError(error: unknown): boolean {
  if (!error) return false;
  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    return message.includes("timeout") || message.includes("aborted") || message.includes("network");
  }
  return false;
}

async function fetchWithRetry(url: string, options: RequestInit): Promise<Response> {
  const timeoutMs = resolveTimeoutMs();
  const retries = resolveRetries();
  const baseDelay = resolveRetryDelayMs();
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, { ...options, signal: controller.signal });

      if (!response.ok && isRetryableStatus(response.status) && attempt < retries) {
        console.warn(`>>> [WARN] LLM API 返回 ${response.status}，${attempt + 1}/${retries + 1} 次尝试后重试。`);
        await sleep(baseDelay * (attempt + 1));
        continue;
      }

      return response;
    } catch (error) {
      lastError = error;
      if (attempt >= retries || !isRetryableError(error)) {
        throw error;
      }
      console.warn(`>>> [WARN] LLM API 请求异常，${attempt + 1}/${retries + 1} 次尝试后重试。`);
      await sleep(baseDelay * (attempt + 1));
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw lastError;
}

function resolveApiUrl(): string {
  const raw = process.env.LLM_API_URL?.trim();
  if (!raw) return DEFAULT_API_URL;

  const sanitized = raw
    .replace(/^[`'"\s]+|[`'"\s]+$/g, "")
    .replace(/[，,;；。]+$/g, "")
    .replace(/\/+$/g, "");

  try {
    const parsed = new URL(sanitized);
    return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/g, "");
  } catch {
    return DEFAULT_API_URL;
  }
}

/**
 * 生成本次游戏涉及的金融知识列表 - 专有名词科普版
 */
async function getFinancialKnowledge(
  profile: PersonalityProfile,
  scores: GameScores,
  decisions: ProcessedDecision[]
): Promise<string[]> {
  console.log(">>> [DEBUG] 生成金融专有名词知识列表...");
  
  try {
    // 1. 提取玩家经历的关键新闻事件 (去重，取前3条)
    const distinctNews = Array.from(new Set(
      decisions
        .filter(d => d.newsId !== "MANUAL_TRADE" && d.relatedNewsContent)
        .map(d => d.relatedNewsContent)
    )).slice(0, 3);

    const newsContext = distinctNews.length > 0 
      ? distinctNews.join("；")
      : "主要基于技术面波动交易，未触发重大新闻事件";

    const apiUrl = resolveApiUrl();
    const apiModel = MODEL_ID;
    const apiKey = process.env.FinMindKey?.trim() 
      || process.env.APIKey?.trim()
      || process.env.MODELSCOPE_API_TOKEN?.trim() 
      || process.env.LLM_KEY?.trim()
      || process.env.ACCESS_TOKEN?.trim();
    
    if (!apiKey) {
      return getDefaultKnowledge(profile.primaryBias);
    }
    
    const prompt = `
你是一位金融学教授。
本局游戏中，玩家经历了以下市场事件：
【${newsContext}】

玩家表现出的性格倾向是：【${profile.primaryBias}】。

请结合**本局实际发生的事件**和玩家性格，生成5个高度相关的金融专业术语科普。

要求：
1. **强关联性**：术语必须与上述新闻事件（如加息、战争、财报等）或玩家性格直接相关。
2. 格式："【术语名】：定义 + 结合本局情境的一句话点评"
3. 每条40-60字，学术但不晦涩
4. 必须包含至少2个与行为金融/投资心理相关的术语
5. 用JSON数组格式返回
6. 只返回JSON数组

禁止：
- 禁止返回与本局内容无关的通用术语（除非玩家完全没有操作）
- 禁止返回"止损"、"分散投资"等过于基础的建议
    `;
    
    const response = await fetchWithRetry(`${apiUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: apiModel,
        messages: [
          { role: "system", content: "你是金融学教授，擅长用严谨但通俗的语言解释专业金融术语。只返回JSON数组格式。" },
          { role: "user", content: prompt }
        ],
        stream: false,
        enable_thinking: false
      })
    });
    
    if (!response.ok) {
      return getDefaultKnowledge(profile.primaryBias);
    }
    
    const result = await response.json() as { 
      choices: Array<{ message: { content: string } }> 
    };
    
    const content = result.choices[0].message.content.trim();
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // 💡 修复：确保返回的是字符串数组。如果 LLM 返回了对象数组，将其格式化为字符串。
        return parsed.slice(0, 5).map(item => {
          if (typeof item === 'object' && item !== null) {
            // 尝试提取常见字段，或者直接合并所有值
            const term = item["术语名"] || item["term"] || item["name"];
            const def = item["定义"] || item["definition"] || item["desc"];
            const comment = item["结合本局情境的一句话点评"] || item["点评"] || item["comment"];
            
            if (term && def) {
              return `【${term}】：${def}${comment ? ' ' + comment : ''}`;
            }
            // 兜底：将对象的所有值拼接
            return Object.values(item).join("：");
          }
          return String(item);
        });
      }
    }
    return getDefaultKnowledge(profile.primaryBias);
    
  } catch (error) {
    console.error("生成金融知识失败:", error);
    return getDefaultKnowledge(profile.primaryBias);
  }
}

/**
 * 默认金融知识（当 API 失败时使用）- 专有名词版
 */
function getDefaultKnowledge(bias: string): string[] {
  const baseKnowledge = [
    "【损失厌恶 Loss Aversion】：诺贝尔奖得主卡尼曼发现，损失带来的痛苦是同等收益快乐的2.5倍，这解释了为何散户总是难以割肉止损。",
    "【锚定效应 Anchoring】：投资者会被最初获取的信息（如买入价）锚定，导致无法客观评估当前价值，错失最佳出场时机。",
    "【处置效应 Disposition Effect】：投资者倾向于过早卖出盈利股票、过久持有亏损股票，本质是损失厌恶与心理账户的组合作用。",
    "【均值回归 Mean Reversion】：价格终将回归其长期均值，过度追涨杀跌往往是在与这一统计规律对赌。",
    "【夏普比率 Sharpe Ratio】：衡量每承担一单位风险所获得的超额回报，数值越高说明风险调整后的收益越优。"
  ];
  
  if (bias.includes("损失厌恶")) {
    return [baseKnowledge[0], baseKnowledge[2], baseKnowledge[3], baseKnowledge[1], baseKnowledge[4]];
  } else if (bias.includes("锚定")) {
    return [baseKnowledge[1], baseKnowledge[0], baseKnowledge[2], baseKnowledge[4], baseKnowledge[3]];
  }
  return baseKnowledge;
}

/**
 * AI 评价生成函数：结构化分点评析 + 老友式语气
 * 解决：分析详细、个性化、分点结构、自然语气、有据判断
 */
async function getAIEvaluation(
  profile: PersonalityProfile, 
  features: ExtractedFeatures, 
  scores: GameScores,
  trade: SignificantTrade 
): Promise<string> {
  console.log(">>> [STRICT DEBUG] 启动结构化复盘模式...");
  const start = Date.now();
  
  // 根据收益率动态调整语气基调
  const returnNum = parseFloat(scores.returnRate);
  let toneHint = "客观理性，像老朋友一样坦诚交流";
  
  if (returnNum > 10) {
    toneHint = "由衷欣赏，同时像老友一样提醒风险";
  } else if (returnNum < -5) {
    toneHint = "温暖鼓励，像老朋友一样帮TA找原因、给建议";
  }
  
  // 构建详细的判断依据数据
  const logicRate = Math.round(features.logicMatchRate * 100);
  const noiseRate = Math.round(features.noiseFilterRate * 100);
  const avgHesitationSec = (features.avgHesitation / 1000).toFixed(1);
  // 兼容不同命名的字段：newsReactionSpeed / newsReactionMs / newsReaction；兜底为 0 毫秒
  const getNumericFeature = (keys: string[]): number => {
    const obj = features as unknown as Record<string, unknown>;
    for (const k of keys) {
      const v = obj[k];
      if (typeof v === 'number') return v;
    }
    return 0;
  };
  const newsReactionSec = (getNumericFeature(['newsReactionSpeed', 'newsReactionMs', 'newsReaction']) / 1000).toFixed(1);
  // 兼容不同命名的 winRate 字段
  const winRate = getNumericFeature(['winRate', 'winRatePercent']);
  const winRatePercent = Math.round(winRate * 100);
  // 兼容不同命名的 maxSingleLoss / maxLoss
  const maxLossPercent = (getNumericFeature(['maxSingleLoss', 'maxLoss', 'maxSingleLossPct']) * 100).toFixed(1);
  // 兼容不同命名的 avgProfitWhenWin / avgProfit
  const avgProfitWhenWin = getNumericFeature(['avgProfitWhenWin', 'avgProfit', 'avgProfitPercent']);
  const avgProfitPercent = (avgProfitWhenWin * 100).toFixed(1);
  // 兼容不同命名的 avgLossWhenLose / avgLoss
  const avgLossWhenLose = getNumericFeature(['avgLossWhenLose', 'avgLoss', 'avgLossPercent']);
  const avgLossPercent = Math.abs(avgLossWhenLose * 100).toFixed(1);
  // 兼容不同命名的止盈计数，部分 ExtractedFeatures 可能缺失该字段
  const profitTakingCount = getNumericFeature(['profitTakingCount', 'profitTaking']);
  
  const prompt = `
你是一位有着20年实战经验的投资人，也是玩家的老朋友。请基于以下**具体数据**，为TA写一份个性化的交易复盘。

═══════════════════════════════════════
【本局核心数据 - 每项分析都必须引用】
═══════════════════════════════════════

📊 收益表现：${scores.returnRate}%
🎭 决策风格标签：${profile.label}
🎯 核心行为特征：${profile.primaryBias}

📈 十二大维度详细数据：
├─ 逻辑一致性：${logicRate}%（${logicRate > 75 ? '高' : logicRate > 50 ? '中等' : '偏低'}）
├─ 抗噪能力：${noiseRate}%（过滤杂音的表现）
├─ 平均决策耗时：${avgHesitationSec}秒
├─ 新闻反应速度：${newsReactionSec}秒
├─ 胜率：${winRatePercent}%（盈利交易占比）
├─ 单笔最大亏损：${maxLossPercent}%
├─ 损失厌恶触发：${features.lossAversionCount}次
├─ 止盈次数：${profitTakingCount}次
├─ 追涨(FOMO)次数：${features.fomoCount}次
├─ 恐慌抛售次数：${features.panicSellCount}次
├─ 手动交易次数：${features.manualTradeCount}次
└─ 关键交易：${trade.ticker} ${trade.action} (盈亏${trade.pnlRate}%)，背景：${trade.newsContext}
├─ 手动交易次数：${features.manualTradeCount}次
└─ 关键交易：${trade.ticker} ${trade.action} (盈亏${trade.pnlRate}%)，背景：${trade.newsContext}

═══════════════════════════════════════
【写作要求 - 严格遵循】
═══════════════════════════════════════

🎯 人设定位：
你是TA认识多年的投资圈老友，说话自然、真诚，不端着。用"你"直接对话，偶尔可以用"咱们"拉近距离。

📝 结构要求（必须分6点，每点独立成段）：

**① 开场白（30-40字）**
根据收益率给一句走心的开场。盈利就夸得具体，亏损就给鼓励，别用套话。

**② 决策风格点评（50-70字）**
结合"${profile.label}"这个标签，引用具体数据说明：
- 为什么给TA这个标签？（必须引用${logicRate}%或${noiseRate}%或${avgHesitationSec}秒等数据）
- 这个风格在本局带来了什么结果？（引用胜率${winRatePercent}%或收益${scores.returnRate}%）

**③ 关键行为剖析（60-80字）**
聚焦最突出的1-2个行为特征，必须引用数据说明判断依据：
${(winRate || 0) > 0.6 && (avgProfitWhenWin || 0) > 0.1 ? `- 盈亏比优秀：胜率${winRatePercent}%，平均盈利${avgProfitPercent}% vs 亏损${avgLossPercent}%` : ''}
${(getNumericFeature(['profitTakingCount', 'profitTaking']) || 0) > 0 ? `- 止盈表现：${getNumericFeature(['profitTakingCount', 'profitTaking'])}次成功止盈，平均获利${avgProfitPercent}%` : ''}
${(features.manualTradeCount || 0) > 3 ? `- 频繁操作：${features.manualTradeCount}次手动交易，胜率${winRatePercent}%` : ''}
${(features.fomoCount || 0) > 0 ? `- 追涨行为：${features.fomoCount}次FOMO买入，追高被套` : ''}
${(features.panicSellCount || 0) > 0 ? `- 恐慌抛售：${features.panicSellCount}次恐慌卖出，卖在反弹前` : ''}
${noiseRate < 50 ? `- 被噪音干扰：抗噪能力仅${noiseRate}%，${(features.panicSellCount || 0)}次被杂音吓出场` : ''}
${logicRate > 80 ? `- 逻辑清晰：${logicRate}%的一致性，新闻反应${newsReactionSec}秒` : ''}
${(features.winRate || 0) > 0.6 && (features.avgProfitWhenWin || 0) > 0.1 ? `- 盈亏比优秀：胜率${winRatePercent}%，平均盈利${avgProfitPercent}% vs 亏损${avgLossPercent}%` : ''}

**④ 至暗时刻复盘（40-60字）**
分析这笔交易：${trade.ticker} ${trade.action} (${trade.pnlRate}%)，当时${trade.newsContext}。为什么会做这个决策？现在回头看可以怎么改进？

**⑤ 老友建议（40-50字）**
像老朋友给建议一样，针对TA的具体问题给1-2条可执行的建议，别说空话。
${(features.lossAversionCount || 0) > 1 ? '建议：设置硬性止损线，到点就执行，别犹豫。' : ''}
${(features.fomoCount || 0) > 1 ? '建议：看到大涨先冷静5分钟，别急着追。' : ''}
${(features.panicSellCount || 0) > 1 ? '建议：利空出来先分析影响程度，别一吓就卖。' : ''}
${((features.manualTradeCount || 0) > 5 && ((features.winRate || 0) < 0.5)) ? '建议：减少操作频率，你交易越多亏得越多。' : ''}
${noiseRate < 0.5 ? '建议：学会过滤噪音，大部分市场消息其实不用理会。' : ''}

**⑥ 结尾金句（15-25字）**
一句走心的投资感悟，像老朋友喝酒时的感慨，别用陈词滥调。

═══════════════════════════════════════
【语气与风格禁令】
═══════════════════════════════════════

✅ 要做的：
- 像老朋友聊天一样自然、真诚
- 每一点都要引用上面的具体数据
- 用具体事实支撑每一个判断
- 根据数据组合给出独特评价，不要模板化

❌ 禁止的：
- 禁止学术腔、教授口吻
- 禁止用"笔者""笔者认为"
- 禁止模板化套话（如"投资有风险"）
- 禁止emoji
- 禁止空洞的形容词堆砌
- 禁止对谁都一样的评价

总字数控制在280-380字之间。
  `;

  try {
    const apiUrl = resolveApiUrl();
    const apiModel = MODEL_ID;
    const apiKey = process.env.FinMindKey?.trim() 
      || process.env.APIKey?.trim()
      || process.env.MODELSCOPE_API_TOKEN?.trim() 
      || process.env.LLM_KEY?.trim()
      || process.env.ACCESS_TOKEN?.trim();
    
    console.log(`>>> [DEBUG] Using LLM API: ${apiUrl}, Model: ${apiModel}, Key exists: ${!!apiKey}`);
    
    if (!apiKey) {
      throw new Error("未找到 API Token，请在创空间设置中配置 MODELSCOPE_API_TOKEN 环境变量");
    }
    
    const response = await fetchWithRetry(`${apiUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: apiModel,
        messages: [
          { role: "system", content: "你是一位有着20年实战经验的投资人，说话像老朋友一样自然真诚。不用学术术语，不端着，不模板化。每句话都要有依据，根据具体数据给出独特评价。" },
          { role: "user", content: prompt }
        ],
        stream: false,
        enable_thinking: false
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    const result = await response.json() as { 
      choices: Array<{ message: { content: string } }> 
    };
    
    console.log(`>>> [SUCCESS] AI 响应耗时: ${Date.now() - start}ms`);
    return result.choices[0].message.content;

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`>>> [FAIL] AI 接口崩溃: ${errorMessage}`);
    
    return `老朋友暂时无言。\n\n[调试信息] ${errorMessage}`;
  }
}

/**
 * 结算接口 POST 处理器
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    // 💡 1. 直接解析 Request Body，不再依赖 sessionStore
    const payload = await request.json() as GameSubmitPayload;
    const { decisions, finalCash, initialCash, sessionId } = payload;

    if (!decisions || !Array.isArray(decisions)) {
      return NextResponse.json({ success: false, error: "Invalid payload: 'decisions' array is required" }, { status: 400 });
    }

    console.log(`[End API] 接收到玩家 ${sessionId} 的提交，包含 ${decisions.length} 条决策记录。`);

    // 2. 预处理决策数据
    const processedDecisions: ProcessedDecision[] = decisions.map(d => {
      // 简单的数据填充，防止字段缺失
      return {
        ...d,
        ticker: d.ticker || "未知标的",
        pnl: d.pnl || 0,
        relatedNewsContent: d.relatedNewsContent || "市场波动干扰"
      };
    });

    // 3. 寻找"至暗时刻" (亏损最大的那一笔)
    let worstTrade: SignificantTrade = {
      ticker: "N/A",
      action: "待观察",
      pnl: 0,
      pnlRate: "0",
      newsContext: "暂无关键背景"
    };

    if (processedDecisions.length > 0) {
      // 找到 PnL 最小（负得最多）的交易
      const worst = processedDecisions.reduce((prev, current) => {
        return (current.pnl !== undefined && prev.pnl !== undefined && current.pnl < prev.pnl) ? current : prev;
      }, processedDecisions[0]);

      if (worst.pnl !== undefined) {
         worstTrade = {
            ticker: worst.ticker || "未知标的",
            action: worst.action,
            pnl: worst.pnl,
            pnlRate: ((worst.pnl / initialCash) * 100).toFixed(2),
            newsContext: worst.relatedNewsContent || "市场噪音干扰"
          };
      }
    }

    // 4. 提取特征与生成画像
    const features: ExtractedFeatures = extractFeatures(decisions);
    const profile: PersonalityProfile = generateProfile(features);
    
    const avgHesitation = decisions.reduce((acc: number, d: UserDecision) => acc + d.hesitationMs, 0) / (decisions.length || 1);
    const returnRate = (((finalCash - initialCash) / initialCash) * 100).toFixed(2);

    const scores: GameScores = {
      returnRate,
      avgHesitation,
      decisiveness: avgHesitation < 5000 ? "果断" : "犹豫"
    };

    let aiReportText: string;
    let knowledgeList: string[];

    if (processedDecisions.length === 0) {
      aiReportText = "本局未记录到有效交易决策，报告基于默认行为画像生成。建议先进行至少一次买入或卖出操作，再结束游戏以获得更精准的复盘。";
      knowledgeList = getDefaultKnowledge(profile.primaryBias);
    } else {
      [aiReportText, knowledgeList] = await Promise.all([
        getAIEvaluation(profile, features, scores, worstTrade),
        getFinancialKnowledge(profile, scores, processedDecisions)
      ]);
    }

    const responseData = {
      features,
      profile,
      rawDecisions: decisions,
      scores,
      aiReport: aiReportText,
      knowledgeList
    };

    console.log(`[End API] 玩家 ${sessionId} 报告生成成功。`);

    return NextResponse.json({
      success: true,
      data: responseData
    });

  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Internal Server Error";
    console.error("结算过程出错:", errMsg);
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}
