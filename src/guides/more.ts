import type { Step } from '../providers';
import { geminiIllus, openrouterIllus, elevenIllus } from './illustrations';

type Faq = { q: string; a: string }[];
const ext = (url: string, label: string) => `<a href="${url}" target="_blank" rel="noopener">${label}</a>`;

export const geminiSteps: Step[] = [
  {
    title: '用 Google 帳號登入 AI Studio',
    body: `按下方按鈕打開 <b>Google AI Studio</b>，用你平常的 Google 帳號登入。第一次進去會請你同意使用條款，看完勾選即可。<br>
    <span class="hint">完全免費，<b>不用綁信用卡</b>。未滿 18 歲請找爸媽一起申請。</span>`,
    illustration: geminiIllus.login,
    link: { label: '打開 Google AI Studio 金鑰頁（新分頁）', url: 'https://aistudio.google.com/apikey' },
  },
  {
    title: '建立 API 金鑰',
    body: `按 <b>建立 API 金鑰（Create API key）</b>。如果要你選專案，選現有的或「建立新專案」都可以。`,
    illustration: geminiIllus.create,
  },
  {
    title: '複製金鑰',
    body: `畫面會出現一串 <code>AIza</code> 開頭的金鑰，按「複製」。之後在同一頁也看得到，弄丟了不用怕。`,
    illustration: geminiIllus.copy,
  },
  {
    title: '貼回這裡驗證',
    body: `把金鑰貼到下面的欄位，按「驗證」。程式裡建議用 <code>gemini-3.5-flash-lite</code>：免費、看得懂圖片。`,
  },
];

export const geminiFaq: Faq = [
  {
    q: '免費可以用幾次？',
    a: `Google 沒有公布固定數字，會依模型和帳號調整。到 ${ext('https://aistudio.google.com/rate-limit', 'AI Studio 額度頁')} 可以看到你自己的上限。每日次數在台灣時間下午 3～4 點（美國太平洋時間午夜）重置。`,
  },
  {
    q: '為什麼說不要放個人資料？',
    a: '免費版的對話內容可能被 Google 拿去改進產品（付費版不會）。所以身分證、電話、病歷這類資料不要丟給免費版。',
  },
  {
    q: '舊教學說用 gemini-2.5-flash，可以嗎？',
    a: '2.5 Flash 已經停用，請求會被自動轉到 3.5 Flash-Lite。直接用 <code>gemini-3.5-flash-lite</code> 最穩。',
  },
];

export const openrouterSteps: Step[] = [
  {
    title: '最快：一鍵連結',
    body: `按下方「一鍵連結 OpenRouter」，登入（可用 Google）後按 <b>Authorize</b> 授權，Key 會自動回到這個網站存好，不用複製貼上。`,
    illustration: openrouterIllus.connect,
  },
  {
    title: '或者手動建立 Key',
    body: `到 OpenRouter 的 Keys 頁按 <b>Create Key</b>，取個名字，建議把 <b>Credit limit</b> 設成 0（只能用免費模型，絕對不會扣錢），再複製 <code>sk-or-</code> 開頭的 Key。`,
    link: { label: '打開 OpenRouter Keys 頁（新分頁）', url: 'https://openrouter.ai/settings/keys' },
  },
  {
    title: '只挑免費模型',
    body: `名字最後有 <code>:free</code> 的模型才是免費的；懶得挑就用 <code>openrouter/free</code>，它會自動幫你選一個免費模型。
    要看圖片可以用 <code>google/gemma-4-31b-it:free</code>。`,
    illustration: openrouterIllus.models,
    link: { label: '看目前所有免費模型', url: 'https://openrouter.ai/models?max_price=0' },
  },
  { title: '貼回這裡驗證', body: '手動建立的 Key 貼到下面欄位按「驗證」；用一鍵連結的話已經自動存好了。' },
];

export const openrouterFaq: Faq = [
  {
    q: '免費可以用幾次？',
    a: `免費模型每天 50 次、每分鐘 20 次。如果曾經儲值滿 10 美元，免費模型會放寬到每天 1,000 次（不儲值也能用，只是次數少）。詳見 ${ext('https://openrouter.ai/docs/api-reference/limits', '官方額度說明')}。`,
  },
  {
    q: '會不會不小心被扣錢？',
    a: '沒儲值就沒有錢可以扣，付費模型會直接回錯誤。再保險一點，建立 Key 時把 Credit limit 設成 0。',
  },
];

export const elevenSteps: Step[] = [
  {
    title: '註冊 ElevenLabs 免費帳號',
    body: `按下方按鈕打開 ElevenLabs，用 Google 帳號或 Email 註冊。選 <b>Free</b> 方案就好，<b>不用信用卡</b>。`,
    illustration: elevenIllus.signup,
    link: { label: '打開 ElevenLabs 註冊頁（新分頁）', url: 'https://elevenlabs.io/sign-up' },
  },
  {
    title: '進入 API Keys 頁面',
    body: `登入後在左側選單找 <b>Developers → API Keys</b>，或直接按下方按鈕。`,
    illustration: elevenIllus.keys,
    link: { label: '直接打開 API Keys 頁面', url: 'https://elevenlabs.io/app/api/api-keys' },
  },
  {
    title: '建立 Key，順便設好安全限制',
    body: `按 <b>Create Key</b>，取個名字。建議：<br>
    ・權限只開 <b>Text to Speech</b>（Access）和 <b>User</b>（Read），別人拿到也做不了別的事<br>
    ・<b>Credit quota</b> 設一個上限（例如 5,000），避免一下子把整個月的額度用光`,
    illustration: elevenIllus.create,
  },
  {
    title: '複製 Key，貼回這裡驗證',
    body: `複製 <code>sk_</code> 開頭的 Key（只顯示一次！），貼到下面按「驗證」。成功後可以按「試聽一句」聽聽看效果。`,
  },
];

export const elevenFaq: Faq = [
  {
    q: '免費版能做什麼、不能做什麼？',
    a: '每月 10,000 credits（約 10 分鐘語音），可以用官方預設的聲音透過 API 產生語音。不能做的：商業用途（要 Starter 以上）、複製自己的聲音、用 API 呼叫「聲音庫」裡別人分享的聲音。',
  },
  {
    q: 'credits 是怎麼算的？',
    a: '大致上 1 個字 = 1 credit（Eleven v4、Multilingual v2）；Flash、Turbo 這類快速模型透過 API 只要 0.5 credit。所以 10,000 credits 約可唸 1 萬字，用 Flash 約 2 萬字。',
  },
  {
    q: '中文唸起來自然嗎？要選哪個模型？',
    a: '要最自然、有情緒選 <code>eleven_v4</code>；長篇（有聲書）選 <code>eleven_multilingual_v2</code> 比較穩；要即時回應或省額度選 <code>eleven_flash_v2_5</code>。聲音建議挑標示會說中文的聲音，語氣會更道地。',
  },
  {
    q: 'Key 可以直接寫在網頁或 App 裡嗎？',
    a: '不建議。Key 放在前端別人就能偷看。正式產品請放在自己的伺服器；只給自己用的小工具才放在本機。',
  },
];
