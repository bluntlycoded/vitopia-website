type Run = (sql: string, params?: unknown[]) => Promise<any[]>; // eslint-disable-line @typescript-eslint/no-explicit-any
export interface Backup { made: string; tables: Record<string, { cols: string[]; rows: string[] }> }
export function seal(data: unknown, pass: string): Buffer;
export function unseal(file: Buffer, pass: string): any; // eslint-disable-line @typescript-eslint/no-explicit-any
export function dump(run: Run): Promise<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export function restore(run: Run, data: Backup): Promise<Record<string, number>>;
export function counts(run: Run, names: string[]): Promise<Record<string, number>>;
export function drill(data: unknown): Promise<{ tables: number; rows: number; off: string[]; record: number; broken: string | null }>;
