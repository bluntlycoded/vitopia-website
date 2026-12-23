/** Entry statuses a coordinator can meet. Teams still being formed stay private to their players. */
export const ENTRY_STATUS: Record<string, string> = { submitted: "To check", confirmed: "Confirmed", rejected: "Rejected", cancelled: "Cancelled" };
export const EntryBadge = ({ status }: { status: string }) => <span className={`badge ${{ submitted: "draft", confirmed: "published" }[status] ?? ""}`}>{ENTRY_STATUS[status] ?? status}</span>;
