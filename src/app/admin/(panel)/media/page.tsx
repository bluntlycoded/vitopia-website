import { MediaCard } from "@/components/admin/MediaLibrary";
import { Uploader } from "@/components/admin/MediaPicker";
import { Denied, Head, pageUser } from "@/components/admin/server";
import { loadMedia } from "@/lib/admin/data";
import { can } from "@/lib/auth/permissions";
export const metadata = { title: "Media library" };
export default async function Page() {
  const user = await pageUser("media"); if (!user) return <Denied />;
  const media = await loadMedia(user.id);
  return <><Head title="Media library"><p>Location data is stripped and every picture is converted to WebP.</p></Head>{can(user.role, "media") && <section className="card"><h2>Upload</h2><Uploader /></section>}{media.length ? <ul className="mediagrid">{media.map((m) => <MediaCard key={m.id} m={m} />)}</ul> : <p className="empty">No pictures yet. The asset list in the project says which ones the site is waiting for.</p>}</>;
}
