import { providers, type ProviderId } from './providers';

/** 'custom' = 使用者自己加的其他服務（例如 Replicate、自架服務） */
export type KeyKind = ProviderId | 'custom';

export interface SavedKey {
  id: string;
  provider: KeyKind;
  /** 自訂服務的名稱（provider 為 custom 時使用） */
  name?: string;
  label: string;
  key: string;
  note?: string;
  createdAt: number;
  updatedAt?: number;
  /** 最近一次驗證結果 */
  check?: { ok: boolean; at: number };
}

export interface Profile {
  name: string;
  email: string;
  purpose: string;
}

const KEYS = 'akh.keys';
const PROFILE = 'akh.profile';

function read<T>(k: string, fallback: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
const write = (items: SavedKey[]) => localStorage.setItem(KEYS, JSON.stringify(items));

export const serviceName = (i: Pick<SavedKey, 'provider' | 'name'>) =>
  i.provider === 'custom' ? i.name?.trim() || '其他服務' : providers[i.provider]?.name ?? i.provider;

export function envNameOf(i: Pick<SavedKey, 'provider' | 'name'>): string {
  if (i.provider !== 'custom') return providers[i.provider].envName;
  const base = (i.name ?? '').toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return `${base || 'CUSTOM'}_API_KEY`;
}

function isSavedKey(x: any): x is SavedKey {
  return (
    x &&
    typeof x.key === 'string' &&
    x.key.length > 0 &&
    typeof x.provider === 'string' &&
    (x.provider === 'custom' || x.provider in providers)
  );
}

export const vault = {
  list: (): SavedKey[] => read<SavedKey[]>(KEYS, []).filter(isSavedKey),

  /** 驗證成功時自動存入；同一把 Key 已存在就只更新驗證狀態 */
  add(provider: ProviderId, key: string, label = ''): SavedKey {
    const items = vault.list();
    const found = items.find((i) => i.key === key);
    if (found) {
      found.check = { ok: true, at: Date.now() };
      write(items);
      return found;
    }
    const item: SavedKey = { id: crypto.randomUUID(), provider, key, label, createdAt: Date.now(), check: { ok: true, at: Date.now() } };
    write([item, ...items]);
    return item;
  },

  /** 手動新增或修改。回傳錯誤訊息（空字串代表成功） */
  save(input: Omit<SavedKey, 'id' | 'createdAt'> & { id?: string }): string {
    const key = input.key.trim().replace(/^["']|["']$/g, '');
    if (!key) return '請貼上 Key。';
    if (/\s/.test(key)) return 'Key 裡面有空白或換行，請確認只複製到 Key 本身。';
    if (input.provider === 'custom' && !input.name?.trim()) return '請填寫服務名稱。';
    const items = vault.list();
    const dup = items.find((i) => i.key === key && i.id !== input.id);
    if (dup) return `這把 Key 已經存過了（${serviceName(dup)}${dup.label ? '・' + dup.label : ''}）。`;
    const now = Date.now();
    const existing = input.id ? items.find((i) => i.id === input.id) : undefined;
    if (existing) {
      const keyChanged = existing.key !== key;
      Object.assign(existing, {
        provider: input.provider,
        name: input.provider === 'custom' ? input.name?.trim() : undefined,
        label: input.label.trim(),
        key,
        note: input.note?.trim() || undefined,
        updatedAt: now,
        check: keyChanged ? undefined : existing.check,
      });
      write(items);
    } else {
      write([
        {
          id: crypto.randomUUID(),
          provider: input.provider,
          name: input.provider === 'custom' ? input.name?.trim() : undefined,
          label: input.label.trim(),
          key,
          note: input.note?.trim() || undefined,
          createdAt: now,
        },
        ...items,
      ]);
    }
    return '';
  },

  setCheck(id: string, ok: boolean) {
    const items = vault.list();
    const it = items.find((i) => i.id === id);
    if (it) {
      it.check = { ok, at: Date.now() };
      write(items);
    }
  },

  remove(id: string) {
    write(vault.list().filter((i) => i.id !== id));
  },

  /** .env 格式；同一個服務有多把時，後面的加上 _2、_3 */
  toEnv(): string {
    const count: Record<string, number> = {};
    return vault
      .list()
      .map((i) => {
        const base = envNameOf(i);
        count[base] = (count[base] ?? 0) + 1;
        const name = count[base] === 1 ? base : `${base}_${count[base]}`;
        return `${i.label || i.note ? `# ${serviceName(i)}${i.label ? '・' + i.label : ''}\n` : ''}${name}=${i.key}`;
      })
      .join('\n');
  },

  exportJson(): string {
    return JSON.stringify({ app: 'ai-key-helper', version: 1, exportedAt: new Date().toISOString(), keys: vault.list() }, null, 2);
  },

  /** 匯入備份，相同的 Key 會略過。回傳新增筆數 */
  importJson(text: string): number {
    let data: any;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('檔案不是有效的備份檔（JSON 格式錯誤）。');
    }
    const incoming: any[] = Array.isArray(data) ? data : data?.keys;
    if (!Array.isArray(incoming)) throw new Error('找不到 Key 資料，請確認是從這個網站下載的備份檔。');
    const items = vault.list();
    const have = new Set(items.map((i) => i.key));
    let added = 0;
    for (const x of incoming) {
      if (!isSavedKey(x) || have.has(x.key)) continue;
      items.push({
        id: crypto.randomUUID(),
        provider: x.provider,
        name: typeof x.name === 'string' ? x.name.slice(0, 60) : undefined,
        label: typeof x.label === 'string' ? x.label.slice(0, 60) : '',
        key: x.key,
        note: typeof x.note === 'string' ? x.note.slice(0, 500) : undefined,
        createdAt: Number(x.createdAt) || Date.now(),
        check: undefined,
      });
      have.add(x.key);
      added++;
    }
    write(items);
    return added;
  },

  getProfile: (): Profile => read<Profile>(PROFILE, { name: '', email: '', purpose: '' }),
  setProfile: (p: Profile) => localStorage.setItem(PROFILE, JSON.stringify(p)),
};

export const mask = (k: string) => (k.length <= 12 ? '••••••••' : `${k.slice(0, 6)}••••••${k.slice(-4)}`);
