import { redirect } from "next/navigation";

import { LoginForm } from "@/components/auth/LoginForm";
import { getSafeNextPath } from "@/lib/auth/redirects";
import { getServerUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

type LoginPageProps = {
  searchParams: Promise<{ next?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = getSafeNextPath(params.next);
  const user = await getServerUser();

  if (user) redirect(nextPath);

  return <LoginForm nextPath={nextPath} />;
}
