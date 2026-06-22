import type { Metadata } from "next";
import "./globals.css";
import { Montserrat, Oxanium } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import { getServerUser } from "@/lib/auth/server-user";
import { cn } from "@/lib/utils";

const oxaniumHeading = Oxanium({subsets:['latin'],variable:'--font-heading'});

const montserrat = Montserrat({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  title: "Personal Finance",
  description: "A basic Next.js personal finance app",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getServerUser();

  return (
    <html lang="pt-BR" className={cn("font-sans", montserrat.variable, oxaniumHeading.variable)}>
      <body>
        <AppShell user={user}>{children}</AppShell>
      </body>
    </html>
  );
}
