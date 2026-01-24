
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
//     针对玩家的弱点，给出一句冷酷但实用的理财箴言，重点在于“如何在不确定的波动中生存”。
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
//     // 💡 新增：寻找“至暗时刻” (亏损最大的那一笔)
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
 * 💡 强制屏蔽代理：防止 Node.js 进程启动初期读取已失效的系统级代理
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

// 💡 强制 DNS 优先解析 IPv4，避开校园网常见的 IPv6 握手超时
dns.setDefaultResultOrder('ipv4first');

interface GameScores {
  returnRate: string;
  decisiveness: string;
  avgHesitation: number;
}

// 💡 定义显著交易的接口，用于“板块三”的至暗时刻分析
interface SignificantTrade {
  ticker: string;
  action: string;
  pnl: number;        
  pnlRate: string;    
  newsContext: string; 
}
interface ProcessedDecision extends UserDecision {
  ticker: string;             // 👈 补上这个属性
  pnl: number;                // 盈亏金额
  pnlRate?: number;           // 盈亏率
  // action: string;             // 动作 (买入/卖出)
  action: "BUY" | "SELL" | "STAY";
  relatedNewsContent?: string; // 新闻背景
}

/**
 * 生成本次游戏涉及的金融知识列表
 */
async function getFinancialKnowledge(
  profile: PersonalityProfile,
  scores: GameScores
): Promise<string[]> {
  console.log(">>> [DEBUG] 生成金融知识列表...");
  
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
      根据玩家在模拟交易中表现出的认知偏差【${profile.primaryBias}】和收益率【${scores.returnRate}%】，
      请生成5条与本次游戏相关的金融知识点。
      
      要求：
      1. 每条知识点30-50字，简洁易懂
      2. 包含行为金融学概念科普
      3. 包含实用的投资策略建议
      4. 用JSON数组格式返回，例如：["知识点1", "知识点2", ...]
      5. 只返回JSON数组，不要其他内容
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
          { role: "system", content: "你是金融教育专家，擅长用通俗语言解释复杂的金融概念。只返回JSON数组格式。" },
          { role: "user", content: prompt }
        ],
        stream: false
      }),
      signal: AbortSignal.timeout(20000) // 增加到20秒，减少超时
    });
    
    if (!response.ok) {
      return getDefaultKnowledge(profile.primaryBias);
    }
    
    const result = await response.json() as { 
      choices: Array<{ message: { content: string } }> 
    };
    
    const content = result.choices[0].message.content.trim();
    // 尝试解析 JSON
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
 * 默认金融知识（当 API 失败时使用）
 */
function getDefaultKnowledge(bias: string): string[] {
  const baseKnowledge = [
    "损失厌恶：人们对损失的痛苦感受约是同等收益快乐的2倍，这导致投资者常常死守亏损仓位。",
    "锚定效应：投资者容易被买入价格'锚定'，忽视市场基本面变化，错失止损或加仓时机。",
    "确认偏差：我们倾向于寻找支持自己观点的信息，忽略相反证据，导致决策盲区。",
    "羊群效应：跟随大众买卖看似安全，但往往在市场顶部追高、底部杀跌。",
    "止损策略：设定固定比例（如8%）的止损线，用纪律战胜情绪，保护本金。"
  ];
  
  // 根据玩家的认知偏差，调整知识点顺序
  if (bias.includes("损失厌恶")) {
    return [baseKnowledge[0], baseKnowledge[4], ...baseKnowledge.slice(1, 4)];
  } else if (bias.includes("锚定")) {
    return [baseKnowledge[1], baseKnowledge[4], baseKnowledge[0], baseKnowledge[2], baseKnowledge[3]];
  }
  return baseKnowledge;
}

/**
 * AI 评价生成函数：采用四板块教育复盘架构
 */
async function getAIEvaluation(
  profile: PersonalityProfile, 
  features: ExtractedFeatures, 
  scores: GameScores,
  trade: SignificantTrade 
): Promise<string> {
  console.log(">>> [STRICT DEBUG] 启动教育复盘模式 Fetch...");
  const start = Date.now();
  
  const prompt = `
    你是一位精通行为金融学与量化投资的资深导师。请根据以下数据，为玩家生成一份深度复盘报告。

    【玩家统计数据】
    - 最终收益率：${scores.returnRate}%
    - 核心性格标签：${profile.label}
    - 认知偏差：${profile.primaryBias}
    - 决策平均耗时：${(features.avgHesitation / 1000).toFixed(2)}s
    - 损失厌恶表现：在亏损时坚持了 ${features.lossAversionCount} 次

    【关键交易复盘 (至暗时刻)】
    - 标的：${trade.ticker}
    - 操作：${trade.action}
    - 该笔盈亏：${trade.pnlRate}%
    - 触发环境：${trade.newsContext}

    请按照以下板块撰写点评（总字数 250 字以内，语气幽默且专业）：

     🍃 导师的开场白 :
    根据 ${scores.returnRate}% 的收益率给予专业且带点幽默的安慰或肯定。强调模拟环境是试错的最好沙盒。

     🕵️ 人性镜像 :
    科普行为金融学概念：结合 ${profile.primaryBias}，解释该心理偏差如何具体影响了玩家的资金曲线。

     🎯 决策高光/至暗时刻 :
    分析那笔 ${trade.ticker} 的操作。指出玩家当时是否被杂音干扰，并科普一个相关的投资知识点（如止损策略、信噪比或沉没成本）。

     🕯️ 导师的寄语 :
    给出一句理财箴言，强调“投资不是为了证明聪明，而是为了修炼自律”。
  `;

  try {
    // 魔搭创空间推理 API 配置
    const apiUrl = "https://api-inference.modelscope.cn/v1";
    const apiModel = "Qwen/Qwen2.5-72B-Instruct"; // 魔搭免费可用的模型
    // 尝试多个可能的环境变量名（包括用户自定义的 FinMindKey）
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
          { role: "system", content: "你是一个洞察人性的量化金融心理学家，旨在通过复盘教导玩家。" },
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
    
    // 临时显示具体错误信息以便调试
    return `🕯️ 导师寄语\n导师暂时无言。\n\n[调试信息] ${errorMessage}`;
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

    // ✅ 修复 1: 必须先声明 decisions 变量
    const decisions: UserDecision[] = gameData.decisions;

    // ✅ 修复 2: 安全地处理 ProcessedDecision
    // 如果你的 store 里存的时候没有 pnl，这里需要手动 map 出来，否则 reduce 会报错
    const processedDecisions: ProcessedDecision[] = decisions.map(d => {
      // 💡 关键：使用强制类型转换（非 any）来获取可能隐藏在数据中的 ticker
      const raw = d as unknown as ProcessedDecision;
      
      return {
        ...d, // 继承 action, hesitationMs, currentPrice 等原始属性
        ticker: raw.ticker || "未知标的", // 补齐缺失的 ticker
        pnl: raw.pnl || 0,                 // 补齐 pnl
        relatedNewsContent: raw.relatedNewsContent || "市场波动干扰" // 补齐新闻背景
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
      // 💡 使用严格类型的 reduce 寻找 PnL 最低值
      const worst = processedDecisions.reduce((prev, current) => {
        return (current.pnl < prev.pnl) ? current : prev;
      });

      worstTrade = {
        ticker: worst.ticker || "未知标的",
        action: worst.action,
        pnl: worst.pnl,
        // 💡 盈亏率公式: $$ PnL\_Rate = \frac{PnL}{Initial\_Cash} \times 100\% $$
        pnlRate: ((worst.pnl / initialCash) * 100).toFixed(2),
        newsContext: worst.relatedNewsContent || "市场噪音干扰"
      };
    }

    // 2. 提取特征（使用原始 decisions）
    const features: ExtractedFeatures = extractFeatures(decisions);
    const profile: PersonalityProfile = generateProfile(features);
    
    // 3. 统计计算
    const avgHesitation = decisions.reduce((acc: number, d: UserDecision) => acc + d.hesitationMs, 0) / (decisions.length || 1);
    const returnRate = (((finalCash - initialCash) / initialCash) * 100).toFixed(2);

    const scores: GameScores = {
      returnRate,
      avgHesitation,
      decisiveness: avgHesitation < 5000 ? "果断" : "犹豫"
    };

    // 4. 并行获取教育型 AI 点评和金融知识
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
      knowledgeList // 新增：金融知识列表
    };

    // 5. 清理内存，防止内存泄漏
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