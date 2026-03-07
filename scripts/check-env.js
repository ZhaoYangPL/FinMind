import fs from 'fs';
import path from 'path';

console.log('🔍 Starting environment check...');

// 1. Check Environment Variables
const hasKey = !!(process.env.APIKey || process.env.FinMindKey || process.env.MODELSCOPE_API_TOKEN || process.env.LLM_KEY || process.env.ACCESS_TOKEN);
if (!hasKey) {
  console.warn('⚠️ No API key found at build stage, will rely on runtime environment variable injection.');
} else {
  console.log('✅ Environment variable check passed (API Key found).');
}

// 2. Check level_config.json
// The script is run from project root, so path is src/level_config.json
const configPath = path.join(process.cwd(), 'src', 'app', 'level_config.json');

if (!fs.existsSync(configPath)) {
  console.error(`❌ Error: Configuration file not found at ${configPath}`);
  process.exit(1);
} else {
  console.log('✅ Configuration file check passed (level_config.json found).');
}

console.log('🎉 All checks passed!');
