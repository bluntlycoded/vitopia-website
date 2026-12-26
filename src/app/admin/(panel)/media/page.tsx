import { MediaCard } from "@/components/admin/MediaLibrary";
import { Uploader } from "@/components/admin/MediaPicker";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { hidePictures } from "@/app/admin/actions";
import { ActionButton } from "@/components/admin/Chrome";
import { OLD_PUBLIC } from "@/lib/media/sizes";
import { asUser } from "@/lib/database/client";
import { loadMedia } from "@/lib/admin/data";
import { can } from "@/lib/auth/permissions";
export const metadata = { title: "Media library" };
export default async function Page() {
  const user = await pageUser("media"); if (!user) return <Denied />;
  const media = await loadMedia(user.id), [old] = user.role === "super_admin" ? await asUser(user.id, (sql) => sql<{ n: number }>(`select count(*)::int as n from public.media where ${OLD_PUBLIC}`)) : [];
  return <><Head title="Media library"><p>Location data is stripped and every picture is converted to WebP.</p></Head>{can(user.role, "media") && <section className="card"><h2>Upload</h2><Uploader /></section>}{!!old?.n && <section className="card"><h2>Older pictures</h2><p>{old.n} pictures that are not on the website still lie in the old public folder. Someone who has the exact address of one can open it. Making them private changes nothing on the website.</p><ActionButton run={hidePictures} confirm={{ title: `Make ${old.n} pictures private?`, body: "Each one is copied to the private folder and checked, and only then removed from the public one. The vote and the dashboard keep showing them.", yes: "Make them private" }}>Make them private</ActionButton></section>}{media.length ? <ul className="mediagrid">{media.map((m) => <MediaCard key={m.id} m={m} />)}</ul> : <p className="empty">No pictures yet. The asset list in the project says which ones the site is waiting for.</p>}</>;
}
