/**
 * Files that do not exist, such as /brand/none.png. Missing pages never come here: the proxy sends them to the public "not found" page.
 * Without this, Next answers with a page that it builds for one visitor and then keeps for all, and the address of the first one, a private one perhaps, stands in it.
 */
export const dynamic = "force-dynamic";
export const GET = () => new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
