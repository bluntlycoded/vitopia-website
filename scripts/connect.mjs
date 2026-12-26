// One connection for the maintenance scripts, encrypted and checked (scripts/db-tls.mjs).
import postgres from "postgres";
import { databaseAddress, tlsFor } from "./db-tls.mjs";
export function connect(address = process.env.DATABASE_URL, more = {}) {
  if (!address) throw new Error("Set DATABASE_URL first");
  const url = databaseAddress(address);
  return postgres(url, { prepare: false, max: 1, connect_timeout: 20, ssl: tlsFor(url), ...more });
}
