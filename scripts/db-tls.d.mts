export const SUPABASE_CA: string;
export function tlsFor(address: string): false | { rejectUnauthorized: true; servername: string; minVersion: "TLSv1.2"; ca?: string };
export function databaseAddress(v: string | undefined): string;
