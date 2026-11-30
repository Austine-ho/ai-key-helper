import type { Step } from '../providers';
import { groqIllus } from './illustrations';

export const groqSteps: Step[] = [
  {
    title: '打開 Groq 官網並註冊',
    body: `按下方按鈕打開 <b>console.groq.com</b>。最簡單的方式是選「使用 Google 繼續」，用你的 Google 帳號一鍵登入；
    也可以用 GitHub 或 Email 註冊（用下方「我的資料」的複製按鈕貼上 Email）。<br>
    <span class="hint">全程免費，<b>不需要綁信用卡</b>。</span>`,
    illustration: groqIllus.signup,
    link: { label: '打開 Groq 註冊頁（新分頁）', url: 'https://console.groq.com/login' },
  },
  {
    title: '完成信箱驗證',
    body: `如果你選的是 Email 註冊，到信箱找 Groq 寄來的信，點信裡的按鈕完成驗證。<br>
    <span class="hint">找不到信？看看「垃圾郵件」或「促銷內容」分類。用 Google／GitHub 登入的人可以直接跳過這步。</span>`,
    illustration: groqIllus.verify,
  },
  {
    title: '進入 API Keys 頁面',
    body: `登入後，在左側選單點 <b>API Keys</b>（手機版在左上角 ☰ 裡）。也可以直接按下方按鈕前往。`,
    illustration: groqIllus.menu,
    link: { label: '直接打開 API Keys 頁面', url: 'https://console.groq.com/keys' },
  },
  {
    title: '建立 API Key',
    body: `按右上角 <b>Create API Key</b>，名字隨便取一個好認的（例如 <code>my-app</code>），再按 <b>Submit</b>。`,
    illustration: groqIllus.create,
  },
  {
    title: '立刻複製 Key',
    body: `畫面會出現一串 <code>gsk_</code> 開頭的 Key，按 <b>Copy</b> 複製。<br>
    <span class="warn">⚠️ 這串 Key 只會顯示這一次！關掉視窗前一定要先複製。</span>`,
    illustration: groqIllus.copy,
  },
  {
    title: '貼回這裡驗證',
    body: `把 Key 貼到下面的欄位，按「驗證」。成功後我們會用你的 Key 實際送一句話給 AI，讓你看到它真的能用。`,
  },
];

export const groqFaq: { q: string; a: string }[] = [
  {
    q: 'Key 忘記複製、弄丟了怎麼辦？',
    a: '沒關係，回到 API Keys 頁面把舊的刪掉（Delete），再建立一把新的就好，不用重新註冊。',
  },
  {
    q: '免費額度是多少？',
    a: '免費方案每天大約 1000 次請求，不同模型的上限不一樣，以 <a href="https://console.groq.com/docs/rate-limits" target="_blank" rel="noopener">Groq 官方額度說明</a> 為準。每天會自動重置。',
  },
  {
    q: '出現 429 錯誤是什麼意思？',
    a: '代表短時間內請求太多，或今天的額度用完了。稍等一分鐘再試；如果是每日額度用完，隔天就會恢復。',
  },
  {
    q: 'Key 要怎麼保管？',
    a: '把它當成密碼。不要貼到公開的地方（社群、GitHub 公開專案、截圖）。萬一外洩，到 API Keys 頁面刪掉重建即可。',
  },
];
