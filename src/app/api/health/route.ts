import { NextResponse } from 'next/server';

export async function GET() {
  const hasKey = !!(process.env.FinMindKey || process.env.APIKey || process.env.MODELSCOPE_API_TOKEN || process.env.LLM_KEY || process.env.ACCESS_TOKEN);
  
  if (!hasKey) {
    return NextResponse.json(
      { status: 'error', message: 'Missing API Key' },
      { status: 503 }
    );
  }

  return NextResponse.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
}
