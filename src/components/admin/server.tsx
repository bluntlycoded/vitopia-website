import "server-only";
import type { ReactNode } from "react";
import { requireStaff } from "@/lib/auth/session";
import { canView, type Area } from "@/lib/auth/permissions";
/** Gate for a page: null when the role may not open this area. */
export async function pageUser(area: Area) { const user = await requireStaff(); return canView(user.role, area) ? user : null; }
export const Denied = () => <Head title="Not part of your role"><p>Ask a Super Admin if you need to change this.</p></Head>;
export const Head = ({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) => <div className="head"><div><h1>{title}</h1>{children}</div>{action && <div className="row">{action}</div>}</div>;
