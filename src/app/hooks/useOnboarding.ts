import { useEffect, useRef } from 'react';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';

export default function useOnboarding(mounted: boolean, setIsPaused?: (paused: boolean) => void) {
  const driverRef = useRef<ReturnType<typeof driver> | null>(null);

  const startOnboarding = () => {
    // 💡 暂停游戏
    if (setIsPaused) setIsPaused(true);

    const driverObj = driver({
      showProgress: true,
      animate: true,
      doneBtnText: "立即开始",
      nextBtnText: "下一步",
      prevBtnText: "上一步",
      steps: [
        { 
          element: '#root', 
          popover: { 
            title: '🧠 欢迎来到 FinMind', 
            description: '这是一场关于人性与贪婪的心理博弈。你将在接下来的几分钟内，穿越回金融危机的风暴眼。<br/><br/><strong>目标：</strong>不仅要活下去，还要战胜你的本能。' 
          } 
        },
        { 
          element: '#onboarding-top-dashboard', 
          popover: { 
            title: '💰 资产看板', 
            description: '实时监控你的<strong>现金流</strong>与<strong>总收益率</strong>。当数字变红时，意味着你正在经历痛苦的亏损。' 
          } 
        },
        { 
          element: '#onboarding-market-chart', 
          popover: { 
            title: '📈 市场全景与 AI 预警', 
            description: '这是你的战场。K线图下方会随机触发 <strong>AI 风险顾问</strong> 的弹窗提示（如：追高警告、止损建议）。<br/>请密切留意图表下方的悬浮气泡！' 
          } 
        },
        { 
          element: '#onboarding-news-feed', 
          popover: { 
            title: '⚡ 实时情报流', 
            description: '这里充斥着真相与谎言。<strong>最新的重大信号</strong>会闪烁红光。<br/>学会区分“噪音”与“信号”是获胜的关键。' 
          } 
        },
        { 
          element: '#onboarding-trade-console', 
          popover: { 
            title: '🎮 交易控制台', 
            description: '极速下单区域。<br/>• <strong>25% / 50% / 100%</strong>：快速调整仓位。<br/>• <strong>Buy/Sell</strong>：不要犹豫，机会稍纵即逝。' 
          } 
        },
        { 
          element: 'button.bg-red-600', // Targeting the terminate button
          popover: { 
            title: '📊 生成心理画像', 
            description: '游戏建议时长 3 分钟以上。<br/>当你觉得足够了，点击这里结束游戏，AI 将为你生成一份深度的<strong>投资心理学分析报告</strong>。' 
          } 
        },
      ],
      onDestroyed: () => {
        localStorage.setItem('finmind_onboarding_completed_v2', 'true');
        // 💡 恢复游戏
        if (setIsPaused) setIsPaused(false);
      }
    });

    driverRef.current = driverObj;
    driverObj.drive();
  };

  useEffect(() => {
    if (!mounted) return;

    // 💡 强制每次都显示引导，不再检查 localStorage
    // const hasSeenOnboarding = localStorage.getItem('finmind_onboarding_completed_v2');
    // if (hasSeenOnboarding) {
    //   if (setIsPaused) setIsPaused(false);
    //   return;
    // }

    // Delay slightly to ensure elements are mounted and painted
    const timer = setTimeout(() => {
      startOnboarding();
    }, 1000);

    return () => clearTimeout(timer);

  }, [mounted]);

  return { startOnboarding };
}
