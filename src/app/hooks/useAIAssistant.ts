import { useState, useCallback, useRef } from 'react';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface GameContext {
  currentPrice: number;
  cash: number;
  positionSize: number;
  plPercent: number | null;
  gameTime: number;
}

interface UseAIAssistantOptions {
  onOpen?: () => void;
  onClose?: () => void;
}

export default function useAIAssistant(options: UseAIAssistantOptions = {}) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: '你好！我是你的AI交易助手 💡\n\n我可以帮你：\n• 解释沪深300指数和K线图\n• 分析新闻对市场的影响\n• 解答交易操作问题\n• 科普行为金融学知识\n\n有什么想问的吗？',
      timestamp: Date.now()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const openChat = useCallback(() => {
    setIsOpen(true);
    options.onOpen?.();
  }, [options]);

  const closeChat = useCallback(() => {
    setIsOpen(false);
    options.onClose?.();
  }, [options]);

  const toggleChat = useCallback(() => {
    if (isOpen) {
      closeChat();
    } else {
      openChat();
    }
  }, [isOpen, openChat, closeChat]);

  const sendMessage = useCallback(async (content: string, gameContext?: GameContext) => {
    if (!content.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      role: 'user',
      content: content.trim(),
      timestamp: Date.now()
    };

    setMessages((prev: ChatMessage[]) => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/ai-assistant/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messages: [
            ...messages.map((m: ChatMessage) => ({ role: m.role, content: m.content })),
            { role: 'user', content: content.trim() }
          ],
          gameContext
        })
      });

      const result = await response.json();

      if (result.success && result.data) {
        const assistantMessage: ChatMessage = {
          role: 'assistant',
          content: result.data.message,
          timestamp: Date.now()
        };
        setMessages((prev: ChatMessage[]) => [...prev, assistantMessage]);
      } else {
        throw new Error(result.error || '请求失败');
      }
    } catch (error) {
      console.error('AI助手请求失败:', error);
      const errorMessage: ChatMessage = {
        role: 'assistant',
        content: '抱歉，我暂时无法回答。请稍后再试。',
        timestamp: Date.now()
      };
      setMessages((prev: ChatMessage[]) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [messages, isLoading]);

  const clearMessages = useCallback(() => {
    setMessages([
      {
        role: 'assistant',
        content: '你好！我是你的AI交易助手 💡\n\n我可以帮你：\n• 解释沪深300指数和K线图\n• 分析新闻对市场的影响\n• 解答交易操作问题\n• 科普行为金融学知识\n\n有什么想问的吗？',
        timestamp: Date.now()
      }
    ]);
  }, []);

  return {
    isOpen,
    messages,
    inputValue,
    setInputValue,
    isLoading,
    openChat,
    closeChat,
    toggleChat,
    sendMessage,
    clearMessages,
    messagesEndRef
  };
}
