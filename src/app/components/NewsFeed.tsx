// // // // import React from 'react';

// // // // const demo = [
// // // // 	'大型金融机构发布季度展望，市场情绪短暂乐观。',
// // // // 	'监管传闻触发债券收益率波动。',
// // // // 	'中型银行流动性紧张，市场开始传言“接盘”可能性。',
// // // // 	'高杠杆产品估值重估，引发连锁抛售。',
// // // // 	'散户社群出现短线追逐热点，波动性上升。',
// // // // ];

// // // // export default function NewsFeed() {
// // // // 	return (
// // // // 		<ul className="space-y-3 text-sm">
// // // // 			{demo.map((t, i) => (
// // // // 				<li key={i} className="flex items-start gap-3">
// // // // 					<div className="text-gray-400 mt-0.5">•</div>
// // // // 					<div>
// // // // 						<div className="text-[13px]">{t}</div>
// // // // 						<div className="text-xs text-gray-500 mt-1">— {Math.floor(Math.random() * 60)} 分钟前</div>
// // // // 					</div>
// // // // 				</li>
// // // // 			))}
// // // // 		</ul>
// // // // 	);
// // // // }

// // // // import React, { useState } from 'react';

// // // // const demo = [
// // // //   '大型金融机构发布季度展望，市场情绪短暂乐观。',
// // // //   '监管传闻触发债券收益率波动。',
// // // //   '中型银行流动性紧张，市场开始传言“接盘”可能性。',
// // // //   '高杠杆产品估值重估，引发连锁抛售。',
// // // //   '散户社群出现短线追逐热点，波动性上升。',
// // // // ];

// // // // export default function NewsFeed() {
// // // //   // 💡 修复核心：useState 的初始化函数只在组件挂载时执行一次
// // // //   // 这种写法符合 React 的纯度规则，不会触发 ESLint 报错
// // // //   const [newsWithFixedTime] = useState(() => 
// // // //     demo.map((text) => ({
// // // //       text,
// // // //       time: Math.floor(Math.random() * 60),
// // // //     }))
// // // //   );

// // // //   return (
// // // //     <ul className="space-y-3 text-sm">
// // // //       {newsWithFixedTime.map((item, i) => (
// // // //         <li key={i} className="flex items-start gap-3">
// // // //           <div className="text-gray-400 mt-0.5">•</div>
// // // //           <div className="flex-1">
// // // //             <div className="text-[13px] text-gray-200">{item.text}</div>
// // // //             <div className="text-xs text-gray-500 mt-1">— {item.time} 分钟前</div>
// // // //           </div>
// // // //         </li>
// // // //       ))}
// // // //     </ul>
// // // //   );
// // // // }

// // // "use client";

// // // import React from 'react';
// // // import { motion, AnimatePresence } from 'framer-motion';

// // // // 1. 💡 定义单条新闻的接口，必须与 level_config.json 结构对齐
// // // interface NewsItem {
// // //   news_id: string;
// // //   headline: string;
// // //   event_type: string;
// // //   ai_prompt: string;
// // // }

// // // // 2. 💡 更新组件，使其接受 news 数组作为 Props
// // // export default function NewsFeed({ news }: { news: NewsItem[] }) {
// // //   return (
// // //     <div className="flex flex-col gap-3">
// // //       <AnimatePresence initial={false}>
// // //         {news.map((item) => (
// // //           <motion.div
// // //             key={item.news_id}
// // //             initial={{ opacity: 0, x: 20 }}
// // //             animate={{ opacity: 1, x: 0 }}
// // //             exit={{ opacity: 0, scale: 0.95 }}
// // //             className="border-l-2 border-red-600 bg-red-950/20 p-3 rounded-r-sm"
// // //           >
// // //             <div className="flex justify-between items-center mb-1">
// // //               <span className="text-[10px] font-bold text-red-500 tracking-tighter uppercase">
// // //                 {item.event_type}
// // //               </span>
// // //             </div>
// // //             <p className="text-[13px] text-gray-200 leading-snug">
// // //               {item.headline}
// // //             </p>
// // //           </motion.div>
// // //         ))}
// // //       </AnimatePresence>
// // //       {news.length === 0 && (
// // //         <p className="text-gray-600 text-[12px] italic">等待市场信号输入...</p>
// // //       )}
// // //     </div>
// // //   );
// // // }

// // "use client";

// // import React from 'react';
// // import { motion, AnimatePresence } from 'framer-motion';

// // interface NewsItem {
// //   news_id: string;
// //   headline: string;
// //   event_type: string;
// // }

// // export default function NewsFeed({ news }: { news: NewsItem[] }) {
// //   // 💡 仅展示最新的 8 条新闻，且最新的排在最上面
// //   const displayNews = [...news].reverse().slice(0, 8);

// //   return (
// //     <div className="h-full flex flex-col gap-3 overflow-y-auto pr-2 custom-scrollbar">
// //       <AnimatePresence initial={false}>
// //         {displayNews.map((item) => (
// //           <motion.div
// //             key={item.news_id}
// //             // 💡 实时弹跳动画：从右侧滑入并放大
// //             initial={{ opacity: 0, x: 50, scale: 0.8 }}
// //             animate={{ opacity: 1, x: 0, scale: 1 }}
// //             transition={{ type: "spring", stiffness: 300, damping: 30 }}
// //             className="border-l-2 border-red-600 bg-[#1a1a1a] p-3 rounded-r-sm shadow-lg"
// //           >
// //             <div className="text-[10px] font-bold text-red-500 mb-1 uppercase tracking-tighter">
// //               {item.event_type}
// //             </div>
// //             <p className="text-[13px] text-gray-200 leading-relaxed font-medium">
// //               {item.headline}
// //             </p>
// //           </motion.div>
// //         ))}
// //       </AnimatePresence>
      
// //       {news.length === 0 && (
// //         <div className="text-gray-600 text-xs italic text-center mt-10">
// //           等待市场信号接入...
// //         </div>
// //       )}
// //     </div>
// //   );
// // }
// "use client";

// import React, { useState } from 'react';
// import { motion, AnimatePresence } from 'framer-motion';

// interface NewsItem {
//   news_id: string;
//   headline: string;
//   event_type: string;
// }

// export default function NewsFeed({ news }: { news: NewsItem[] }) {
//   const [currentPage, setCurrentPage] = useState(0);
//   const itemsPerPage = 5;

//   // 💡 因为 Page.tsx 已经是最新在前，所以这里直接切片即可
//   const totalPages = Math.ceil(news.length / itemsPerPage);
//   const displayNews = news.slice(currentPage * itemsPerPage, (currentPage + 1) * itemsPerPage);

//   return (
//     <div className="h-full flex flex-col">
//       <div className="flex-1 flex flex-col gap-3 overflow-y-auto pr-2 custom-scrollbar">
//         <AnimatePresence initial={false} mode="popLayout">
//           {displayNews.map((item) => (
//             <motion.div
//               key={item.news_id}
//               initial={{ opacity: 0, y: -20 }}
//               animate={{ opacity: 1, y: 0 }}
//               exit={{ opacity: 0, x: -20 }}
//               className="border-l-2 border-red-600 bg-[#1a1a1a] p-3 rounded-r-sm shadow-lg shrink-0"
//             >
//               <div className="text-[10px] font-bold text-red-500 mb-1 uppercase tracking-tighter">
//                 {item.event_type}
//               </div>
//               <p className="text-[13px] text-gray-200 leading-relaxed font-medium">
//                 {item.headline}
//               </p>
//             </motion.div>
//           ))}
//         </AnimatePresence>
        
//         {news.length === 0 && (
//           <div className="text-gray-600 text-xs italic text-center mt-10">等待信号接入...</div>
//         )}
//       </div>

//       {/* 分页控制栏 */}
//       {totalPages > 1 && (
//         <div className="mt-4 flex items-center justify-between border-t border-[#1f1f1f] pt-3 px-1">
//           <button 
//             disabled={currentPage === 0}
//             onClick={() => setCurrentPage(p => p - 1)}
//             className="text-[10px] text-gray-400 hover:text-white disabled:opacity-30 transition-colors"
//           >
//             ← 较新
//           </button>
//           <span className="text-[10px] text-gray-500 font-mono">
//             {currentPage + 1} / {totalPages}
//           </span>
//           <button 
//             disabled={currentPage >= totalPages - 1}
//             onClick={() => setCurrentPage(p => p + 1)}
//             className="text-[10px] text-gray-400 hover:text-white disabled:opacity-30 transition-colors"
//           >
//             较旧 →
//           </button>
//         </div>
//       )}
//     </div>
//   );
// }
"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface NewsItem {
  news_id: string;
  headline: string;
  event_type: string;
  displayKey?: string; // 💡 可选字段，用于唯一标识新闻项
  ai_prompt?: string; // 💡 可选字段，AI 导师提示
}

export default function NewsFeed({ news }: { news: NewsItem[] }) {
  const [currentPage, setCurrentPage] = useState(0);
  // 💡 记录上一次的新闻长度，用于判断是否需要重置页码
  const [prevNewsLength, setPrevNewsLength] = useState(news.length); 

  const itemsPerPage = 5; // 💡 严格控制每页展示 5 条

  // 💡 核心修复：在渲染逻辑中直接调整状态，避开 useEffect 级联渲染报错
  // 当新闻数组长度发生变化（意味着有新消息进入）时，自动回到第一页
  if (news.length !== prevNewsLength) {
    setPrevNewsLength(news.length);
    setCurrentPage(0);
  }

  const totalPages = Math.ceil(news.length / itemsPerPage);
  // 💡 截取当前页需要显示的 5 条新闻
  const displayNews = news.slice(currentPage * itemsPerPage, (currentPage + 1) * itemsPerPage);

  return (
    <div className="h-full flex flex-col justify-between">
      {/* 新闻展示区域 */}
      <div className="flex-1 flex flex-col gap-3 overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout">
          {displayNews.map((item,index) => (
            <motion.div
// 💡 必须使用 displayKey 确保唯一性，避免地产新闻霸屏
              key={item.displayKey || item.news_id} 
              initial={{ opacity: 0, x: 50, scale: 0.9 }}
              animate={{ 
                opacity: 1, 
                x: 0, 
                scale: 1,
                // 💡 增加视觉反馈：如果是最新的一条，产生两次“红-黑”交替闪烁
                backgroundColor: (index === 0 && currentPage === 0) ? ["#1a1a1a", "#450a0a", "#1a1a1a", "#450a0a", "#1a1a1a"] : "#1a1a1a"
              }}
              exit={{ opacity: 0, x: -20, scale: 0.95 }}
              transition={{ // 1. 💡 设置默认的弹簧效果（用于 x, opacity, scale）
					type: "spring", 
					stiffness: 300, 
					damping: 25,
					
					// 2. 💡 为 backgroundColor 单独定义过渡逻辑，解决 Runtime Error
					backgroundColor: {
					type: "tween",      // 关键：改用补间动画以支持多个关键帧
					duration: 1.2,      // 闪烁总时长
					ease: "easeInOut",
					times: [0, 0.25, 0.5, 0.75, 1] // 每个颜色点的时间分布
					} }}
              className="border-l-2 border-red-600 bg-[#1a1a1a] p-3 rounded-r-sm shadow-md relative group"
            >
              {/* 最新标记 */}
              {index === 0 && currentPage === 0 && (
                <div className="absolute top-0 right-0 bg-red-600 text-[8px] px-1 text-white font-black animate-pulse">
                  NEW SIGNAL
                </div>
              )}
              
              <div className="text-[10px] font-bold text-red-500 mb-1 uppercase tracking-tighter opacity-80">
                {item.event_type}
              </div>
              <p className="text-[13px] text-gray-200 leading-snug font-medium">
                {item.headline}
              </p>
              
              {/* 💡 可选：在中性或轻微利好中也显示 AI 导师的提示 */}
              {item.ai_prompt && (
                <div className="mt-2 text-[11px] text-gray-500 italic border-t border-white/5 pt-1 group-hover:text-gray-300 transition-colors">
                  “ {item.ai_prompt.length > 40 ? item.ai_prompt.slice(0, 37) + '...' : item.ai_prompt} ”
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        
        {news.length === 0 && (
          <div className="text-gray-600 text-xs italic text-center mt-10">
            等待市场信号接入...
          </div>
        )}
      </div>

      {/* 💡 分页控制栏 */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between border-t border-[#1f1f1f] pt-3">
          <button 
            disabled={currentPage === 0}
            onClick={() => setCurrentPage(p => p - 1)}
            className="px-2 py-1 text-[11px] text-gray-400 hover:text-white disabled:opacity-20 transition-all font-bold"
          >
            ◀ PREV
          </button>
          
          <div className="flex gap-1">
            <span className="text-[10px] text-blue-500 font-mono">PAGE</span>
            <span className="text-[10px] text-gray-100 font-mono">{currentPage + 1}</span>
            <span className="text-[10px] text-gray-500 font-mono">/</span>
            <span className="text-[10px] text-gray-500 font-mono">{totalPages}</span>
          </div>

          <button 
            disabled={currentPage >= totalPages - 1}
            onClick={() => setCurrentPage(p => p + 1)}
            className="px-2 py-1 text-[11px] text-gray-400 hover:text-white disabled:opacity-20 transition-all font-bold"
          >
            NEXT ▶
          </button>
        </div>
      )}
    </div>
  );
}