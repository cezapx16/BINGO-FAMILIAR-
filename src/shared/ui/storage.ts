/** localStorage a prueba de fallos (modo privado, cuota, SSR). */
export const storage = {
  get<T>(key: string): T | null {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "null") as T | null;
    } catch {
      return null;
    }
  },
  set(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  },
  del(key: string) {
    try {
      localStorage.removeItem(key);
    } catch {}
  },
};

export const hostKey = (code: string) => `bingo:host:${code}`;
export const playerKey = (code: string) => `bingo:p:${code}`;
export const marksKey = (code: string, round: number, token: string) => `bingo:m:${code}:${round}:${token}`;
