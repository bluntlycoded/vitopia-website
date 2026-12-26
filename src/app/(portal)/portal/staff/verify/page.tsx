import { redirect } from "next/navigation";
import { SecondStep } from "@/components/admin/SecondStep";
import { getUser } from "@/lib/auth/session";
import { at } from "@/lib/portal";
import { staffSignOut } from "../../actions";
export const metadata = { title: "Second step" };
export default async function Page({ searchParams }: { searchParams: Promise<{ scan?: string }> }) {
  const user = await getUser();
  if (!user) redirect(at("/staff/login"));
  if (user.todo === "password") redirect(at("/staff/password"));
  return <SecondStep user={user} to={at((await searchParams).scan !== undefined ? "/staff/scan" : "/staff")} out={at("/staff/login")} leave={staffSignOut} />;
}
