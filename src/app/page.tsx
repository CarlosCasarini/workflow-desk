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

import { Logo } from "@/components/logo";
import { DemoButton } from "@/features/auth/components/demo-button";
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

const linkOnBlue =
  "inline-flex h-10 items-center rounded-lg font-medium outline-none hover:bg-white/15 focus-visible:ring-3 focus-visible:ring-white/60";

export default async function HomePage() {
  // The proxy already does this; pages check for themselves too.
  if (await getCurrentUser()) redirect("/dashboard");

  return (
    <>
      <div className="overflow-hidden bg-primary text-primary-foreground">
        <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-5">
          <span className="flex items-center gap-3 font-heading text-xl font-bold">
            <Logo inverted className="size-9" />
            WorkFlow Desk
          </span>
          <nav aria-label="Account" className="flex gap-2">
            <Link href="/login" className={cn(linkOnBlue, "px-3")}>
              Sign in
            </Link>
            <Link href="/signup" className={cn(linkOnBlue, "border border-white px-4 max-sm:hidden")}>
              Create account
            </Link>
          </nav>
        </header>

        <section className="mx-auto grid w-full max-w-6xl gap-12 px-6 pt-10 sm:pt-14">
          <div className="grid items-end gap-x-14 gap-y-8 lg:grid-cols-[3fr_2fr]">
            <h1 className="text-5xl leading-none font-semibold tracking-tighter text-balance sm:text-6xl lg:text-7xl">
              Know what’s due before your client asks
            </h1>
            <div className="grid gap-5">
              <p className="text-lg">
                Clients, projects and tasks in one place, for small service companies. See what is
                open, what is late and what is due next.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <DemoButton onColor />
                <p className="max-w-60 text-sm">
                  No sign-up needed. You get your own workspace with sample data, deleted after 24
                  hours.
                </p>
              </div>
            </div>
          </div>
          <div className="h-56 overflow-hidden rounded-t-xl ring-6 ring-white/25 sm:h-96 lg:h-[36rem]">
            <Image
              src={dashboardImage}
              alt="The dashboard, with totals, the deadlines of the next 7 days, open tasks and tasks by status"
              sizes="(min-width: 1152px) 1104px, 100vw"
              preload
              className="h-auto w-full max-sm:w-[40rem] max-sm:max-w-none"
            />
          </div>
        </section>
      </div>

      <main className="mx-auto grid w-full max-w-6xl gap-20 px-6 py-20">
        <section aria-labelledby="benefits" className="grid gap-10">
          <h2 id="benefits" className="text-3xl font-semibold sm:text-4xl">
            Less time looking for information
          </h2>
          <ul className="grid gap-10 md:grid-cols-3">
            {BENEFITS.map(({ title, text }) => (
              <li key={title} className="grid content-start gap-2 border-t-2 border-foreground pt-4">
                <h3 className="text-xl font-semibold">{title}</h3>
                <p className="text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="features" className="grid gap-10">
          <h2 id="features" className="text-3xl font-semibold sm:text-4xl">
            What it does today
          </h2>
          <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="grid content-start gap-2 rounded-lg bg-muted p-6">
                <Icon aria-hidden="true" className="size-6 text-primary" />
                <h3 className="mt-2 text-lg font-semibold">{title}</h3>
                <p className="text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <div className="mt-auto bg-foreground text-background">
        <section
          aria-labelledby="stack"
          className="mx-auto grid w-full max-w-6xl gap-3 px-6 pt-16 pb-12"
        >
          <h2 id="stack" className="text-3xl font-semibold sm:text-4xl">
            Built with
          </h2>
          <p className="text-lg text-background/80">{TECH_STACK.join(" · ")}</p>
        </section>
        <footer className="mx-auto w-full max-w-6xl px-6 pb-10 text-sm text-background/80">
          Built by Carlos Casarini
        </footer>
      </div>
    </>
  );
}
