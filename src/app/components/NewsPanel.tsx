import React from 'react';
import NewsFeed from './NewsFeed';
import { NewsDetail } from './BreakingNewsModal';

interface NewsPanelProps {
  news: NewsDetail[];
  id?: string;
}

export default function NewsPanel({ news, id }: NewsPanelProps) {
  return (
    <div id={id} className="flex-1 border border-[#1f1f1f] bg-[#0d0d0d] overflow-hidden flex flex-col min-h-[300px]">
      <div className="px-4 py-2 border-b border-[#1f1f1f] bg-[#141414] text-xs font-bold text-red-500 flex justify-between uppercase">
        <span className="animate-pulse">Live Feed</span>
        <span className="text-gray-600 font-normal">Buffer ({news.length})</span>
      </div>
      <div className="flex-1 p-3 overflow-hidden">
        <NewsFeed news={news} /> 
      </div>
    </div>
  );
}
