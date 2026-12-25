/** Two votes, kept apart everywhere: each has its own designs, dates, votes and results. A person votes once in each. */
export const KINDS = ["tshirt", "hoodie"] as const;
export type Kind = (typeof KINDS)[number];
/** one, many: as people read them. hash: the end of the address that opens this vote. */
export const KIND: Record<Kind, { one: string; many: string; hash: string }> = { tshirt: { one: "T-shirt", many: "T-shirts", hash: "#tshirts" }, hoodie: { one: "hoodie", many: "hoodies", hash: "#hoodies" } };
export const isKind = (v: unknown): v is Kind => (KINDS as readonly unknown[]).includes(v);
export const forEachKind = <T,>(make: (kind: Kind) => T) => Object.fromEntries(KINDS.map((k) => [k, make(k)])) as Record<Kind, T>;
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
