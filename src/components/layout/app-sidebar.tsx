"use client";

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

const NAV_ITEMS = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboardIcon },
  { title: "Clients", href: "/clients", icon: UsersIcon },
  { title: "Projects", href: "/projects", icon: FolderKanbanIcon },
  { title: "Tasks", href: "/tasks", icon: ListTodoIcon },
  { title: "Activity", href: "/activity", icon: ActivityIcon },
];

type AppSidebarProps = { orgName: string; userEmail: string | null };

export function AppSidebar({ orgName, userEmail }: AppSidebarProps) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const accountName = userEmail ?? "Account";

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="grid px-2 py-1.5 leading-tight group-data-[collapsible=icon]:hidden">
          <span className="truncate font-semibold">WorkFlow Desk</span>
          <span className="truncate text-xs text-muted-foreground">{orgName}</span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <nav aria-label="Main">
              <SidebarMenu>
                {NAV_ITEMS.map(({ title, href, icon: Icon }) => {
                  // Also active on nested pages, such as /clients/123.
                  const isActive = pathname === href || pathname.startsWith(`${href}/`);
                  return (
                    <SidebarMenuItem key={href}>
                      <SidebarMenuButton
                        isActive={isActive}
                        tooltip={title}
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
                render={<SidebarMenuButton size="lg" aria-label="Account menu" />}
              >
                <Avatar className="size-8">
                  <AvatarFallback>{accountName[0].toUpperCase()}</AvatarFallback>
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
