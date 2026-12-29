type Run = (sql: string, params?: unknown[]) => Promise<any[]>; // eslint-disable-line @typescript-eslint/no-explicit-any
export function load(run: Run, data: unknown): Promise<{ tables: Record<string, number>; kept: number; private: boolean }>;
export function holdsPeople(data: unknown): boolean;
export const PRIVATE: Set<string>;
