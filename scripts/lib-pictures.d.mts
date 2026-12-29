export interface Pictures { kind: string; made: string; pictures: { name: string; sum: string; data: string }[] }
export function collect(list: { name: string; bytes: number }[], read: (name: string) => Promise<Buffer | null>): Promise<Pictures>;
export function deliver(file: unknown, store: { closed(): Promise<boolean>; read(name: string): Promise<Buffer | null>; write(name: string, data: Buffer): Promise<void> }): Promise<{ all: number; added: number }>;
