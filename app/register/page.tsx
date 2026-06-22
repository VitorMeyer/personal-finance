import { redirect } from "next/navigation";

import { RegisterForm } from "@/components/auth/RegisterForm";
import { getSafeNextPath } from "@/lib/auth/redirects";
import { getServerUser } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";

type RegisterPageProps = {
  searchParams: Promise<{ next?: string }>;
};

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const params = await searchParams;
  const nextPath = getSafeNextPath(params.next);
  const user = await getServerUser();

  if (user) redirect(nextPath);

  return <RegisterForm nextPath={nextPath} />;
}
