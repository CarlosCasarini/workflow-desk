import { cn } from "cn";
import {
  ActivityIcon,
  FolderKanbanIcon,
  LayoutDashboardIcon,
  ListTodoIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { DemoButton } from "@/features/auth/components/demo-button";
import { getDemoCredentials } from "@/features/auth/demo";
import { getCurrentUser } from "@/lib/auth";

import dashboardImage from "../../docs/screenshots/dashboard.png";

const BENEFITS = [
  {
    title: "One place for the work",
    text: "Clients, their projects and every task are linked, instead of spread over spreadsheets and chats.",
  },
  {
    title: "Nothing slips by",
    text: "Overdue work and the deadlines of the next 7 days are on the first page you see.",
  },
  {
    title: "A clear history",
    text: "Every change is recorded with who made it and when, with no extra effort.",
  },
];

const FEATURES = [
  {
    icon: LayoutDashboardIcon,
    title: "Dashboard",
    text: "Active clients, open and overdue work, and tasks by status.",
  },
  {
    icon: UsersIcon,
    title: "Clients",
    text: "Contacts and notes, from lead to active client, with search and filters.",
  },
  {
    icon: FolderKanbanIcon,
    title: "Projects",
    text: "Status, dates and budget for each project, linked to its client.",
  },
  {
    icon: ListTodoIcon,
    title: "Tasks",
    text: "Priority, assignee and due date. Change the status right in the list.",
  },
  {
    icon: ActivityIcon,
    title: "Activity log",
    text: "Who created, changed or deleted what, written by the database itself.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Isolated data",
    text: "The database checks the organization on every read and every write.",
  },
];

const TECH_STACK = [
  "Next.js",
  "React",
  "TypeScript",
  "Supabase",
  "PostgreSQL",
  "Tailwind CSS",
  "Playwright",
  "pgTAP",
];

export default async function HomePage() {
  // The proxy already does this; pages check for themselves too.
  if (await getCurrentUser()) redirect("/dashboard");
  const hasDemo = getDemoCredentials() !== null;

  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-4">
          <span className="font-semibold">WorkFlow Desk</span>
          <nav aria-label="Account" className="flex gap-2">
            <Link href="/login" className={cn(buttonVariants({ variant: "ghost" }))}>
              Sign in
            </Link>
            <Link href="/signup" className={cn(buttonVariants({ variant: "outline" }))}>
              Create account
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-5xl gap-20 px-6 py-16">
        <section className="grid gap-10">
          <div className="grid max-w-2xl gap-6">
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Clients, projects and tasks in one place
            </h1>
            <p className="text-lg text-muted-foreground">
              WorkFlow Desk helps small service companies see what is open, what is late and what
              is due next.
            </p>
            <div className="grid gap-3">
              <div className="flex flex-wrap items-start gap-3">
                {hasDemo && <DemoButton />}
                <Link
                  href="/signup"
                  className={cn(
                    buttonVariants({ variant: hasDemo ? "outline" : "default", size: "lg" }),
                  )}
                >
                  Create account
                </Link>
              </div>
              {hasDemo && (
                <p className="text-sm text-muted-foreground">
                  No sign-up needed. The demo is shared and its data is fictional, so do not enter
                  anything private.
                </p>
              )}
            </div>
          </div>
          <Image
            src={dashboardImage}
            alt="The dashboard, with totals, a chart of tasks by status, upcoming deadlines and open tasks"
            sizes="(min-width: 1024px) 976px, 100vw"
            preload
            className="h-auto w-full rounded-xl border shadow-sm"
          />
        </section>

        <section aria-labelledby="benefits" className="grid gap-6">
          <h2 id="benefits" className="text-2xl font-semibold">
            Less time looking for information
          </h2>
          <ul className="grid gap-8 md:grid-cols-3">
            {BENEFITS.map(({ title, text }) => (
              <li key={title} className="grid content-start gap-2">
                <h3 className="font-medium">{title}</h3>
                <p className="text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="features" className="grid gap-6">
          <h2 id="features" className="text-2xl font-semibold">
            What it does today
          </h2>
          <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3">
                <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                <div className="grid gap-1">
                  <h3 className="font-medium">{title}</h3>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="stack" className="grid gap-3">
          <h2 id="stack" className="text-2xl font-semibold">
            Built with
          </h2>
          <p className="text-muted-foreground">{TECH_STACK.join(" · ")}</p>
        </section>
      </main>
    </>
  );
}
