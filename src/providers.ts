export type ProviderId = 'groq' | 'openrouter' | 'gemini' | 'openai' | 'anthropic' | 'mistral' | 'elevenlabs';

export interface Step {
  title: string;
  body: string; // 允許少量 HTML（自己寫的內容，非使用者輸入）
  illustration?: string; // SVG 字串
  link?: { label: string; url: string };
}

export interface Provider {
  id: ProviderId;
  name: string;
  tagline: string;
  free: string;
  keysUrl: string;
  envName: string;
  keyPrefix?: string;
  /** 驗證 Key，成功回傳可用模型清單 */
  validate: (key: string) => Promise<string[]>;
}

async function listModels(url: string, headers: Record<string, string>): Promise<string[]> {
  let res: Response;
  try {
    res = await fetch(url, { headers });
  } catch {
    throw new Error('連不上服務，請檢查網路後再試一次。');
  }
  const keyRejected = res.status === 400 && /api.?key/i.test(await res.clone().text().catch(() => ''));
  if (res.status === 401 || res.status === 403 || keyRejected) throw new Error('Key 無效或已被停用，請確認有完整複製。');
  if (res.status === 429) throw new Error('請求太頻繁或額度已用完（429），稍等一下再試。');
  if (!res.ok) throw new Error(`服務回應錯誤（${res.status}），稍後再試。`);
  const data = await res.json();
  const list: any[] = data.data ?? data.models ?? [];
  return list.map((m) => String(m.id ?? m.name ?? '')).filter(Boolean);
}

const bearer = (key: string) => ({ Authorization: `Bearer ${key}` });

export const providers: Record<ProviderId, Provider> = {
  groq: {
    id: 'groq',
    name: 'Groq',
    tagline: '免費、回應超快，最適合新手',
    free: '免費方案每天約 1,000 次、每分鐘 30 次（依模型不同），不用信用卡',
    keysUrl: 'https://console.groq.com/keys',
    envName: 'GROQ_API_KEY',
    keyPrefix: 'gsk_',
    validate: (k) => listModels('https://api.groq.com/openai/v1/models', bearer(k)),
  },
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    tagline: '一把 Key 用遍多家模型，可一鍵連結',
    free: '名字有 :free 的模型免費：每天 50 次、每分鐘 20 次',
    keysUrl: 'https://openrouter.ai/settings/keys',
    envName: 'OPENROUTER_API_KEY',
    keyPrefix: 'sk-or-',
    validate: async (k) => {
      const res = await fetch('https://openrouter.ai/api/v1/key', { headers: bearer(k) }).catch(() => null);
      if (!res) throw new Error('連不上服務，請檢查網路後再試一次。');
      if (!res.ok) throw new Error(res.status === 401 ? 'Key 無效，請確認有完整複製。' : `服務回應錯誤（${res.status}）。`);
      return ['openrouter/auto'];
    },
  },
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    tagline: 'Google 帳號直接申請，有免費額度',
    free: '免費、不用信用卡；次數依模型不同，可在 AI Studio 查看',
    keysUrl: 'https://aistudio.google.com/apikey',
    envName: 'GEMINI_API_KEY',
    keyPrefix: 'AIza',
    validate: (k) =>
      listModels(`https://generativelanguage.googleapis.com/v1beta/models`, { 'x-goog-api-key': k }),
  },
  openai: {
    id: 'openai',
    name: 'OpenAI',
    tagline: 'ChatGPT 背後的模型，需綁信用卡儲值',
    free: '無長期免費額度，需預先儲值',
    keysUrl: 'https://platform.openai.com/api-keys',
    envName: 'OPENAI_API_KEY',
    keyPrefix: 'sk-',
    validate: (k) => listModels('https://api.openai.com/v1/models', bearer(k)),
  },
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic Claude',
    tagline: 'Claude 模型，需綁信用卡儲值',
    free: '無長期免費額度，需預先儲值',
    keysUrl: 'https://console.anthropic.com/settings/keys',
    envName: 'ANTHROPIC_API_KEY',
    keyPrefix: 'sk-ant-',
    validate: (k) =>
      listModels('https://api.anthropic.com/v1/models', {
        'x-api-key': k,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      }),
  },
  mistral: {
    id: 'mistral',
    name: 'Mistral',
    tagline: '歐洲模型，有免費試用方案',
    free: '免費試用方案有速率限制',
    keysUrl: 'https://console.mistral.ai/api-keys',
    envName: 'MISTRAL_API_KEY',
    validate: (k) => listModels('https://api.mistral.ai/v1/models', bearer(k)),
  },
  elevenlabs: {
    id: 'elevenlabs',
    name: 'ElevenLabs',
    tagline: '把文字變成很自然的人聲',
    free: '免費方案每月 10,000 credits（約 10 分鐘語音），不用信用卡',
    keysUrl: 'https://elevenlabs.io/app/api/api-keys',
    envName: 'ELEVENLABS_API_KEY',
    keyPrefix: 'sk_',
    validate: async (k) => {
      const h = { 'xi-api-key': k };
      const sub = await fetch('https://api.elevenlabs.io/v1/user/subscription', { headers: h }).catch(() => null);
      if (!sub) throw new Error('連不上服務，請檢查網路後再試一次。');
      if (sub.ok) {
        const d = await sub.json();
        const used = Number(d.character_count ?? 0);
        const limit = Number(d.character_limit ?? 0);
        return [`方案 ${d.tier ?? '?'}，本月已用 ${used.toLocaleString()} / ${limit.toLocaleString()} credits`];
      }
      // Key 沒開 User 讀取權限時改用語音清單驗證
      const v = await fetch('https://api.elevenlabs.io/v1/models', { headers: h }).catch(() => null);
      if (v?.ok) return ['Key 有效（沒開 User 讀取權限，看不到剩餘額度）'];
      throw new Error('Key 無效或權限不足，請確認有完整複製。');
    },
  },
};

/** 一般供應商的簡易步驟（Groq 另有詳細教學） */
export function genericSteps(p: Provider): Step[] {
  return [
    {
      title: `登入 ${p.name}`,
      body: `按下方按鈕打開 ${p.name} 的 API Key 頁面。還沒有帳號的話，依畫面完成註冊與信箱驗證（可以用下面「我的資料」的複製按鈕快速貼上）。`,
      link: { label: `打開 ${p.name} API Key 頁面`, url: p.keysUrl },
    },
    {
      title: '建立新的 API Key',
      body: '找到「Create API Key／建立金鑰」按鈕，取一個好認的名字後建立。<b>Key 通常只顯示一次</b>，請馬上複製。',
    },
    { title: '貼回這裡驗證', body: '把剛剛複製的 Key 貼到下方欄位，我們會立刻幫你測試能不能用。' },
  ];
}
