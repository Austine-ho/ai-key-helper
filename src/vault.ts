import { providers, type ProviderId } from './providers';

export interface SavedKey {
  id: string;
  provider: ProviderId;
  label: string;
  key: string;
  createdAt: number;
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

export const vault = {
  list: (): SavedKey[] => read<SavedKey[]>(KEYS, []),
  add(provider: ProviderId, key: string, label = ''): SavedKey {
    const items = vault.list().filter((i) => i.key !== key);
    const item: SavedKey = { id: crypto.randomUUID(), provider, key, label, createdAt: Date.now() };
    items.unshift(item);
    localStorage.setItem(KEYS, JSON.stringify(items));
    return item;
  },
  remove(id: string) {
    localStorage.setItem(KEYS, JSON.stringify(vault.list().filter((i) => i.id !== id)));
  },
  toEnv(): string {
    const seen = new Set<string>();
    return vault
      .list()
      .filter((i) => !seen.has(i.provider) && seen.add(i.provider))
      .map((i) => `${providers[i.provider].envName}=${i.key}`)
      .join('\n');
  },
  getProfile: (): Profile => read<Profile>(PROFILE, { name: '', email: '', purpose: '' }),
  setProfile: (p: Profile) => localStorage.setItem(PROFILE, JSON.stringify(p)),
};

export const mask = (k: string) => (k.length <= 12 ? '••••' : `${k.slice(0, 6)}••••••${k.slice(-4)}`);
