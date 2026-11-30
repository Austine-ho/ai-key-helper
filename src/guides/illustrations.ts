// 示意圖：簡化的瀏覽器畫面，紅框標出要點的位置（非真實截圖）
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function frame(url: string, inner: string): string {
  return `<svg viewBox="0 0 480 260" xmlns="http://www.w3.org/2000/svg" role="img" class="illus">
  <rect x="1" y="1" width="478" height="258" rx="10" fill="#fff" stroke="#cbd5e1"/>
  <rect x="1" y="1" width="478" height="30" rx="10" fill="#f1f5f9"/>
  <circle cx="18" cy="16" r="4.5" fill="#f87171"/><circle cx="32" cy="16" r="4.5" fill="#fbbf24"/><circle cx="46" cy="16" r="4.5" fill="#34d399"/>
  <rect x="62" y="7" width="400" height="18" rx="9" fill="#fff" stroke="#e2e8f0"/>
  <text x="74" y="20" font-size="11" fill="#475569" font-family="system-ui">${esc(url)}</text>
  ${inner}
</svg>`;
}

const hl = (x: number, y: number, w: number, h: number) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="none" stroke="#ef4444" stroke-width="3" stroke-dasharray="6 4"/>`;
const btn = (x: number, y: number, w: number, label: string, fill = '#f55036', color = '#fff') =>
  `<rect x="${x}" y="${y}" width="${w}" height="28" rx="6" fill="${fill}"/><text x="${x + w / 2}" y="${y + 18}" text-anchor="middle" font-size="12" fill="${color}" font-family="system-ui">${esc(label)}</text>`;
const txt = (x: number, y: number, s: string, size = 13, color = '#0f172a', weight = 400) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${weight}" font-family="system-ui">${esc(s)}</text>`;

export const groqIllus = {
  signup: frame(
    'console.groq.com',
    txt(170, 78, '登入或註冊', 18, '#0f172a', 700) +
      btn(150, 100, 180, '使用 Google 繼續', '#fff', '#0f172a') +
      `<rect x="150" y="100" width="180" height="28" rx="6" fill="none" stroke="#cbd5e1"/>` +
      btn(150, 138, 180, '使用 GitHub 繼續', '#24292f') +
      `<rect x="150" y="180" width="180" height="26" rx="6" fill="#fff" stroke="#cbd5e1"/>` +
      txt(160, 197, 'you@example.com', 11, '#94a3b8') +
      btn(150, 214, 180, '使用 Email 繼續') +
      hl(142, 94, 196, 152),
  ),
  verify: frame(
    'mail.google.com',
    `<rect x="20" y="46" width="440" height="190" rx="8" fill="#f8fafc"/>` +
      txt(40, 76, '寄件者：Groq', 12, '#475569') +
      txt(40, 102, '請驗證你的 Email / Sign in to Groq', 15, '#0f172a', 700) +
      txt(40, 130, '點下方按鈕完成登入：', 12, '#475569') +
      btn(40, 146, 150, '驗證 / Sign in') +
      hl(32, 140, 166, 40),
  ),
  menu: frame(
    'console.groq.com',
    `<rect x="1" y="31" width="120" height="228" fill="#f8fafc"/>` +
      txt(16, 60, 'Playground', 12, '#475569') +
      txt(16, 88, 'API Keys', 12, '#0f172a', 700) +
      txt(16, 116, 'Dashboard', 12, '#475569') +
      txt(16, 144, 'Docs', 12, '#475569') +
      txt(16, 172, 'Settings', 12, '#475569') +
      hl(8, 72, 106, 26) +
      txt(150, 70, '畫面左側（或左上 ☰ 選單）找到 API Keys', 12, '#64748b'),
  ),
  create: frame(
    'console.groq.com/keys',
    txt(30, 66, 'API Keys', 18, '#0f172a', 700) +
      btn(340, 48, 120, '+ Create API Key') +
      hl(332, 42, 136, 40) +
      `<rect x="110" y="110" width="260" height="120" rx="10" fill="#fff" stroke="#cbd5e1"/>` +
      txt(126, 136, 'Display name', 12, '#475569') +
      `<rect x="126" y="146" width="228" height="26" rx="5" fill="#fff" stroke="#94a3b8"/>` +
      txt(134, 163, 'my-app', 12) +
      btn(274, 186, 80, 'Submit'),
  ),
  copy: frame(
    'console.groq.com/keys',
    `<rect x="60" y="56" width="360" height="170" rx="10" fill="#fff" stroke="#cbd5e1"/>` +
      txt(80, 84, '請複製你的新 API Key', 15, '#0f172a', 700) +
      txt(80, 106, '關閉後就看不到了，請立刻複製保存！', 11, '#dc2626') +
      `<rect x="80" y="120" width="240" height="30" rx="5" fill="#f1f5f9"/>` +
      txt(90, 140, 'gsk_xxxxxxxxxxxxxxxxxxxx', 12, '#334155') +
      btn(328, 121, 72, '複製 Copy') +
      hl(320, 114, 88, 42) +
      btn(300, 182, 100, 'Done', '#e2e8f0', '#0f172a'),
  ),
};
