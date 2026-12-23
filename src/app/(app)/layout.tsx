import { AppSidebar } from "@/components/layout/app-sidebar";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { UrlToast } from "@/components/url-toast";
import { getCurrentOrg, requireUser } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(); // second barrier after the proxy
  const org = await getCurrentOrg();

  return (
    <TooltipProvider>
      <UrlToast />
      <SidebarProvider>
        <AppSidebar orgName={org.name} userEmail={user.email} />
        <SidebarInset>
          <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
            <SidebarTrigger />
            <Separator orientation="vertical" className="my-4" />
            <span className="truncate text-sm text-muted-foreground">{org.name}</span>
          </header>
          <div className="flex-1 p-6">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
