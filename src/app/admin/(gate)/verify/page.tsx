import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SecondStep } from "@/components/admin/SecondStep";
import { getUser } from "@/lib/auth/session";
import { endSession } from "@/lib/auth/sign-in";
export const metadata: Metadata = { title: "Second step" };
async function leave() { "use server"; await endSession(); }
export default async function Page() {
  const user = await getUser();
  if (!user) redirect("/vitapadmins/login");
  if (user.todo === "password") redirect("/vitapadmins/password");
  return <SecondStep user={user} to="/vitapadmins" out="/vitapadmins/login" leave={leave} />;
}
