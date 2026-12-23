import { Button } from "@/components/ui/button";
import { getCurrentOrg, requireUser } from "@/lib/auth";
import { signOut } from "@/features/auth/actions";

// Temporary header: the full sidebar layout comes in step 4.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(); // second barrier after the proxy
  const org = await getCurrentOrg();

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="flex items-center justify-between border-b px-6 py-3">
        <div className="font-semibold">
          WorkFlow Desk <span className="font-normal text-muted-foreground">· {org.name}</span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-muted-foreground">{user.email}</span>
          <form action={signOut}>
            <Button type="submit" variant="outline" size="sm">
              Sign out
            </Button>
          </form>
        </div>
      </header>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
