// OpenRouter OAuth PKCE：使用者授權後直接拿到屬於他的 API Key
const VERIFIER = 'akh.or.verifier';

function base64url(bytes: Uint8Array): string {
  let s = '';
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const callbackUrl = () => `${location.origin}${location.pathname}`;

export async function startOpenRouterLogin() {
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(48)));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  sessionStorage.setItem(VERIFIER, verifier);
  const url = new URL('https://openrouter.ai/auth');
  url.searchParams.set('callback_url', callbackUrl());
  url.searchParams.set('code_challenge', base64url(new Uint8Array(digest)));
  url.searchParams.set('code_challenge_method', 'S256');
  location.href = url.toString();
}

/** 若網址帶有 ?code=，換成 API Key；沒有則回傳 null */
export async function finishOpenRouterLogin(): Promise<string | null> {
  const params = new URLSearchParams(location.search);
  const code = params.get('code');
  if (!code) return null;
  history.replaceState(null, '', callbackUrl() + location.hash);
  const verifier = sessionStorage.getItem(VERIFIER);
  sessionStorage.removeItem(VERIFIER);
  if (!verifier) throw new Error('授權逾時或在不同分頁完成，請再按一次「一鍵連結」。');
  const res = await fetch('https://openrouter.ai/api/v1/auth/keys', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, code_verifier: verifier, code_challenge_method: 'S256' }),
  }).catch(() => null);
  if (!res) throw new Error('連不上 OpenRouter，請檢查網路後再試。');
  if (!res.ok) throw new Error(`OpenRouter 換取 Key 失敗（${res.status}），請再試一次。`);
  const data = await res.json();
  if (!data.key) throw new Error('OpenRouter 沒有回傳 Key，請再試一次。');
  return data.key as string;
}
