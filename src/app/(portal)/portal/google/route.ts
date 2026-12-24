import { googleStart } from "@/lib/auth/google";
export const dynamic = "force-dynamic";
export const GET = () => googleStart("player");
