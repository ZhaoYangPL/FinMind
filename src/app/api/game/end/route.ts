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

type OpenAIModelListResponse =
  | { data: Array<{ id: string }> }
  | { models: Array<{ id: string }> }
  | { data: Array<{ model: string }> };

let cachedModelIds: { value: Set<string>; expiresAt: number } | null = null;

async function getAvailableModelIds(apiUrl: string, apiKey: string): Promise<Set<string> | null> {
  const now = Date.now();
  if (cachedModelIds && cachedModelIds.expiresAt > now) return cachedModelIds.value;

  try {
    const response = await fetch(`${apiUrl}/models`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${apiKey}`
      },
      signal: AbortSignal.timeout(8000)
    });

    if (!response.ok) return null;

    const json = await response.json() as OpenAIModelListResponse;

    let ids: string[] = [];
    if ("data" in json && Array.isArray(json.data)) {
      ids = json.data
        .map((x: any) => typeof x?.id === "string" ? x.id : (typeof x?.model === "string" ? x.model : ""))
        .filter((x: string) => x.length > 0);
    } else if ("models" in json && Array.isArray((json as any).models)) {
      ids = (json as any).models
        .map((x: any) => typeof x?.id === "string" ? x.id : "")
        .filter((x: string) => x.length > 0);
    }

    if (ids.length === 0) return null;

    const set = new Set(ids);
    cachedModelIds = { value: set, expiresAt: now + 60_000 };
    return set;
  } catch {
    return null;
  }
}

/**
 * 通用 ModelScope API 调用函数 (带自动重试和模型回退)
 */
async function callModelScopeAPI(
  prompt: string, 
  systemPrompt: string, 
  apiKey: string, 
  apiUrl: string
): Promise<string> {
  // 定义尝试的模型列表：优先使用配置的模型，然后降级尝试
  const candidateModels = [
    process.env.LLM_MODEL || "Qwen/Qwen3.5-27B",
    "Qwen/Qwen3.5-27B",
    "Qwen/Qwen2.5-72B-Instruct",
    "Qwen/Qwen2.5-32B-Instruct",
    "Qwen/Qwen2.5-14B-Instruct",
    "Qwen/Qwen2.5-7B-Instruct"
  ].filter((m): m is string => !!m && m.trim().length > 0);
  
  // 去重
  const uniqueModels = Array.from(new Set(candidateModels));

  const availableModelIds = await getAvailableModelIds(apiUrl, apiKey);
  const modelsToTry = availableModelIds && availableModelIds.size > 0
    ? uniqueModels.filter(m => availableModelIds.has(m))
    : uniqueModels;

  if (modelsToTry.length === 0) {
    const suffix = availableModelIds && availableModelIds.size > 0
      ? `可用模型示例: ${Array.from(availableModelIds).slice(0, 8).join(", ")}`
      : "无法获取可用模型列表";
    throw new Error(`当前环境未找到可用的模型 ID，请在环境变量 LLM_MODEL 中填写魔搭提供的有效 model id。${suffix}`);
  }
  
  let lastError: Error | null = null;

  for (const model of modelsToTry) {
    try {
      console.log(`>>> [DEBUG] 尝试调用模型: ${model}...`);
      const response = await fetch(`${apiUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: prompt }
          ],
          stream: false
        }),
        signal: AbortSignal.timeout(30000) // 30s 超时
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.warn(`>>> [WARN] 模型 ${model} 调用失败 (HTTP ${response.status}): ${errorText}`);
        lastError = new Error(`HTTP ${response.status}: ${errorText}`);
        
        // 如果是 400 (Bad Request, 通常是模型不支持), 404 (Not Found), 503 (Service Unavailable)
        // 则尝试下一个模型
        if ([400, 404, 503, 500].includes(response.status)) {
             continue;
        }
        // 其他错误 (如 401 Auth Error) 直接抛出，不重试
        throw lastError;
      }

      const result = await response.json() as { 
        choices: Array<{ message: { content: string } }> 
      };
      
      if (!result.choices || result.choices.length === 0) {
        throw new Error("API 返回了空的选择列表");
      }

      console.log(`>>> [SUCCESS] 模型 ${model} 调用成功`);
      return result.choices[0].message.content;

    } catch (error) {
      console.warn(`>>> [WARN] 模型 ${model} 发生异常:`, error);
      lastError = error instanceof Error ? error : new Error(String(error));
      // 继续尝试下一个模型
    }
  }
  
  throw lastError || new Error("所有可用模型均调用失败，请检查网络或 Token");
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

    const apiUrl = process.env.LLM_API_URL?.replace(/\/+$/, '') || "https://api-inference.modelscope.cn/v1";
    // const apiModel = process.env.LLM_MODEL || "Qwen/Qwen2.5-72B-Instruct"; // 已在 callModelScopeAPI 中处理
    const apiKey = process.env.APIKey?.trim() 
      || process.env.FinMindKey?.trim()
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
    
    const content = await callModelScopeAPI(
      prompt,
      "你是金融学教授，擅长用严谨但通俗的语言解释专业金融术语。只返回JSON数组格式。",
      apiKey,
      apiUrl
    );
    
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
 * AI 评价生成函数：自由体叙事风格
 */
async function getAIEvaluation(
  profile: PersonalityProfile, 
  features: ExtractedFeatures, 
  scores: GameScores,
  trade: SignificantTrade 
): Promise<string> {
  console.log(">>> [STRICT DEBUG] 启动自由体复盘模式...");
  const start = Date.now();
  
  // 根据收益率动态调整语气
  const returnNum = parseFloat(scores.returnRate);
  let toneHint = "理性客观，富有教育意义";
  
  if (returnNum > 10) {
    toneHint = "专业赞赏，同时提示潜在风险，保持严谨";
  } else if (returnNum < -5) {
    toneHint = "温暖鼓励，客观分析失误原因，提供建设性建议";
  } else {
    toneHint = "理性复盘，侧重知识科普，兼具适度的趣味性";
  }
  
  const prompt = `
你是一位行为金融学教授，请为这位玩家写一段**专业且富有教育意义**的复盘点评。

【原始数据】
收益率：${scores.returnRate}% | 性格：${profile.label} | 偏差：${profile.primaryBias}
决策耗时均值：${(features.avgHesitation / 1000).toFixed(1)}s | 亏损坚持次数：${features.lossAversionCount}
关键交易：${trade.ticker} ${trade.action} (盈亏${trade.pnlRate}%)，背景：${trade.newsContext}

【写作要求】
- 总字数 200-280 字，语气：${toneHint}
- **风格指南**：
  1. **严谨专业**：减少花哨的比喻和黑色幽默，用清晰的逻辑分析行为。
  2. **教育性**：必须包含至少 1 个具体的行为金融学概念（如处置效应、羊群效应等），并结合玩家数据进行解释。
  3. **客观鼓励**：如果玩家亏损，请给予温暖的鼓励，指出这只是模拟，失败是学习的开始。
  4. **适度娱乐**：语言生动但不轻浮，让玩家在轻松的阅读中获得知识。
- 结构：用自然段落流畅叙事，不要使用"第一/第二"或"板块"等死板结构。
- 结尾：一句富有哲理的投资箴言（避免陈词滥调）。

【禁止事项】
- 禁止使用讽刺、挖苦或过度的黑色幽默。
- 禁止使用复杂的隐喻（如"闻到烟味冲出电影院"等）。
- 禁止复读数据原文。
- 禁止使用超过2个emoji。
  `;

  try {
    const apiUrl = process.env.LLM_API_URL?.replace(/\/+$/, '') || "https://api-inference.modelscope.cn/v1";
    // const apiModel = process.env.LLM_MODEL || "Qwen/Qwen2.5-72B-Instruct"; // 已在 callModelScopeAPI 中处理
    const apiKey = process.env.APIKey?.trim() 
      || process.env.FinMindKey?.trim()
      || process.env.MODELSCOPE_API_TOKEN?.trim() 
      || process.env.LLM_KEY?.trim()
      || process.env.ACCESS_TOKEN?.trim();
    
    console.log(`>>> [DEBUG] Using LLM API: ${apiUrl}, Key exists: ${!!apiKey}`);
    
    if (!apiKey) {
      throw new Error("未找到 API Token，请在创空间设置中配置 MODELSCOPE_API_TOKEN 环境变量");
    }
    
    const content = await callModelScopeAPI(
      prompt,
      "你是一位严谨、专业的行为金融学教授，致力于通过客观理性的分析帮助玩家提升认知。你的风格富有教育性和知识性，兼具适度的娱乐性，但绝不使用过度的比喻或讽刺。当玩家表现不佳时，你会给予温暖的鼓励。",
      apiKey,
      apiUrl
    );

    console.log(`>>> [SUCCESS] AI 响应耗时: ${Date.now() - start}ms`);
    return content;

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`>>> [FAIL] AI 接口崩溃: ${errorMessage}`);
    
    return `导师暂时无言。\n\n[调试信息] ${errorMessage}`;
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

    // 5. 并行获取 AI 点评和金融知识
    const [aiReportText, knowledgeList] = await Promise.all([
      getAIEvaluation(profile, features, scores, worstTrade),
      getFinancialKnowledge(profile, scores, processedDecisions)
    ]);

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
