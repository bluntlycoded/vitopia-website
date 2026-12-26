export function look(run: (sql: string, params?: unknown[]) => Promise<unknown[]>, minutes: number): Promise<{ alarm: boolean; says: string }[]>;
