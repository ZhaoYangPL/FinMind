/**
 * AI 助手聊天 API
 * 为玩家提供实时的金融交易问题解答
 */
process.env.HTTPS_PROXY = "";
process.env.HTTP_PROXY = "";
process.env.all_proxy = "";
process.env.ALL_PROXY = "";

import { NextResponse } from 'next/server';
import dns from 'node:dns';

dns.setDefaultResultOrder('ipv4first');

const MODEL_ID = "Qwen/Qwen3-1.7B";
const DEFAULT_API_URL = "https://api-inference.modelscope.cn/v1";
const DEFAULT_TIMEOUT_MS = 60000;

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface ChatRequest {
  messages: ChatMessage[];
  gameContext?: {
    currentPrice: number;
    cash: number;
    positionSize: number;
    plPercent: number | null;
    gameTime: number;
  };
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

function resolveTimeoutMs(): number {
  const raw = process.env.LLM_TIMEOUT_MS?.trim();
  const parsed = raw ? Number(raw) : NaN;
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_TIMEOUT_MS;
  return Math.max(parsed, 5000);
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: ChatRequest = await request.json();
    const { messages, gameContext } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { success: false, error: "消息不能为空" },
        { status: 400 }
      );
    }

    const apiUrl = resolveApiUrl();
    const apiKey = process.env.FinMindKey?.trim()
      || process.env.APIKey?.trim()
      || process.env.MODELSCOPE_API_TOKEN?.trim()
      || process.env.LLM_KEY?.trim()
      || process.env.ACCESS_TOKEN?.trim();

    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: "API 密钥未配置" },
        { status: 500 }
      );
    }

    // 构建系统提示词
    let systemPrompt = `你是一位专业的金融交易助手，专门帮助玩家理解 FinMind 交易模拟游戏。

【你的职责】
1. 解答关于沪深300指数、K线图、交易操作的问题
2. 解释游戏中的新闻事件对市场的影响
3. 提供基础的交易策略建议（但不要替玩家做决策）
4. 解释行为金融学概念，如损失厌恶、锚定效应等

【回答风格】
- 简洁明了，避免过于学术化的术语
- 用通俗易懂的语言解释复杂概念
- 鼓励玩家独立思考，不要直接给出买卖建议
- 可以适当使用emoji增加亲和力

【限制】
- 不要替玩家决定买入或卖出
- 不要预测具体的价格走势
- 保持中立客观，不提供投资建议`;

    // 如果有游戏上下文，添加到系统提示词
    if (gameContext) {
      systemPrompt += `\n\n【当前游戏状态】\n`;
      systemPrompt += `- 当前价格: ${gameContext.currentPrice.toFixed(2)}\n`;
      systemPrompt += `- 现金: ¥${gameContext.cash.toLocaleString()}\n`;
      systemPrompt += `- 持仓: ${gameContext.positionSize} 份\n`;
      if (gameContext.plPercent !== null) {
        systemPrompt += `- 盈亏率: ${gameContext.plPercent.toFixed(2)}%\n`;
      }
      systemPrompt += `- 游戏时间: ${Math.floor(gameContext.gameTime / 60)}分${gameContext.gameTime % 60}秒\n`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), resolveTimeoutMs());

    try {
      const response = await fetch(`${apiUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: MODEL_ID,
          messages: [
            { role: "system", content: systemPrompt },
            ...messages
          ],
          stream: false,
          enable_thinking: false
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`AI API 错误: ${response.status} - ${errorText}`);
        return NextResponse.json(
          { success: false, error: `API 请求失败: ${response.status}` },
          { status: 500 }
        );
      }

      const result = await response.json() as {
        choices: Array<{ message: { content: string } }>;
      };

      const assistantMessage = result.choices[0]?.message?.content || "抱歉，我暂时无法回答这个问题。";

      return NextResponse.json({
        success: true,
        data: {
          message: assistantMessage,
          role: "assistant"
        }
      });

    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "未知错误";
    console.error("AI 助手 API 错误:", errorMessage);
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
