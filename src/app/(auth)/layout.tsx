import Link from "next/link";

import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col items-center justify-center gap-8 bg-hero p-6">
      <Link
        href="/"
        className="flex items-center gap-3 rounded-lg font-heading text-xl font-bold text-hero-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring"
      >
        <Logo className="size-9" />
        WorkFlow Desk
      </Link>
      <main className="flex w-full justify-center">{children}</main>
    </div>
  );
}
