import './style.css';
import { providers, genericSteps, type ProviderId, type Step } from './providers';
import { groqSteps, groqFaq } from './guides/groq';
import { geminiSteps, geminiFaq, openrouterSteps, openrouterFaq, elevenSteps, elevenFaq } from './guides/more';
import { UPDATED, llmRows, scenarios, voicePlans, voiceModels } from './data/compare';

const guides: Partial<Record<ProviderId, { title: string; steps: Step[]; faq: { q: string; a: string }[] }>> = {
  groq: { title: 'Groq 申請詳細教學', steps: groqSteps, faq: groqFaq },
  gemini: { title: 'Google Gemini 申請教學', steps: geminiSteps, faq: geminiFaq },
  openrouter: { title: 'OpenRouter 申請教學', steps: openrouterSteps, faq: openrouterFaq },
  elevenlabs: { title: 'ElevenLabs 聲音 API Key 申請教學', steps: elevenSteps, faq: elevenFaq },
};
import { vault, mask, serviceName, envNameOf, type SavedKey, type KeyKind } from './vault';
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
type Tab = 'brain' | 'voice' | 'keys';

function introHtml() {
  return `<section class="card intro tone-amber">
    <h2>API Key 是什麼？用說故事的方式講給你聽</h2>
    <p>想像 AI 是一間很厲害的<b>魔法廚房</b>，你的 App 是去點菜的小幫手。</p>
    <ol class="story">
      <li><b>API</b> 就是廚房的<b>點菜窗口</b>：小幫手把「題目」從窗口遞進去，廚房把「答案」遞出來。</li>
      <li><b>API Key</b> 就是你的<b>會員卡</b>：窗口要先看到卡，才知道是誰在點菜、要記在誰的帳上。</li>
      <li>所以 Key 要像<b>家裡鑰匙</b>一樣收好：給了別人，別人就能用你的會員卡點菜。</li>
    </ol>
    <div class="free-box">
      <b>這裡教的全部都是「免費方案、免費模型」，不用付錢。</b>
      <p>就像店家每天送你固定份數的免費餐點：吃完了今天就先停，明天自動補滿，<b>不會偷偷跟你收錢</b>。
      申請時<b>不用綁信用卡</b>；如果哪個網站要你輸入信用卡，代表你走錯頁了，先停下來回來看教學。</p>
    </div>
  </section>`;
}

function tabsHtml(tab: Tab) {
  const n = vault.list().length;
  const t = (id: Tab, href: string, label: string) =>
    `<a role="tab" href="${href}" class="${tab === id ? 'on' : ''}" aria-selected="${tab === id}">${label}</a>`;
  return `<nav class="tabs" role="tablist">
    ${t('brain', '#/', '大腦<span class="sep">：</span><br class="br-m">語言模型')}
    ${t('voice', '#/voice', '聲音<span class="sep">：</span><br class="br-m">ElevenLabs')}
    ${t('keys', '#/keys', `我的 Key${n ? `<span class="count">${n}</span>` : ''}`)}
  </nav>`;
}

function brainHtml() {
  const head = ['', '一句話', '免費請求次數', '看得懂圖片嗎', '要信用卡嗎', '推薦免費模型', '適合誰', '要注意', '申請'];
  const rows = llmRows
    .map(
      (r) => `<tr class="col-${r.id}">
      <th scope="row">${r.name}</th>
      <td data-label="一句話">${r.oneLine}</td>
      <td data-label="免費請求次數">${r.quota} <a class="small" href="${r.quotaSrc}" target="_blank" rel="noopener">官方說明</a></td>
      <td data-label="看得懂圖片嗎"><span class="pill ${r.vision.ok ? 'yes' : 'no'}">${r.vision.ok ? '可以' : '不行'}</span> ${r.vision.text}</td>
      <td data-label="要信用卡嗎">${r.card}</td>
      <td data-label="推薦免費模型">${r.models}</td>
      <td data-label="適合誰">${r.bestFor}</td>
      <td data-label="要注意">${r.watchOut}</td>
      <td data-label="申請"><a class="btn primary" href="#/guide/${r.id}">圖文教學 →</a></td>
    </tr>`,
    )
    .join('');
  const cells: [string, (r: (typeof llmRows)[number]) => string][] = [
    ['一句話', (r) => r.oneLine],
    ['免費請求次數', (r) => `${r.quota} <a class="small" href="${r.quotaSrc}" target="_blank" rel="noopener">官方說明</a>`],
    ['看得懂圖片嗎', (r) => `<span class="pill ${r.vision.ok ? 'yes' : 'no'}">${r.vision.ok ? '可以' : '不行'}</span> ${r.vision.text}`],
    ['要信用卡嗎', (r) => r.card],
    ['推薦免費模型', (r) => r.models],
    ['適合誰', (r) => r.bestFor],
    ['要注意', (r) => r.watchOut],
    ['申請', (r) => `<a class="btn primary" href="#/guide/${r.id}">圖文教學 →</a>`],
  ];
  const wideRows = cells
    .map(([label, f]) => `<tr><th scope="row">${label}</th>${llmRows.map((r) => `<td class="col-${r.id}">${f(r)}</td>`).join('')}</tr>`)
    .join('');
  return `<section class="card tone-blue">
    <h2>三家免費「AI 大腦」比一比</h2>
    <p class="small">資料更新：${UPDATED}（各家額度會變動，以官方說明為準）</p>
    <div class="table-wrap only-narrow"><table class="compare">
      <thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <div class="table-wrap only-wide"><table class="compare wide">
      <thead><tr><th scope="col"></th>${llmRows.map((r) => `<th scope="col" class="col-${r.id}">${r.name}</th>`).join('')}</tr></thead>
      <tbody>${wideRows}</tbody>
    </table></div>
  </section>
  <section class="card tone-violet">
    <h2>我該選哪一個？</h2>
    <ul class="pick">
      ${scenarios
        .map(
          (s) => `<li><span class="need">${s.need}</span><span class="arrow">→</span>
          <a href="#/guide/${s.to}"><b>${s.pick}</b></a><span class="small">${s.why}</span></li>`,
        )
        .join('')}
    </ul>
  </section>
  <section class="card featured tone-orange">
    <div class="badge">推薦新手</div>
    <h2>Groq</h2>
    <p class="lead">${providers.groq.tagline}</p>
    <p>${providers.groq.free}，用 Google 帳號 2 分鐘就能申請好。</p>
    <a class="btn primary big" href="#/guide/groq">看詳細教學，開始申請 →</a>
  </section>
  <section class="card tone-purple">
    <h2>OpenRouter 一鍵連結</h2>
    <p>按一下、登入並同意後，Key 會自動回到這裡，不用複製貼上。一把 Key 就能用多家模型，記得只選名字有 <code>:free</code> 的免費模型。</p>
    <button class="btn" id="or-login">一鍵連結 OpenRouter</button>
  </section>
  <section>
    <h2 class="section-title">其他供應商（需付費儲值）</h2>
    <p class="small">下面這幾家沒有長期免費額度，只是先放教學給需要的人。</p>
    <div class="grid">
      ${(['openai', 'anthropic', 'mistral'] as ProviderId[])
        .map(
          (id) => `<a class="card mini" href="#/guide/${id}">
            <h3>${providers[id].name}</h3><p>${providers[id].tagline}</p><p class="small">${providers[id].free}</p></a>`,
        )
        .join('')}
    </div>
  </section>`;
}

function voiceHtml() {
  return `<section class="card tone-indigo">
    <h2>ElevenLabs：讓 App 用很像真人的聲音說話</h2>
    <p>把文字丟給 ElevenLabs，它會唸成很自然的語音，國語、台灣常用說法都可以。<b>免費方案就能用 API</b>，不用綁信用卡。</p>
    <p class="small">資料更新：${UPDATED}（以 <a href="https://elevenlabs.io/pricing/api" target="_blank" rel="noopener">官方價格頁</a> 為準）</p>
    <a class="btn primary big" href="#/guide/elevenlabs">看圖文教學，申請免費 Key →</a>
    <a class="btn" href="https://elevenlabs.io" target="_blank" rel="noopener">ElevenLabs 官網 ↗</a>
  </section>
  <section class="card tone-green">
    <h2>免費和付費差在哪？</h2>
    <div class="table-wrap"><table class="compare">
      <thead><tr><th scope="col">方案</th><th scope="col">價格</th><th scope="col">每月額度</th><th scope="col">重點</th></tr></thead>
      <tbody>${voicePlans
        .map(
          (p, i) => `<tr class="${i === 0 ? 'hl-row' : ''}"><th scope="row">${p.name}</th><td data-label="價格">${p.price}</td>
          <td data-label="每月額度">${p.credits}</td><td data-label="重點">${p.note}</td></tr>`,
        )
        .join('')}</tbody>
    </table></div>
    <p class="small">只是自己玩、做作業、測試，免費版就夠了；要放進賣錢的產品（含 YouTube 營利），要升級 Starter 以上才有商用授權。</p>
  </section>
  <section class="card tone-sky">
    <h2>要選哪個模型，聲音才自然？</h2>
    <div class="table-wrap"><table class="compare">
      <thead><tr><th scope="col">模型</th><th scope="col">最適合</th><th scope="col">花費（API）</th><th scope="col">說明</th></tr></thead>
      <tbody>${voiceModels
        .map(
          (m) => `<tr><th scope="row">${m.name}<br><code>${m.id}</code></th><td data-label="最適合"><b>${m.pick}</b></td>
          <td data-label="花費（API）">${m.cost}</td><td data-label="說明">${m.note}</td></tr>`,
        )
        .join('')}</tbody>
    </table></div>
    <div class="free-box">
      <b>小撇步：怎麼讓中文更自然</b>
      <ul>
        <li>要自然選 <code>eleven_v4</code>；唸長篇選 <code>eleven_multilingual_v2</code>。</li>
        <li>挑「會說中文」的聲音（在 Voices 頁可用語言篩選），比用英文聲音唸中文自然很多。</li>
        <li>標點符號會影響停頓：句子太長就加逗號，想停久一點用「……」。</li>
        <li>Stability（穩定度）調低一點較有情緒、調高一點較平穩，說故事建議 40～50%。</li>
      </ul>
    </div>
  </section>`;
}

function renderHome(notice = '', tab: Tab = 'brain') {
  const body = tab === 'brain' ? brainHtml() : tab === 'voice' ? voiceHtml() : vaultHtml();
  app.innerHTML = `
  <header class="hero">
    <h1>AI Key 小幫手</h1>
    <p>一步步帶你免費申請 AI 的 API Key，貼回來馬上幫你驗證能不能用。</p>
    <p class="privacy">你的 Key 只存在這台裝置的瀏覽器，不會傳到我們的伺服器</p>
  </header>
  ${notice}
  ${tab === 'keys' ? '' : introHtml()}
  ${tabsHtml(tab)}
  ${body}
  ${tab === 'keys' ? profileHtml() : vaultTeaser()}
  <footer>本工具不代替你註冊帳號，每一家都在官方網站由你本人完成申請，符合各家服務條款。</footer>`;

  document.querySelector('#or-login')?.addEventListener('click', () => startOpenRouterLogin());
  bindProfile();
  if (tab === 'keys') bindVault();
}

function vaultTeaser() {
  const n = vault.list().length;
  return `<a class="card tone-teal teaser" href="#/keys" style="display:flex;justify-content:space-between;align-items:center;gap:12px">
    <span><b>我的 Key 保管箱</b><br><span class="small">${
      n ? `已存 ${n} 把 Key，可以新增、備註、複製、備份` : '把所有 API Key 集中存在這台裝置，隨時複製'
    }</span></span><span class="btn">打開 →</span></a>`;
}

// ---------- 我的資料（只存在本機，註冊時方便複製） ----------
function profileHtml() {
  const p = vault.getProfile();
  const field = (k: keyof typeof p, label: string, ph: string) => `
    <label>${label}
      <span class="row"><input data-profile="${k}" value="${esc(p[k])}" placeholder="${ph}">
      <button class="btn ghost" data-copy-profile="${k}">複製</button></span>
    </label>`;
  return `<section class="card tone-teal" id="profile">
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

// ---------- 我的 Key 保管箱 ----------
const kindColors: Record<KeyKind, string> = {
  groq: '#f55036', openrouter: '#6467f2', gemini: '#1a73e8', openai: '#10a37f',
  anthropic: '#d97757', mistral: '#fa520f', elevenlabs: '#111827', custom: '#64748b',
};
const kindOrder: KeyKind[] = ['groq', 'gemini', 'openrouter', 'elevenlabs', 'openai', 'anthropic', 'mistral', 'custom'];
const logo = (i: Pick<SavedKey, 'provider' | 'name'>) =>
  `<span class="key-logo" style="background:${kindColors[i.provider]}">${esc(serviceName(i).slice(0, 1).toUpperCase())}</span>`;
const fmtDate = (t: number) => new Date(t).toLocaleDateString('zh-TW');
let vaultFilter: KeyKind | 'all' = 'all';
let editingId: string | null = null; // 'new' = 新增表單

function keyFormHtml(it?: SavedKey) {
  const kind = it?.provider ?? 'groq';
  return `<form class="key-item key-form" data-id="${it?.id ?? ''}" autocomplete="off">
    <h3>${it ? '編輯 Key' : '新增一把 Key'}</h3>
    <div class="form-grid">
      <label>服務
        <select name="provider">${kindOrder
          .map((k) => `<option value="${k}" ${k === kind ? 'selected' : ''}>${k === 'custom' ? '其他（自己填名稱）' : providers[k].name}</option>`)
          .join('')}</select>
      </label>
      <label class="custom-name" ${kind === 'custom' ? '' : 'hidden'}>服務名稱
        <input name="name" maxlength="60" placeholder="例如 Replicate、Hugging Face" value="${esc(it?.name ?? '')}">
      </label>
      <label>名稱（自己好認就好）
        <input name="label" maxlength="60" placeholder="例如 搖搖 App 用、測試用" value="${esc(it?.label ?? '')}">
      </label>
      <label class="full">API Key
        <span class="row"><input name="key" type="password" spellcheck="false" placeholder="貼上 Key" value="${esc(it?.key ?? '')}">
        <button type="button" class="btn ghost" data-toggle-input>顯示</button></span>
      </label>
      <label class="full">備註（選填）
        <textarea name="note" maxlength="500" placeholder="例如 申請帳號、用在哪裡、額度、到期日">${esc(it?.note ?? '')}</textarea>
      </label>
    </div>
    <p class="err form-err"></p>
    <div class="wrap-row"><button class="btn primary" type="submit">儲存</button>
    <button class="btn" type="button" data-cancel>取消</button></div>
  </form>`;
}

function keyItemHtml(i: SavedKey) {
  if (editingId === i.id) return `<li>${keyFormHtml(i)}</li>`;
  const canVerify = i.provider !== 'custom';
  const status = !i.check
    ? `<span class="tag none">未驗證</span>`
    : i.check.ok
      ? `<span class="tag ok">可以用・${fmtDate(i.check.at)}</span>`
      : `<span class="tag bad">驗證失敗・${fmtDate(i.check.at)}</span>`;
  return `<li class="key-item" style="--k:${kindColors[i.provider]}">
    <div class="key-top">${logo(i)}
      <div class="key-title"><b>${esc(serviceName(i))}${i.label ? `・${esc(i.label)}` : ''}</b>
      <span class="small">${esc(envNameOf(i))}　${status}</span></div>
    </div>
    <div class="key-val"><code data-key-text="${i.id}">${esc(mask(i.key))}</code>
      <button class="btn ghost" data-show="${i.id}">顯示</button>
      <button class="btn ghost primary" data-copy-key="${i.id}">複製</button></div>
    ${i.note ? `<div class="key-note">${esc(i.note)}</div>` : ''}
    <div class="wrap-row" style="justify-content:space-between">
      <span class="key-meta">加入 ${fmtDate(i.createdAt)}${i.updatedAt ? `・修改 ${fmtDate(i.updatedAt)}` : ''}</span>
      <span class="wrap-row">
        ${canVerify ? `<button class="btn ghost" data-verify="${i.id}">驗證</button>` : ''}
        <button class="btn ghost" data-edit="${i.id}">編輯</button>
        <button class="btn ghost danger" data-del-key="${i.id}">刪除</button>
      </span>
    </div>
  </li>`;
}

function vaultHtml() {
  const all = vault.list();
  const kinds = kindOrder.filter((k) => all.some((i) => i.provider === k));
  if (vaultFilter !== 'all' && !kinds.includes(vaultFilter)) vaultFilter = 'all';
  const items = vaultFilter === 'all' ? all : all.filter((i) => i.provider === vaultFilter);
  return `<section class="card tone-blue" id="vault">
    <div class="vault-head">
      <div><h2>我的 Key 保管箱</h2><p class="small" style="margin:0">把各家 API Key 集中放在這裡：新增、備註、複製、備份都可以。</p></div>
      ${editingId === 'new' ? '' : `<button class="btn primary" id="add-key">＋ 新增 Key</button>`}
    </div>
    ${editingId === 'new' ? `<div style="margin-top:12px">${keyFormHtml()}</div>` : ''}
    ${
      all.length > 1 && kinds.length > 1
        ? `<label style="margin-top:14px">只看
          <select class="filter" id="vault-filter"><option value="all">全部（${all.length}）</option>${kinds
            .map((k) => `<option value="${k}" ${vaultFilter === k ? 'selected' : ''}>${k === 'custom' ? '其他服務' : providers[k].name}（${all.filter((i) => i.provider === k).length}）</option>`)
            .join('')}</select></label>`
        : ''
    }
    ${
      all.length
        ? `<ul class="keys">${items.map(keyItemHtml).join('')}</ul>`
        : editingId === 'new'
          ? ''
          : `<div class="empty" style="margin-top:14px">還沒有 Key。<br>到「大腦」或「聲音」頁申請並驗證會自動存進來，<br>或按「＋ 新增 Key」把已經有的 Key 放進來。</div>`
    }
  </section>
  <section class="card tone-slate">
    <h2>備份與匯出</h2>
    <p class="small">換手機、換瀏覽器或清除瀏覽資料前，先下載備份檔，之後再匯入就能找回。</p>
    <div class="wrap-row">
      <button class="btn" id="export-env" ${all.length ? '' : 'disabled'}>複製 .env 格式</button>
      <button class="btn" id="export-json" ${all.length ? '' : 'disabled'}>下載備份檔</button>
      <label class="btn" style="margin:0;font-weight:400;color:inherit">匯入備份檔<input type="file" id="import-json" accept=".json,application/json" hidden></label>
    </div>
    <p class="safety" style="margin-top:12px"><b>安全提醒：</b>Key 以「未加密」的方式存在這個瀏覽器裡，備份檔也是明碼。
    請只在自己的手機或電腦使用，不要在公用電腦存 Key；備份檔不要傳到群組或公開雲端。</p>
  </section>`;
}

function rerenderVault() {
  renderHome('', 'keys');
  document.querySelector('#vault')?.scrollIntoView({ block: 'start' });
}

function bindVault() {
  const find = (id?: string) => vault.list().find((i) => i.id === id);
  document.querySelector('#add-key')?.addEventListener('click', () => {
    editingId = 'new';
    rerenderVault();
    document.querySelector<HTMLInputElement>('.key-form input[name="key"]')?.focus();
  });
  document.querySelector<HTMLSelectElement>('#vault-filter')?.addEventListener('change', (e) => {
    vaultFilter = (e.target as HTMLSelectElement).value as KeyKind | 'all';
    rerenderVault();
  });
  app.querySelectorAll<HTMLButtonElement>('[data-copy-key]').forEach((b) =>
    b.addEventListener('click', () => {
      const it = find(b.dataset.copyKey);
      if (it) copy(it.key, 'Key 已複製');
    }),
  );
  app.querySelectorAll<HTMLButtonElement>('[data-show]').forEach((b) =>
    b.addEventListener('click', () => {
      const it = find(b.dataset.show);
      const code = app.querySelector(`[data-key-text="${b.dataset.show}"]`);
      if (!it || !code) return;
      const showing = b.textContent === '隱藏';
      code.textContent = showing ? mask(it.key) : it.key;
      b.textContent = showing ? '顯示' : '隱藏';
    }),
  );
  app.querySelectorAll<HTMLButtonElement>('[data-edit]').forEach((b) =>
    b.addEventListener('click', () => {
      editingId = b.dataset.edit!;
      rerenderVault();
    }),
  );
  app.querySelectorAll<HTMLButtonElement>('[data-del-key]').forEach((b) =>
    b.addEventListener('click', () => {
      const it = find(b.dataset.delKey);
      if (!it) return;
      if (!confirm(`確定要從這台裝置刪除「${serviceName(it)}${it.label ? '・' + it.label : ''}」嗎？\n（不會影響官方網站上的 Key；沒有備份的話刪了就找不回來）`)) return;
      vault.remove(it.id);
      rerenderVault();
    }),
  );
  app.querySelectorAll<HTMLButtonElement>('[data-verify]').forEach((b) =>
    b.addEventListener('click', async () => {
      const it = find(b.dataset.verify);
      if (!it || it.provider === 'custom') return;
      b.disabled = true;
      b.textContent = '驗證中…';
      try {
        await providers[it.provider].validate(it.key);
        vault.setCheck(it.id, true);
        toast('驗證成功，這把 Key 可以用');
      } catch (e) {
        vault.setCheck(it.id, false);
        toast((e as Error).message);
      }
      rerenderVault();
    }),
  );
  // 新增／編輯表單
  app.querySelectorAll<HTMLFormElement>('.key-form').forEach((form) => {
    const sel = form.querySelector<HTMLSelectElement>('select[name="provider"]')!;
    const customName = form.querySelector<HTMLElement>('.custom-name')!;
    sel.addEventListener('change', () => (customName.hidden = sel.value !== 'custom'));
    form.querySelector('[data-toggle-input]')!.addEventListener('click', (e) => {
      const input = form.querySelector<HTMLInputElement>('input[name="key"]')!;
      input.type = input.type === 'password' ? 'text' : 'password';
      (e.target as HTMLButtonElement).textContent = input.type === 'password' ? '顯示' : '隱藏';
    });
    form.querySelector('[data-cancel]')!.addEventListener('click', () => {
      editingId = null;
      rerenderVault();
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(form);
      const err = vault.save({
        id: form.dataset.id || undefined,
        provider: String(f.get('provider')) as KeyKind,
        name: String(f.get('name') ?? ''),
        label: String(f.get('label') ?? ''),
        key: String(f.get('key') ?? ''),
        note: String(f.get('note') ?? ''),
      });
      if (err) return void (form.querySelector('.form-err')!.textContent = err);
      editingId = null;
      toast('已儲存');
      rerenderVault();
    });
  });
  document.querySelector('#export-env')?.addEventListener('click', () => copy(vault.toEnv(), '.env 內容已複製'));
  document.querySelector('#export-json')?.addEventListener('click', () => {
    const blob = new Blob([vault.exportJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ai-keys-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  document.querySelector<HTMLInputElement>('#import-json')?.addEventListener('change', async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      if (file.size > 1_000_000) throw new Error('檔案太大，不像是這個網站的備份檔。');
      const n = vault.importJson(await file.text());
      toast(n ? `匯入 ${n} 把 Key` : '沒有新的 Key（都已經存過了）');
    } catch (err) {
      toast((err as Error).message);
    }
    rerenderVault();
  });
}

// ---------- 申請教學／精靈 ----------
function renderGuide(id: ProviderId) {
  const p = providers[id];
  const g = guides[id];
  const steps: Step[] = g?.steps ?? genericSteps(p);
  const faq = g?.faq ?? [];
  const back = id === 'elevenlabs' ? '#/voice' : '#/';
  const keysLink = '#/keys';
  app.innerHTML = `
  <a href="${back}" class="back">← 回首頁</a>
  <header class="hero small-hero"><h1>${g?.title ?? `申請 ${p.name} API Key`}</h1>
  <p>${p.free}</p></header>
  ${id === 'openrouter' ? `<p style="text-align:center"><button class="btn primary big" id="or-login">一鍵連結 OpenRouter</button></p>` : ''}
  <ol class="steps">
    ${steps
      .map(
        (s, i) => `<li class="card step tone-step">
        <div class="step-num">${i + 1}</div>
        <div class="step-body"><h3>${s.title}</h3><p>${s.body}</p>
        ${s.link ? `<a class="btn" href="${s.link.url}" target="_blank" rel="noopener">${s.link.label} ↗</a>` : ''}
        ${s.illustration ? `<figure>${s.illustration}<figcaption>示意圖，實際畫面可能略有不同</figcaption></figure>` : ''}
        </div></li>`,
      )
      .join('')}
  </ol>
  <section class="card tone-blue" id="verify">
    <h2>貼上你的 ${p.name} API Key</h2>
    <div class="row"><input id="key-input" type="password" autocomplete="off" spellcheck="false" placeholder="${p.keyPrefix ?? ''}…">
    <button class="btn primary" id="verify-btn">驗證</button></div>
    <div id="verify-result"></div>
  </section>
  ${
    faq.length
      ? `<section class="card tone-amber"><h2>常見問題</h2>${faq
          .map((f) => `<details><summary>${f.q}</summary><p>${f.a}</p></details>`)
          .join('')}</section>`
      : ''
  }
  ${profileHtml()}`;
  bindProfile();
  document.querySelector('#or-login')?.addEventListener('click', () => startOpenRouterLogin());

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
      out.innerHTML =
        id === 'elevenlabs'
          ? `<p class="ok">驗證成功！Key 已存到「我的 Key」。${esc(models[0] ?? '')}</p>`
          : `<p class="ok">驗證成功！Key 已存到「我的 Key」，可用模型 ${models.length} 個。</p>`;
      if (id === 'groq') await groqTestChat(key, models, out);
      if (id === 'elevenlabs') elevenTestVoice(key, out);
      out.insertAdjacentHTML('beforeend', `<a class="btn" href="${keysLink}">到「我的 Key」保管箱查看</a>`);
      input.value = '';
    } catch (e) {
      out.innerHTML = `<p class="err">${esc((e as Error).message)}</p>`;
    } finally {
      btn.disabled = false;
    }
  });
}

/** 用剛驗證的 Groq Key 實際送一句話，讓使用者看到它能用 */
async function groqTestChat(key: string, models: string[], out: HTMLElement) {
  const chatModels = models.filter((m) => !/whisper|guard|safeguard|tts|orpheus|playai|compound|muse/i.test(m));
  const model =
    chatModels.find((m) => m === 'openai/gpt-oss-20b') ??
    chatModels.find((m) => /gpt-oss/i.test(m)) ??
    chatModels.find((m) => /llama.*instant/i.test(m)) ??
    chatModels[0];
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

/** 用 ElevenLabs Key 試唸一句（使用者按了才送，會用掉約 20 credits） */
const ELEVEN_DEMO_VOICE = 'JBFqnCBsd6RMkjVDRZzb'; // 官方預設聲音，免費版 API 可用
function elevenTestVoice(key: string, out: HTMLElement) {
  const box = document.createElement('div');
  box.className = 'chat';
  box.innerHTML = `<p class="small">試聽一句（模型 eleven_multilingual_v2，約用 20 credits）</p>
    <button class="btn" id="eleven-try">試聽一句</button><div id="eleven-audio"></div>`;
  out.append(box);
  const b = box.querySelector<HTMLButtonElement>('#eleven-try')!;
  const slot = box.querySelector<HTMLDivElement>('#eleven-audio')!;
  b.addEventListener('click', async () => {
    b.disabled = true;
    slot.textContent = '產生中…';
    try {
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${ELEVEN_DEMO_VOICE}?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: '你好，我是 ElevenLabs 的聲音，很高興認識你！', model_id: 'eleven_multilingual_v2' }),
      });
      if (!res.ok) {
        slot.textContent =
          res.status === 401 ? '這把 Key 沒有開 Text to Speech 權限，到 API Keys 頁編輯權限後再試。' : `試聽失敗（${res.status}），但 Key 本身是有效的。`;
        return;
      }
      const url = URL.createObjectURL(await res.blob());
      slot.innerHTML = '';
      const audio = document.createElement('audio');
      audio.controls = true;
      audio.src = url;
      slot.append(audio);
      audio.play().catch(() => {});
    } catch {
      slot.textContent = '連線失敗，但 Key 本身是有效的。';
    } finally {
      b.disabled = false;
    }
  });
}

// ---------- 路由 ----------
function route() {
  if (!location.hash.startsWith('#/keys')) editingId = null;
  const m = location.hash.match(/^#\/guide\/(\w+)/);
  if (m && m[1] in providers) renderGuide(m[1] as ProviderId);
  else renderHome('', location.hash.startsWith('#/voice') ? 'voice' : location.hash.startsWith('#/keys') ? 'keys' : 'brain');
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);

(async () => {
  try {
    const key = await finishOpenRouterLogin();
    if (key) {
      vault.add('openrouter', key);
      history.replaceState(null, '', location.pathname + location.search + '#/keys');
      renderHome(`<div class="card ok-banner">OpenRouter 連結成功！Key 已自動存到「我的 Key」保管箱。</div>`, 'keys');
      return;
    }
  } catch (e) {
    renderHome(`<div class="card err-banner">${esc((e as Error).message)}</div>`);
    return;
  }
  route();
})();
