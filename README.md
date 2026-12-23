# WorkFlow Desk — Client & Project Management Platform

WorkFlow Desk is a web app for small service companies to keep clients, projects and tasks in one
place. A dashboard shows what is open, what is late and what is due next, and an activity log records
every change. Each organization's data is isolated in the database itself, not only in the app code.

**Live demo:** coming soon.

![Dashboard with totals, a chart of tasks by status, upcoming deadlines and open tasks](docs/screenshots/dashboard.png)

## Features

- **Public home page** with an open demo that needs no account.
- **Accounts**: sign up, sign in and sign out. Each signup creates its own organization.
- **Clients**: create, edit, delete, search, and filter by status (lead, active, inactive).
- **Projects**: linked to a client, with status, dates and budget.
- **Tasks**: linked to a project, with assignee, priority, status and due date. The status can be
  changed directly in the list. Filters by project, status, priority, assignee and overdue.
- **Dashboard**: active clients, open projects, open and overdue tasks, tasks by status, deadlines of
  the next 7 days, and the user's own open tasks.
- **Activity log**: who created, changed or deleted what, and when.
- **Details**: pagination, confirmation before deleting, errors next to the field with keyboard focus
  moved to it, loading and empty states, and a layout that works on phones.

## Screenshots

| Tasks | Projects |
| --- | --- |
| ![Task list with filters](docs/screenshots/tasks.png) | ![Project list](docs/screenshots/projects.png) |
| **Clients** | **Activity** |
| ![Client list](docs/screenshots/clients.png) | ![Activity log](docs/screenshots/activity.png) |

<details>
<summary>Sign-in page</summary>

![Sign-in page](docs/screenshots/login.png)

</details>

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Server Components, Server Actions) and React 19
- TypeScript
- [Supabase](https://supabase.com): Postgres 17, Auth and Row Level Security
- Tailwind CSS 4, shadcn/ui on Base UI, Recharts
- Zod for validation
- pgTAP and Playwright for tests, GitHub Actions for CI

## Architecture

```
src/app          Routes: (auth) for signed-out pages, (app) for the signed-in area
src/features     One folder per domain: schema, queries, Server Actions, components
src/components   Shared interface components
src/lib          Supabase clients, auth, validation, dates, pagination
supabase         Migrations, seed data and database tests
e2e              Browser tests
```

- **Reads** happen in Server Components, through the `queries.ts` file of each feature.
- **Writes** go through Server Actions, which validate the input with Zod. The organization always
  comes from the session, never from the form.
- **Tenant isolation**: every business table has an `organization_id`, and RLS policies check that the
  user is a member of that organization.
- **Composite foreign keys**: a project references `(client_id, organization_id)`, and tasks do the
  same for project and assignee. A row cannot point to another organization's data, even if a policy
  or a query is wrong.
- **Triggers** create the profile and organization at signup, and write the activity log, so no code
  path can skip it.

## Security

Several layers check access, so that one mistake is not enough to expose data:

1. The proxy sends signed-out visitors to the sign-in page.
2. Pages and Server Actions verify the user again, using the signed token.
3. Queries filter by the user's organization.
4. RLS policies enforce the same rule in the database, including for direct API calls.

Also:

- The anonymous role has no privileges on the application tables.
- The app uses only the publishable key. No secret key is needed to run it.
- Another organization's record returns the same 404 as one that does not exist.
- Sign-in and sign-up errors do not reveal whether an email is registered.
- The activity log leaves out the content of notes, descriptions, emails and phone numbers.

### Open demo

"Try the demo" signs visitors in to one shared account, on the server. The database refuses to delete
or rename the demo organization, and to change the email or password of its accounts, even through
direct API calls.

`private.reset_demo()` puts the demo data back to its initial state. Run it as the database owner:
`select private.reset_demo();`. It is **not scheduled yet**, so for now visitors see each other's
changes until someone runs it. A visitor who calls the Auth API directly can also end the sessions of
other visitors, who then need to open the demo again.

## Tests

| What | How many | Command |
| --- | --- | --- |
| Database (pgTAP): RLS, isolation between organizations, activity log, open demo | 108 | `supabase test db` |
| Browser (Playwright): sign-up and sign-in, clients, the client → project → task flow, isolation, phone layout, open demo | 16 | `npm run test:e2e` |

CI runs both on every push to `main`, plus type checking, lint and the production build. There, the
browser tests run against the production server and a full local Supabase.

## Local setup (macOS)

You need [Homebrew](https://brew.sh).

```bash
# 1. Tools: Node version manager, container runtime and Supabase CLI
brew install fnm colima docker supabase/tap/supabase
colima start

# 2. Node (the version in .nvmrc) and dependencies.
#    If "node" is not found, set up fnm in your shell: https://github.com/Schniz/fnm#shell-setup
fnm install && fnm use
npm install

# 3. Database: applies the migrations and loads the demo data
supabase start

# 4. Environment: copy the example, then fill it with the values from "supabase status"
cp .env.example .env.local
supabase status

# 5. App, at http://localhost:3000
npm run dev
```

In `.env.local`, use the API URL and the **publishable** key. `DEMO_EMAIL` and `DEMO_PASSWORD` are
optional: without them, the "Try the demo" button is hidden.

The demo accounts are listed at the top of [supabase/seed.sql](supabase/seed.sql). They are for local
development only: never run that file on a hosted project.

For the browser tests, run `npx playwright install chromium` once. Each run creates new accounts in
the local database.

## Known limitations

- **No invites yet.** Each signup is alone in its own organization. The data model, the policies and
  the assignee field are ready for teams, but the app has no way to add a member. The demo data
  includes a team only because the seed creates it.
- **One organization per user** in the interface, although the data model allows more.
- **Dates use UTC.** "Today" and "overdue" change at midnight UTC, which can be a few hours before or
  after the user's own midnight.
- **No password reset or profile page.**

## Roadmap

Not implemented yet:

- Hosted live demo, with a scheduled reset
- Team invites and role management
- Password reset and account settings
- Comments and file attachments on tasks
- Email notifications for deadlines
- Reports and CSV export
