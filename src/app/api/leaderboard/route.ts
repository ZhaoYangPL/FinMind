import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { LeaderboardEntry, LeaderboardUploadPayload } from '@/app/types/game';

// 排行榜数据文件路径
const DATA_DIR = path.join(process.cwd(), 'data');
const LEADERBOARD_FILE = path.join(DATA_DIR, 'leaderboard.json');

const MOCK_LEADERBOARD: LeaderboardEntry[] = [
  {
    id: 'mock_001',
    nickname: 'Weekend',
    returnRate: 6.8,
    gameTime: 432,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString()
  },
  {
    id: 'mock_002',
    nickname: '小豆子',
    returnRate: 3.4,
    gameTime: 335,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString()
  },
  {
    id: 'mock_003',
    nickname: '魔丸',
    returnRate: 1.2,
    gameTime: 182,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString()
  }
];

// 确保数据目录存在
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

// 读取排行榜数据
function readLeaderboard(): LeaderboardEntry[] {
  try {
    ensureDataDir();
    if (fs.existsSync(LEADERBOARD_FILE)) {
      const data = fs.readFileSync(LEADERBOARD_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
    return MOCK_LEADERBOARD;
  } catch (error) {
    console.error('读取排行榜数据失败:', error);
    return MOCK_LEADERBOARD;
  }
}

// 写入排行榜数据
function writeLeaderboard(data: LeaderboardEntry[]): boolean {
  try {
    ensureDataDir();
    fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (error) {
    console.error('写入排行榜数据失败:', error);
    return false;
  }
}

// 生成唯一ID
function generateId(): string {
  return `player_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// GET: 获取排行榜数据
export async function GET() {
  try {
    const leaderboard = readLeaderboard();
    
    // 按收益率从高到低排序，收益率相同时按时间排序（先完成游戏的排名更高）
    const sortedLeaderboard = leaderboard.sort((a, b) => {
      if (b.returnRate !== a.returnRate) {
        return b.returnRate - a.returnRate;  // 收益率高的排前面
      }
      // 收益率相同时，先完成游戏的排前面（时间早的排前面）
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
    
    // 只返回前100名
    const top100 = sortedLeaderboard.slice(0, 100);
    
    return NextResponse.json({
      success: true,
      data: top100
    });
  } catch (error) {
    console.error('获取排行榜失败:', error);
    return NextResponse.json({
      success: false,
      error: '获取排行榜失败'
    }, { status: 500 });
  }
}

// POST: 上传排行榜数据
export async function POST(request: Request) {
  try {
    const payload = await request.json() as LeaderboardUploadPayload;
    const { nickname, returnRate, gameTime } = payload;
    
    // 验证数据
    if (!nickname || typeof nickname !== 'string') {
      return NextResponse.json({
        success: false,
        error: '昵称不能为空'
      }, { status: 400 });
    }
    
    // 验证游戏时长至少3分钟（180秒）
    if (gameTime < 180) {
      return NextResponse.json({
        success: false,
        error: '游戏时长不足3分钟，无法参与排名'
      }, { status: 400 });
    }
    
    // 验证昵称长度
    const trimmedNickname = nickname.trim();
    if (trimmedNickname.length === 0 || trimmedNickname.length > 20) {
      return NextResponse.json({
        success: false,
        error: '昵称长度需要在1-20个字符之间'
      }, { status: 400 });
    }
    
    // 读取现有排行榜
    const leaderboard = readLeaderboard();
    
    // 🏆 检查昵称是否已存在（不区分大小写）
    const nicknameExists = leaderboard.some(
      entry => entry.nickname.toLowerCase() === trimmedNickname.toLowerCase()
    );
    if (nicknameExists) {
      return NextResponse.json({
        success: false,
        error: '该昵称已被使用，请换一个昵称'
      }, { status: 400 });
    }
    
    // 创建新条目
    const newEntry: LeaderboardEntry = {
      id: generateId(),
      nickname: trimmedNickname,
      returnRate,
      gameTime,
      createdAt: new Date().toISOString()
    };
    
    // 添加到排行榜
    leaderboard.push(newEntry);
    
    // 🏆 按收益率排序，收益率相同时按时间排序（先完成游戏的排名更高）
    const sortedLeaderboard = leaderboard.sort((a, b) => {
      if (b.returnRate !== a.returnRate) {
        return b.returnRate - a.returnRate;  // 收益率高的排前面
      }
      // 收益率相同时，先完成游戏的排前面（时间早的排前面）
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
    
    const rank = sortedLeaderboard.findIndex(e => e.id === newEntry.id) + 1;
    
    // 只保留前100名
    const top100 = sortedLeaderboard.slice(0, 100);
    
  // 写入文件（失败时降级为内存数据，不影响返回）
  const persisted = writeLeaderboard(top100);
    
    console.log(`[Leaderboard] 新玩家上榜: ${trimmedNickname}, 收益率: ${returnRate}%, 排名: #${rank}`);
    
    return NextResponse.json({
      success: true,
      rank,
      data: top100,
      persisted
    });
  } catch (error) {
    console.error('上传排行榜失败:', error);
    return NextResponse.json({
      success: false,
      error: '上传排行榜失败'
    }, { status: 500 });
  }
}
