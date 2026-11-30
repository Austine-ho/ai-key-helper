import './style.css';
import { providers, genericSteps, type ProviderId, type Step } from './providers';
import { groqSteps, groqFaq } from './guides/groq';
import { vault, mask } from './vault';
import { startOpenRouterLogin, finishOpenRouterLogin } from './openrouter';

const app = document.querySelector<HTMLDivElement>('#app')!;
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function toast(msg: string) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 2200);
}

async function copy(text: string, label = '已複製') {
  await navigator.clipboard.writeText(text);
  toast(label);
}

// ---------- 首頁 ----------
function renderHome(notice = '') {
  const others: ProviderId[] = ['gemini', 'openai', 'anthropic', 'mistral'];
  app.innerHTML = `
  <header class="hero">
    <h1>AI Key 小幫手</h1>
    <p>一步步帶你免費申請 AI 的 API Key，貼回來馬上幫你驗證能不能用。</p>
    <p class="privacy">🔒 你的 Key 只存在這台裝置的瀏覽器，不會傳到我們的伺服器。</p>
  </header>
  ${notice}
  <section class="card featured">
    <div class="badge">⭐ 推薦新手</div>
    <h2>Groq</h2>
    <p class="lead">${providers.groq.tagline}</p>
    <ul class="perks">
      <li>✅ 完全免費，不用綁信用卡</li>
      <li>✅ 每天約 1000 次請求 <a href="https://console.groq.com/docs/rate-limits" target="_blank" rel="noopener" class="small">（各模型額度以官方為準）</a></li>
      <li>✅ 用 Google 帳號 2 分鐘就能申請好</li>
    </ul>
    <a class="btn primary big" href="#/guide/groq">看詳細教學，開始申請 →</a>
  </section>

  <section class="card">
    <h2>OpenRouter 一鍵連結</h2>
    <p>按一下、登入並同意後，Key 會自動回到這裡，不用複製貼上。一把 Key 就能用多家模型，也有免費模型可選。</p>
    <button class="btn" id="or-login">🔗 一鍵連結 OpenRouter</button>
  </section>

  <section>
    <h2 class="section-title">其他供應商</h2>
    <div class="grid">
      ${others
        .map(
          (id) => `<a class="card mini" href="#/guide/${id}">
            <h3>${providers[id].name}</h3><p>${providers[id].tagline}</p><p class="small">${providers[id].free}</p></a>`,
        )
        .join('')}
    </div>
  </section>

  ${profileHtml()}
  ${vaultHtml()}
  <footer>本工具不代替你註冊帳號，每一家都在官方網站由你本人完成申請，符合各家服務條款。</footer>`;

  document.querySelector('#or-login')!.addEventListener('click', () => startOpenRouterLogin());
  bindProfile();
  bindVault();
}

// ---------- 我的資料（只存在本機，註冊時方便複製） ----------
function profileHtml() {
  const p = vault.getProfile();
  const field = (k: keyof typeof p, label: string, ph: string) => `
    <label>${label}
      <span class="row"><input data-profile="${k}" value="${esc(p[k])}" placeholder="${ph}">
      <button class="btn ghost" data-copy-profile="${k}">複製</button></span>
    </label>`;
  return `<section class="card" id="profile">
    <h2>我的資料</h2>
    <p class="small">填一次，註冊各家時按「複製」就能貼上。只存在你的瀏覽器。</p>
    ${field('name', '名字', '王小明')}
    ${field('email', 'Email', 'you@example.com')}
    ${field('purpose', '用途說明（有些平台會問）', '個人學習、做聊天機器人')}
  </section>`;
}

function bindProfile() {
  app.querySelectorAll<HTMLInputElement>('[data-profile]').forEach((input) =>
    input.addEventListener('input', () => {
      const p = vault.getProfile();
      p[input.dataset.profile as keyof typeof p] = input.value;
      vault.setProfile(p);
    }),
  );
  app.querySelectorAll<HTMLButtonElement>('[data-copy-profile]').forEach((b) =>
    b.addEventListener('click', () => {
      const v = vault.getProfile()[b.dataset.copyProfile as 'name'];
      v ? copy(v) : toast('這欄還沒填');
    }),
  );
}

// ---------- 已取得的 Key ----------
function vaultHtml() {
  const items = vault.list();
  if (!items.length) return '';
  return `<section class="card" id="vault">
    <h2>我的 Key（${items.length}）</h2>
    <ul class="keys">
      ${items
        .map(
          (i) => `<li>
          <div><b>${providers[i.provider].name}</b> <code>${mask(i.key)}</code>
          <span class="small">${new Date(i.createdAt).toLocaleDateString('zh-TW')}</span></div>
          <div class="row"><button class="btn ghost" data-copy-key="${i.id}">複製</button>
          <button class="btn ghost danger" data-del-key="${i.id}">刪除</button></div></li>`,
        )
        .join('')}
    </ul>
    <button class="btn" id="export-env">複製 .env 格式</button>
  </section>`;
}

function bindVault() {
  app.querySelectorAll<HTMLButtonElement>('[data-copy-key]').forEach((b) =>
    b.addEventListener('click', () => {
      const it = vault.list().find((i) => i.id === b.dataset.copyKey);
      if (it) copy(it.key, 'Key 已複製');
    }),
  );
  app.querySelectorAll<HTMLButtonElement>('[data-del-key]').forEach((b) =>
    b.addEventListener('click', () => {
      if (!confirm('確定要從這台裝置刪除這把 Key 嗎？（不會影響官方網站上的 Key）')) return;
      vault.remove(b.dataset.delKey!);
      renderHome();
    }),
  );
  document.querySelector('#export-env')?.addEventListener('click', () => copy(vault.toEnv(), '.env 內容已複製'));
}

// ---------- 申請教學／精靈 ----------
function renderGuide(id: ProviderId) {
  const p = providers[id];
  const steps: Step[] = id === 'groq' ? groqSteps : genericSteps(p);
  const faq = id === 'groq' ? groqFaq : [];
  app.innerHTML = `
  <a href="#/" class="back">← 回首頁</a>
  <header class="hero small-hero"><h1>${id === 'groq' ? 'Groq 申請詳細教學' : `申請 ${p.name} API Key`}</h1>
  <p>${p.free}</p></header>
  <ol class="steps">
    ${steps
      .map(
        (s, i) => `<li class="card step">
        <div class="step-num">${i + 1}</div>
        <div class="step-body"><h3>${s.title}</h3><p>${s.body}</p>
        ${s.link ? `<a class="btn" href="${s.link.url}" target="_blank" rel="noopener">${s.link.label} ↗</a>` : ''}
        ${s.illustration ? `<figure>${s.illustration}<figcaption>示意圖，實際畫面可能略有不同</figcaption></figure>` : ''}
        </div></li>`,
      )
      .join('')}
  </ol>
  <section class="card" id="verify">
    <h2>貼上你的 ${p.name} API Key</h2>
    <div class="row"><input id="key-input" type="password" autocomplete="off" spellcheck="false" placeholder="${p.keyPrefix ?? ''}…">
    <button class="btn primary" id="verify-btn">驗證</button></div>
    <div id="verify-result"></div>
  </section>
  ${
    faq.length
      ? `<section class="card"><h2>常見問題</h2>${faq
          .map((f) => `<details><summary>${f.q}</summary><p>${f.a}</p></details>`)
          .join('')}</section>`
      : ''
  }
  ${profileHtml()}`;
  bindProfile();

  const input = document.querySelector<HTMLInputElement>('#key-input')!;
  const out = document.querySelector<HTMLDivElement>('#verify-result')!;
  const btn = document.querySelector<HTMLButtonElement>('#verify-btn')!;
  btn.addEventListener('click', async () => {
    const key = input.value.trim().replace(/^["']|["']$/g, '');
    if (!key) return void (out.innerHTML = `<p class="err">請先貼上 Key。</p>`);
    if (p.keyPrefix && !key.startsWith(p.keyPrefix))
      out.innerHTML = `<p class="warn">提醒：${p.name} 的 Key 通常以 <code>${p.keyPrefix}</code> 開頭，仍幫你試試看…</p>`;
    else out.innerHTML = `<p>驗證中…</p>`;
    btn.disabled = true;
    try {
      const models = await p.validate(key);
      vault.add(id, key);
      out.innerHTML = `<p class="ok">✅ 驗證成功！Key 已存到「我的 Key」，可用模型 ${models.length} 個。</p>`;
      if (id === 'groq') await groqTestChat(key, models, out);
      out.insertAdjacentHTML('beforeend', `<a class="btn" href="#/">回首頁查看我的 Key</a>`);
      input.value = '';
    } catch (e) {
      out.innerHTML = `<p class="err">❌ ${esc((e as Error).message)}</p>`;
    } finally {
      btn.disabled = false;
    }
  });
}

/** 用剛驗證的 Groq Key 實際送一句話，讓使用者看到它能用 */
async function groqTestChat(key: string, models: string[], out: HTMLElement) {
  const chatModels = models.filter((m) => !/whisper|guard|tts|orpheus|playai|compound/i.test(m));
  const model =
    chatModels.find((m) => /llama.*instant/i.test(m)) ?? chatModels.find((m) => /llama/i.test(m)) ?? chatModels[0];
  if (!model) return;
  const box = document.createElement('div');
  box.className = 'chat';
  box.innerHTML = `<p class="small">測試對話（模型：${esc(model)}）</p><p class="me">你好！請用一句繁體中文自我介紹。</p><p class="ai">…</p>`;
  out.append(box);
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        max_tokens: 120,
        messages: [{ role: 'user', content: '你好！請用一句繁體中文自我介紹。' }],
      }),
    });
    const data = await res.json();
    box.querySelector('.ai')!.textContent = res.ok
      ? data.choices?.[0]?.message?.content ?? '（沒有回應內容）'
      : `測試對話失敗（${res.status}），但 Key 本身是有效的。`;
  } catch {
    box.querySelector('.ai')!.textContent = '測試對話連線失敗，但 Key 本身是有效的。';
  }
}

// ---------- 路由 ----------
function route() {
  const m = location.hash.match(/^#\/guide\/(\w+)/);
  if (m && m[1] in providers) renderGuide(m[1] as ProviderId);
  else renderHome();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);

(async () => {
  try {
    const key = await finishOpenRouterLogin();
    if (key) {
      vault.add('openrouter', key);
      location.hash = '#/';
      renderHome(`<div class="card ok-banner">✅ OpenRouter 連結成功！Key 已自動存到下方「我的 Key」。</div>`);
      return;
    }
  } catch (e) {
    renderHome(`<div class="card err-banner">❌ ${esc((e as Error).message)}</div>`);
    return;
  }
  route();
})();
