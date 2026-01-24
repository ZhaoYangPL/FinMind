
// /**
//  * 💡 强制屏蔽代理：在 Node.js 进程启动初期彻底切断所有系统级代理环境变量
//  */
// process.env.HTTPS_PROXY = "";
// process.env.HTTP_PROXY = "";
// process.env.all_proxy = "";
// process.env.ALL_PROXY = "";

// import { NextResponse } from 'next/server';
// import { 
//   extractFeatures, 
//   generateProfile, 
//   ExtractedFeatures, 
//   PersonalityProfile 
// } from '../utils/analyzer'; 
// import { sessionStore, UserDecision } from '../store'; 
// import dns from 'node:dns';

// // 💡 强制 DNS 优先解析 IPv4，避开 IPv6 造成的 30 秒超时陷阱
// dns.setDefaultResultOrder('ipv4first');

// interface GameScores {
//   returnRate: string;
//   decisiveness: string;
//   avgHesitation: number;
// }
// // 💡 定义显著交易的接口
// interface SignificantTrade {
//   ticker: string;
//   action: string;
//   pnl: number;        // 盈亏金额
//   pnlRate: string;    // 盈亏百分比
//   newsContext: string; // 当时的市场新闻背景
// }
// /**
//  * AI 评价生成函数：严格类型定义
//  */
// async function getAIEvaluation(
//   profile: PersonalityProfile, 
//   features: ExtractedFeatures, 
//   scores: GameScores,
//   // significantTrade: any // 💡 新增：传入最关键的一笔交易明细
//   significantTrade: SignificantTrade // 👈 替换 any
// ): Promise<string> {
//   console.log(">>> [STRICT DEBUG] 启动原生 Fetch 连线 DeepSeek...");
//   const start = Date.now();
  
//   const prompt = `
//     你是一位精通行为金融学与量化投资的资深导师。请根据以下数据，为玩家生成一份深度复盘报告。

//     【玩家统计数据】
//     - 最终收益率：${scores.returnRate}%
//     - 核心性格标签：${profile.label}
//     - 认知偏差：${profile.primaryBias}
//     - 决策平均耗时：${(features.avgHesitation / 1000).toFixed(2)}s
//     - 损失厌恶表现：在亏损时坚持了 ${features.lossAversionCount} 次

//     【关键交易复盘】
//     - 标的：${significantTrade.ticker}
//     - 操作：${significantTrade.action}
//     - 盈亏：${significantTrade.pnl}
//     - 当时市场新闻：${significantTrade.newsContext}

//     请按照以下板块撰写点评（总字数 250 字以内）：

//     #### 🍃 板块一：开场白 (The Prelude)
//     根据 ${scores.returnRate}% 的收益率给予专业且带点幽默的安慰或肯定。强调这只是数字浪潮中的一次模拟。

//     #### 🕵️ 板块二：人性镜像 (The Psychological Mirror)
//     结合 ${profile.primaryBias}（认知偏差），用科普的口吻解释这个心理学概念如何影响了玩家的资金曲线。

//     #### 🎯 板块三：至暗时刻 (Moment of Truth)
//     分析上面提到的 ${significantTrade.ticker} 这笔交易。指出玩家当时是被什么情绪（贪婪/恐惧/杂音）左右了，并科普一个相关的投资知识点。

//     #### 🕯️ 板块四：导师的寄语 (The Benediction)
//     针对玩家的弱点，给出一句冷酷但实用的理财箴言，重点在于"如何在不确定的波动中生存"。
//   `;

//   try {
//     // 💡 放弃 SDK，直接使用测试脚本验证成功的原生 Fetch 逻辑
//     const response = await fetch("https://api.deepseek.com/chat/completions", {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//         "Authorization": `Bearer ${process.env.LLM_ACCESS_TOKEN?.trim()}`
//       },
//       body: JSON.stringify({
//         model: "deepseek-chat",
//         messages: [
//           { role: "system", content: "你是一个洞察人性的量化金融心理学家。" },
//           { role: "user", content: prompt }
//         ],
//         stream: false
//       }),
//       // 💡 设定 15 秒硬超时
//       signal: AbortSignal.timeout(15000) 
//     });

//     if (!response.ok) {
//       const errorText = await response.text();
//       throw new Error(`HTTP ${response.status}: ${errorText}`);
//     }

//     const result = await response.json() as { 
//       choices: Array<{ message: { content: string } }> 
//     };
    
//     console.log(`>>> [SUCCESS] AI 响应耗时: ${Date.now() - start}ms`);
//     return result.choices[0].message.content;

//   } catch (error: unknown) {
//     const errorMessage = error instanceof Error ? error.message : String(error);
//     console.error(`>>> [FAIL] AI 接口崩溃: ${errorMessage}`);
    
//     return errorMessage.includes("timeout") 
//       ? "导师由于网络阻塞暂时断线，但他对你的表现报以冷笑。" 
//       : "导师由于链路波动暂时无言。";
//   }
// }

// /**
//  * 结算接口 POST 处理器
//  */
// export async function POST(request: Request): Promise<NextResponse> {
//   try {
//     const { sessionId, finalCash, initialCash } = await request.json() as {
//       sessionId: string;
//       finalCash: number;
//       initialCash: number;
//     };

//     const gameData = sessionStore[sessionId];

//     if (!gameData) {
//       return NextResponse.json({ success: false, error: "未找到会话数据" }, { status: 404 });
//     }

//     // 1. 严格提取行为特征与性格模型
//     const decisions: UserDecision[] = gameData.decisions;
//     const features: ExtractedFeatures = extractFeatures(decisions);
//     const profile: PersonalityProfile = generateProfile(features);
    
//     // 2. 统计计算
//     const avgHesitation = decisions.reduce((acc: number, d: UserDecision) => acc + d.hesitationMs, 0) / (decisions.length || 1);
//     const returnRate = (((finalCash - initialCash) / initialCash) * 100).toFixed(2);

//     const scores: GameScores = {
//       returnRate,
//       avgHesitation,
//       decisiveness: avgHesitation < 5000 ? "果断" : "犹豫"
//     };
//     // 💡 新增：寻找"至暗时刻" (亏损最大的那一笔)
//   const significantTrade = decisions.reduce((prev: UserDecision, current: UserDecision) => {
//     return (prev.pnl < current.pnl) ? prev : current;
//   }, decisions[0]);

//     // 3. 执行获取 AI 点评
//     const aiReportText = await getAIEvaluation(profile, features, scores, significantTrade);

//     const responseData = {
//       features,
//       profile,
//       rawDecisions: decisions,
//       scores,
//       aiReport: aiReportText 
//     };

//     // 4. 清理内存，防止内存泄漏
//     delete sessionStore[sessionId]; 
//     console.log(`[End API] 玩家 ${sessionId} 结算完成。`);

//     return NextResponse.json({
//       success: true,
//       data: responseData
//     });

//   } catch (error: unknown) {
//     const errMsg = error instanceof Error ? error.message : "Internal Server Error";
//     console.error("结算过程出错:", errMsg);
//     return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
//   }
// }
/**
 * 强制屏蔽代理：防止 Node.js 进程启动初期读取已失效的系统级代理
 */
process.env.HTTPS_PROXY = "";
process.env.HTTP_PROXY = "";
process.env.all_proxy = "";
process.env.ALL_PROXY = "";

import { NextResponse } from 'next/server';
import { 
  extractFeatures, 
  generateProfile, 
  ExtractedFeatures, 
  PersonalityProfile 
} from '../utils/analyzer'; 
import { sessionStore, UserDecision } from '../store'; 
import dns from 'node:dns';

// 强制 DNS 优先解析 IPv4，避开校园网常见的 IPv6 握手超时
dns.setDefaultResultOrder('ipv4first');

interface GameScores {
  returnRate: string;
  decisiveness: string;
  avgHesitation: number;
}

// 定义显著交易的接口，用于至暗时刻分析
interface SignificantTrade {
  ticker: string;
  action: string;
  pnl: number;        
  pnlRate: string;    
  newsContext: string; 
}
interface ProcessedDecision extends UserDecision {
  ticker: string;
  pnl: number;
  pnlRate?: number;
  action: "BUY" | "SELL" | "STAY";
  relatedNewsContent?: string;
}

/**
 * 生成本次游戏涉及的金融知识列表 - 专有名词科普版
 */
async function getFinancialKnowledge(
  profile: PersonalityProfile,
  scores: GameScores
): Promise<string[]> {
  console.log(">>> [DEBUG] 生成金融专有名词知识列表...");
  
  try {
    const apiUrl = "https://api-inference.modelscope.cn/v1";
    const apiModel = "Qwen/Qwen2.5-72B-Instruct";
    const apiKey = process.env.FinMindKey?.trim() 
      || process.env.MODELSCOPE_API_TOKEN?.trim() 
      || process.env.LLM_KEY?.trim()
      || process.env.ACCESS_TOKEN?.trim();
    
    if (!apiKey) {
      return getDefaultKnowledge(profile.primaryBias);
    }
    
    const prompt = `
你是一位金融学教授，请根据玩家表现出的【${profile.primaryBias}】倾向，生成5个金融专业术语的科普。

要求：
1. 每条必须是一个具体的金融专有名词（如：夏普比率、熔断机制、杠杆率、波动率微笑、均值回归等）
2. 格式："【术语名】：定义 + 一句话联系玩家表现"
3. 每条40-60字，学术但不晦涩
4. 必须包含至少2个与行为金融/投资心理相关的术语
5. 用JSON数组格式返回，例如：["【夏普比率】：衡量...","【熔断机制】：当..."]
6. 只返回JSON数组，不要其他内容

禁止：
- 禁止返回"止损"、"分散投资"等过于基础的建议
- 禁止返回"保持冷静"等心灵鸡汤
    `;
    
    const response = await fetch(`${apiUrl}/chat/completions`, {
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
        stream: false
      }),
      signal: AbortSignal.timeout(20000)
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
        return parsed.slice(0, 5);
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
    "【损失厌恶 Loss Aversion】：诺贝尔奖得主卡尼曼发现，损失带来的痛苦是同等收益快乐的2.5倍，这解释了为何散户总是"割肉难"。",
    "【锚定效应 Anchoring】：投资者会被最初获取的信息（如买入价）"锚定"，导致无法客观评估当前价值，错失最佳出场时机。",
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
  const toneHint = returnNum > 10 ? "略带赞赏但保持警醒" : returnNum < -10 ? "温和安慰但直击要害" : "中立客观带点冷幽默";
  
  const prompt = `
你是一位行为金融学导师，请为这位玩家写一段**自由体**复盘点评。

【原始数据】
收益率：${scores.returnRate}% | 性格：${profile.label} | 偏差：${profile.primaryBias}
决策耗时均值：${(features.avgHesitation / 1000).toFixed(1)}s | 亏损坚持次数：${features.lossAversionCount}
关键交易：${trade.ticker} ${trade.action} (盈亏${trade.pnlRate}%)，背景：${trade.newsContext}

【写作要求】
- 总字数 200-280 字，语气：${toneHint}
- 不要使用"板块一/二/三"这类死板结构，用自然段落流畅叙事
- 必须包含：1个针对玩家数据的个性化洞察 + 1个行为金融学概念科普 + 1句收尾箴言
- 科普内容要结合玩家的具体表现（如决策速度、坚持亏损等），不要泛泛而谈
- 箴言要有新意，避免"投资是修行"、"敬畏市场"等陈词滥调
- 可以适当调侃玩家，但要有分寸感

【禁止事项】
- 禁止出现"首先/其次/最后"、"总的来说"、"总而言之"等套话
- 禁止复读我给你的数据原文（如"您的收益率是X%"）
- 禁止使用超过2个emoji
- 禁止使用"板块"、"模块"等结构性词汇
  `;

  try {
    const apiUrl = "https://api-inference.modelscope.cn/v1";
    const apiModel = "Qwen/Qwen2.5-72B-Instruct";
    const apiKey = process.env.FinMindKey?.trim() 
      || process.env.MODELSCOPE_API_TOKEN?.trim() 
      || process.env.LLM_KEY?.trim()
      || process.env.ACCESS_TOKEN?.trim();
    
    console.log(`>>> [DEBUG] Using ModelScope API, Model: ${apiModel}, Key exists: ${!!apiKey}`);
    
    if (!apiKey) {
      throw new Error("未找到 API Token，请在创空间设置中配置 MODELSCOPE_API_TOKEN 环境变量");
    }
    
    const response = await fetch(`${apiUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: apiModel,
        messages: [
          { role: "system", content: "你是一个洞察人性的行为金融学导师，文风犀利但不刻薄，擅长用故事化的叙述帮助玩家反思。" },
          { role: "user", content: prompt }
        ],
        stream: false
      }),
      signal: AbortSignal.timeout(15000) 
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
    
    return `导师暂时无言。\n\n[调试信息] ${errorMessage}`;
  }
}

/**
 * 结算接口 POST 处理器
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const { sessionId, finalCash, initialCash } = await request.json() as {
      sessionId: string;
      finalCash: number;
      initialCash: number;
    };

    const gameData = sessionStore[sessionId];
    if (!gameData) {
      return NextResponse.json({ success: false, error: "未找到会话数据" }, { status: 404 });
    }

    const decisions: UserDecision[] = gameData.decisions;

    const processedDecisions: ProcessedDecision[] = decisions.map(d => {
      const raw = d as unknown as ProcessedDecision;
      
      return {
        ...d,
        ticker: raw.ticker || "未知标的",
        pnl: raw.pnl || 0,
        relatedNewsContent: raw.relatedNewsContent || "市场波动干扰"
      };
    });

    let worstTrade: SignificantTrade = {
      ticker: "N/A",
      action: "待观察",
      pnl: 0,
      pnlRate: "0",
      newsContext: "暂无关键背景"
    };

    if (processedDecisions.length > 0) {
      const worst = processedDecisions.reduce((prev, current) => {
        return (current.pnl < prev.pnl) ? current : prev;
      });

      worstTrade = {
        ticker: worst.ticker || "未知标的",
        action: worst.action,
        pnl: worst.pnl,
        pnlRate: ((worst.pnl / initialCash) * 100).toFixed(2),
        newsContext: worst.relatedNewsContent || "市场噪音干扰"
      };
    }

    const features: ExtractedFeatures = extractFeatures(decisions);
    const profile: PersonalityProfile = generateProfile(features);
    
    const avgHesitation = decisions.reduce((acc: number, d: UserDecision) => acc + d.hesitationMs, 0) / (decisions.length || 1);
    const returnRate = (((finalCash - initialCash) / initialCash) * 100).toFixed(2);

    const scores: GameScores = {
      returnRate,
      avgHesitation,
      decisiveness: avgHesitation < 5000 ? "果断" : "犹豫"
    };

    // 并行获取 AI 点评和金融知识
    const [aiReportText, knowledgeList] = await Promise.all([
      getAIEvaluation(profile, features, scores, worstTrade),
      getFinancialKnowledge(profile, scores)
    ]);

    const responseData = {
      features,
      profile,
      rawDecisions: decisions,
      scores,
      aiReport: aiReportText,
      knowledgeList
    };

    delete sessionStore[sessionId]; 
    console.log(`[End API] 玩家 ${sessionId} 结算完成并生成教育报告。`);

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
