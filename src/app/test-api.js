// test-api.js
import { OpenAI } from 'openai';

// 强制清除当前进程代理
delete process.env.http_proxy;
delete process.env.https_proxy;
delete process.env.HTTP_PROXY;
delete process.env.HTTPS_PROXY;

const client = new OpenAI({
  baseURL: process.env.LLM_API_URL || "https://api.deepseek.com",
  apiKey: process.env.LLM_KEY, // 从环境变量加载 API Key
});

async function test() {
  console.log(">>> 正在进行 Node.js 纯净环境测试...");
  try {
    const start = Date.now();
    const completion = await client.chat.completions.create({
      model: "deepseek-chat",
      messages: [{ role: "user", content: "hi" }],
    });
    console.log(`>>> 成功！耗时: ${Date.now() - start}ms`);
    console.log("内容:", completion.choices[0].message.content);
  } catch (e) {
    console.error(">>> 失败:", e.message);
  }
}

test();