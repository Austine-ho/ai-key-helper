// 比較表資料：數字取自各家官方文件，改這裡就會同步更新畫面。
// 每次核對官方頁面後，記得改 UPDATED。

export const UPDATED = '2026-12-06';

export interface LlmRow {
  id: 'groq' | 'gemini' | 'openrouter';
  name: string;
  oneLine: string;
  quota: string; // 免費請求次數
  quotaSrc: string;
  vision: { ok: boolean; text: string };
  card: string; // 要不要信用卡
  models: string; // 推薦用的免費模型
  bestFor: string;
  watchOut: string;
}

export const llmRows: LlmRow[] = [
  {
    id: 'groq',
    name: 'Groq',
    oneLine: '回答超快，最適合新手第一把 Key',
    quota: '每天約 1,000 次、每分鐘 30 次（依模型不同）',
    quotaSrc: 'https://console.groq.com/docs/rate-limits',
    vision: { ok: true, text: '可以，但只有預覽版模型 <code>qwen/qwen3.8-27b</code>（一次最多 3 張圖）' },
    card: '不用',
    models: '<code>openai/gpt-oss-20b</code>（快）<br><code>openai/gpt-oss-120b</code>（比較聰明）',
    bestFor: '做聊天機器人、要很快回話、以文字為主',
    watchOut: '看圖片的模型還在預覽，不保證一直都在',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    oneLine: '看圖片最穩，用 Google 帳號就能申請',
    quota: 'Google 沒公布固定數字，依模型和帳號不同，到 AI Studio「額度」頁查看',
    quotaSrc: 'https://aistudio.google.com/rate-limit',
    vision: { ok: true, text: '可以，免費模型就能看圖片（也能看影片、聽聲音）' },
    card: '不用',
    models: '<code>gemini-3.5-flash-lite</code>（免費、看得懂圖）',
    bestFor: '拍照辨識、看截圖、讀文件、中文問答',
    watchOut: '免費版的對話內容可能被 Google 拿去改進產品，不要放個資或機密',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    oneLine: '一把 Key 試很多家模型，可以一鍵連結',
    quota: '免費模型每天 50 次、每分鐘 20 次',
    quotaSrc: 'https://openrouter.ai/docs/api-reference/limits',
    vision: { ok: true, text: '部分免費模型可以，例如 <code>google/gemma-4-31b-it:free</code>' },
    card: '不用',
    models: '<code>openrouter/free</code>（自動挑免費模型）<br>或名字有 <code>:free</code> 的模型',
    bestFor: '想比較不同模型、當 Groq／Gemini 用完時的備胎',
    watchOut: '免費次數最少；免費模型清單常變動，只選名字有 :free 的才不會扣錢',
  },
];

export const scenarios: { need: string; pick: string; why: string; to: string }[] = [
  { need: '第一次用，只想先讓 AI 會聊天', pick: 'Groq', why: '申請最簡單、回答最快、每天 1,000 次夠用', to: 'groq' },
  { need: '要讓 AI 看照片、截圖、文件', pick: 'Google Gemini', why: '免費模型就能看圖，辨識最穩', to: 'gemini' },
  { need: '想試試不同家的 AI 誰比較好', pick: 'OpenRouter', why: '一把 Key 換模型只要改名字', to: 'openrouter' },
  { need: '每天要用很多次', pick: 'Groq ＋ Gemini 都申請', why: '兩家額度分開算，一家用完換另一家', to: 'groq' },
];

// ---------- 聲音：ElevenLabs ----------
export const voicePlans: { name: string; price: string; credits: string; note: string }[] = [
  { name: 'Free 免費', price: 'US$0', credits: '每月 10,000 credits', note: '約 10 分鐘語音（用 Flash 模型約 20 分鐘）；不含商用授權；API 不能用「聲音庫」裡別人分享的聲音' },
  { name: 'Starter', price: 'US$6／月', credits: '每月 30,000 credits', note: '含商用授權、可以複製自己的聲音（Instant Voice Cloning）' },
  { name: 'Creator', price: 'US$22／月', credits: '每月 121,000 credits', note: '加上專業級聲音複製；官方推薦給 API 開發者的方案' },
  { name: 'Pro', price: 'US$99／月', credits: '每月 600,000 credits', note: 'API 可輸出 44.1kHz 高音質' },
];

export const voiceModels: { id: string; name: string; cost: string; pick: string; note: string }[] = [
  { id: 'eleven_v4', name: 'Eleven v4', cost: '每字 1 credit', pick: '最自然、最有情緒', note: '說故事、廣告、角色配音首選；支援國語、粵語' },
  { id: 'eleven_multilingual_v2', name: 'Multilingual v2', cost: '每字 1 credit', pick: '長篇最穩定', note: '有聲書、長文章朗讀，聲音前後不容易飄' },
  { id: 'eleven_v4_turbo', name: 'Eleven v4 Turbo', cost: '每字 0.5 credit', pick: '即時又自然', note: '約 0.1 秒就開始說話，適合語音助理、即時對話' },
  { id: 'eleven_flash_v2_5', name: 'Flash v2.5', cost: '每字 0.5 credit', pick: '最省額度', note: '快又便宜；唸數字要開 apply_text_normalization 才不會怪' },
];
