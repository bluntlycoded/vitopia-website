import { Scanner } from "@/components/admin/Scanner";
import { Denied, Head, pageUser } from "@/components/admin/server";
export const metadata = { title: "Scan tickets" };
export default async function Page() { return await pageUser("entries") ? <><Head title="Scan tickets"><p>Each ticket works once. A valid scan checks the player in straight away.</p></Head><Scanner /></> : <Denied />; }
