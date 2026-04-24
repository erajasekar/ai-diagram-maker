import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import EvalPage from "@/components/eval/EvalPage";

export const dynamic = "force-dynamic";

export default async function EvalPageRoute() {
  const user = await getUser();
  if (!user) redirect("/login");
  return <EvalPage />;
}
