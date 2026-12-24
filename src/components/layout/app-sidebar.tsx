"use client";

import { cn } from "cn";
import {
  ActivityIcon,
  ChevronsUpDownIcon,
  FolderKanbanIcon,
  LayoutDashboardIcon,
  ListTodoIcon,
  LogOutIcon,
  UsersIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Logo } from "@/components/logo";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { signOut } from "@/features/auth/actions";

/** The accent color is only for the current page. Pointing at anything else tints it. */
const TINT_ON_HOVER =
  "not-data-active:hover:bg-sidebar-foreground/8 not-data-active:hover:text-sidebar-foreground not-data-active:active:bg-sidebar-foreground/12 not-data-active:active:text-sidebar-foreground data-open:hover:bg-sidebar-foreground/8 data-open:hover:text-sidebar-foreground";

const NAV_ITEMS = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboardIcon },
  { title: "Clients", href: "/clients", icon: UsersIcon },
  { title: "Projects", href: "/projects", icon: FolderKanbanIcon },
  { title: "Tasks", href: "/tasks", icon: ListTodoIcon },
  { title: "Activity", href: "/activity", icon: ActivityIcon },
];

type AppSidebarProps = { orgName: string; accountName: string };

export function AppSidebar({ orgName, accountName }: AppSidebarProps) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2.5 py-2 pl-1 group-data-[collapsible=icon]:pl-0">
          <Logo className="size-9 shrink-0 group-data-[collapsible=icon]:size-8" />
          <div className="grid leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate font-heading text-base font-bold">WorkFlow Desk</span>
            <span className="truncate text-xs text-sidebar-foreground/75">{orgName}</span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <nav aria-label="Main">
              <SidebarMenu className="gap-1">
                {NAV_ITEMS.map(({ title, href, icon: Icon }) => {
                  // Also active on nested pages, such as /clients/123.
                  const isActive = pathname === href || pathname.startsWith(`${href}/`);
                  return (
                    <SidebarMenuItem key={href}>
                      <SidebarMenuButton
                        isActive={isActive}
                        tooltip={title}
                        className={cn("h-10 gap-3 px-3 data-active:font-semibold", TINT_ON_HOVER)}
                        render={
                          <Link
                            href={href}
                            aria-current={isActive ? "page" : undefined}
                            onClick={() => setOpenMobile(false)}
                          />
                        }
                      >
                        <Icon />
                        <span>{title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <SidebarMenuButton size="lg" aria-label="Account menu" className={TINT_ON_HOVER} />
                }
              >
                <Avatar className="size-8">
                  <AvatarFallback className="bg-highlight text-highlight-foreground">{accountName[0].toUpperCase()}</AvatarFallback>
                </Avatar>
                <span className="truncate">{accountName}</span>
                <ChevronsUpDownIcon className="ml-auto" />
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="min-w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="truncate">{accountName}</DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <form action={signOut}>
                  {/* Stay open on click: closing would remove the form before it submits. */}
                  <DropdownMenuItem
                    nativeButton
                    closeOnClick={false}
                    render={<button type="submit" className="w-full" />}
                  >
                    <LogOutIcon />
                    Sign out
                  </DropdownMenuItem>
                </form>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
