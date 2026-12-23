import { cn } from "cn";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export default function AppNotFound() {
  return (
    <div className="grid justify-items-start gap-4">
      <h1 className="text-2xl font-semibold">Not found</h1>
      <p className="text-muted-foreground">This page does not exist or is no longer available.</p>
      <Link href="/dashboard" className={cn(buttonVariants({ variant: "outline" }))}>
        Back to dashboard
      </Link>
    </div>
  );
}
