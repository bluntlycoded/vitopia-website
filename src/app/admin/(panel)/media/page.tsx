import { MediaCard } from "@/components/admin/MediaLibrary";
import { Uploader } from "@/components/admin/MediaPicker";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { after } from "next/server";
import { checkPictures, hidePictures } from "@/app/admin/actions";
import { finishRemovals } from "@/lib/admin/pictures";
import { ActionButton } from "@/components/admin/Chrome";
import { OLD_PUBLIC } from "@/lib/admin/old-public";
import { asUser } from "@/lib/database/client";
import { loadMedia } from "@/lib/admin/data";
import { can } from "@/lib/auth/permissions";
import { SQL } from "@/lib/database/query";
export const metadata = { title: "Media library" };
export default async function Page() {
  const user = await pageUser("media"); if (!user) return <Denied />;
  const top = user.role === "super_admin", media = await loadMedia(user.id), [state] = await asUser(user.id, (sql) => sql<{ n: number; waiting: number; open: number; problem: string | null }>(SQL`select (select count(*)::int from public.media where ${OLD_PUBLIC}) as n, w.waiting, w.open_to_all as open, w.problem from app.removals_waiting() w`)), { n = 0, waiting = 0, open = 0, problem = null } = state ?? {};
  if (waiting) after(() => finishRemovals().catch((e) => console.error("Picture files:", e instanceof Error ? e.message : "failed"))); // whatever was left half done is taken up again here
  return <><Head title="Media library"><p>Location data is stripped and every picture is converted to WebP.</p></Head>{can(user.role, "media") && <section className="card"><h2>Upload</h2><Uploader /></section>}{top && <section className="card"><h2>Picture files</h2>{!!(n || open) && <p className="note bad">{n + open} {n + open === 1 ? "picture still opens" : "pictures still open"} at the old public address, for anyone who has it. Making them private changes nothing on the website.</p>}{waiting > open && <p className="note">{waiting - open} deleted {waiting - open === 1 ? "file is" : "files are"} still to be removed. The website tries again by itself.</p>}{waiting > 0 && problem && <p className="quiet">Last answer from the store: {problem}</p>}<p>Check the folders to find files that were left behind, and pictures whose file is missing.</p><div className="row">{!!(n || open) && <ActionButton className="main" run={hidePictures} confirm={{ title: `Make ${n + open} ${n + open === 1 ? "picture" : "pictures"} private?`, body: "Each one is copied to the private folder and compared, and only then removed from the public one. The website, the vote and the dashboard keep showing them.", yes: "Make them private" }}>Make them private</ActionButton>}<ActionButton run={checkPictures}>Check the folders</ActionButton></div></section>}{media.length ? <ul className="mediagrid">{media.map((m) => <MediaCard key={m.id} m={m} />)}</ul> : <p className="empty">No pictures yet. The asset list in the project says which ones the site is waiting for.</p>}</>;
}
