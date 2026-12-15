# PROBLEMTRACE – Intelligent Real-World Problem Discovery and Solution Network

> **Discover Problems. Connect Solutions.**  
> Live Application: [https://problemtrace.app.beta4ge.cv](https://problemtrace.app.beta4ge.cv)

---

## Table of Contents

1. [Introduction](#introduction)
2. [Problem Statement](#problem-statement)
3. [Proposed Solution](#proposed-solution)
4. [Project Objectives](#project-objectives)
5. [Implemented Features](#implemented-features)
6. [Planned & Proposed Features](#planned--proposed-features)
7. [User Workflow](#user-workflow)
8. [System Architecture](#system-architecture)
9. [Technology Stack](#technology-stack)
10. [Frontend Architecture](#frontend-architecture)
11. [Backend & Supabase Architecture](#backend--supabase-architecture)
12. [Database Structure](#database-structure)
13. [Authentication & Authorisation](#authentication--authorisation)
14. [Row Level Security & Data Protection](#row-level-security--data-protection)
15. [Project Folder Structure](#project-folder-structure)
16. [Installation & Local Setup](#installation--local-setup)
17. [Environment Variables](#environment-variables)
18. [Development Commands](#development-commands)
19. [Deployment](#deployment)
20. [Screenshots](#screenshots)
21. [Future Roadmap](#future-roadmap)
22. [Contributing](#contributing)
23. [Security](#security)
24. [Acknowledgements](#acknowledgements)

---

## Introduction

Every meaningful innovation starts with a well-defined problem. **PROBLEMTRACE** is a collaborative platform built to help researchers, students, developers, engineers, entrepreneurs, and organisations report real-world problems, discover related challenges, connect with skilled contributors, and build a structured network of problem-solving knowledge.

## Problem Statement

Real-world problem-solving is often fragmented across disconnected forums, chat threads, and isolated repositories:
- Duplicate problems are repeatedly investigated without awareness of prior attempts.
- Hard physical, environmental, and resource constraints are rarely documented alongside problem descriptions.
- Contributors with complementary skills struggle to discover relevant challenges.
- Failed approaches ("dead-ends") are seldom recorded, causing teams to repeat the same mistakes.

## Proposed Solution

PROBLEMTRACE brings structured problem briefs, contributor discovery, engagement, and real-time collaboration into a single Next.js and Supabase-backed workspace where:
- Problems are published with structured metadata (category, status, skills, constraints, resources, environmental conditions, and media).
- Contributors can follow peers, like, comment, bookmark, and share 24-hour stories.
- Real-time notifications keep collaborators informed of activity on their briefs.

## Project Objectives

- Provide a public landing experience for discovering public problem briefs without requiring an account.
- Enforce strict user identity isolation and Row Level Security (RLS) for all authenticated actions.
- Support rich media uploads (avatars, post media, and 24-hour stories) via Supabase Storage.
- Maintain a responsive, accessible, theme-customizable interface across desktop and mobile.

## Implemented Features

- **Public Landing Page (`/`)**: Hero, How It Works, Core Features overview, live read-only public problem previews, and database-backed platform impact counts.
- **Supabase Authentication**: Signup with email verification (`/auth/callback` PKCE flow requiring explicit login at `/login?verified=1`), login, logout, forgot-password, and reset-password.
- **Profiles & Follow System**: Automatic profile creation on signup (`0005_auth_profile_trigger.sql`), owner-only profile editing, avatar upload (`avatars` bucket), follow/unfollow, followers/following lists, and researcher search/suggestions.
- **Posts CRUD & Media**: Create, read, edit, and delete problem briefs (`posts` table) with image uploads to the `post-media` bucket and strict author-only edit/delete enforcement.
- **Engagement**: Likes, comments (with author-only edit/delete), and bookmarks backed by Supabase PostgreSQL.
- **Real-Time Notifications**: Database triggers (`0006_notifications_triggers_and_realtime.sql`) for likes, comments, and follows, streamed via Supabase Realtime to `NotificationsDrawer`.
- **24-Hour Stories**: Image/video story uploads (`story-media` bucket), grouped story bar, full-screen viewer, single view recording, optimistic likes, and owner-only viewer list (`0008_stories_system.sql`).
- **Settings Center**: Persistent Light/Dark/System theme, accent colors, font family/size, layout density, reduced motion, high contrast, English/Tamil UI strings, data export, and account deletion request (`0007_user_preferences.sql`).

## Planned & Proposed Features

- Full AI-powered semantic duplicate detection and builder matching backed by vector embeddings.
- Interactive Problem Heatmap and automated CDEV constraint solver.
- Moderation backend for post reporting and blocked-users management.
- Full `auth.users` deletion via a server-side admin endpoint.

## User Workflow

1. **Discover**: Unauthenticated visitors browse the public landing page and public problem previews at `/`.
2. **Sign Up & Verify**: New users register at `/signup`, confirm their email via the PKCE verification link, and log in at `/login?verified=1`.
3. **Collaborate**: Authenticated users publish problem briefs, upload diagrams, follow researchers, comment, like, bookmark, and post 24-hour stories.
4. **Track**: Real-time notifications alert authors to new likes, comments, and followers.

## System Architecture

```mermaid
flowchart LR
  Browser["Next.js 16 Client (React 19 + Tailwind CSS 4)"] -->|"SSR / API Routes"| Server["Next.js App Router & Proxy"]
  Browser -->|"Auth, Storage, Realtime"| Supabase["Supabase (Auth, PostgreSQL + RLS, Storage, Realtime)"]
  Server -->|"Server Client (@supabase/ssr)"| Supabase
```

## Technology Stack

Verified from `package.json`:
- **Framework**: Next.js `16.4.5` (App Router, Turbopack)
- **UI**: React `19.3.0`, TypeScript `^5`, Tailwind CSS `^4`, `lucide-react`
- **Backend / Database / Auth / Storage / Realtime**: `@supabase/supabase-js`, `@supabase/ssr`
- **Visualisation**: `@xyflow/react`, `recharts`
- **Linting**: `eslint` `^9`

## Frontend Architecture

- `src/components/landing/PublicLandingPage.tsx`: Public landing page for unauthenticated visitors.
- `src/components/auth/AuthProvider.tsx`: Authoritative client-side session and profile state synced via `supabase.auth.getUser()` and `onAuthStateChange`.
- `src/components/settings/PreferencesProvider.tsx`: Global theme, typography, accessibility, and language (`en` / `ta`) state persisted in `localStorage` and synced with `/api/preferences`.
- `src/components/layout/LeftSidebar.tsx`: Responsive, collapsible navigation sidebar.
- `src/components/feed/*`, `src/components/profile/*`, `src/components/notifications/*`: Feed, stories, post cards, profile management, and real-time notifications.

## Backend & Supabase Architecture

- `src/lib/supabase/client.ts`: Browser Supabase client (`createBrowserClient`).
- `src/lib/supabase/server.ts`: Server Supabase client (`createServerClient` with Next.js `cookies()`).
- `src/proxy.ts` & `src/lib/supabase/proxy.ts`: Next.js 16 session refresh proxy.
- `src/lib/supabase/*Service.ts`: Domain services (`profileFollowService.ts`, `postService.ts`, `engagementService.ts`, `notificationService.ts`, `storyService.ts`).

## Database Structure

Defined in `supabase/migrations/`:
- `0001_initial_schema.sql`: `profiles`, `posts`, `comments`, `likes`, `bookmarks`, `follows`, `notifications`, `communities`, `community_members`.
- `0002_indexes.sql`: Performance indexes for lookups and feed sorting.
- `0003_rls_policies.sql`: Row Level Security policies across all core tables.
- `0004_storage_buckets.sql`: `avatars`, `post-media`, `project-files`, and `evidence-artifacts` buckets and policies.
- `0005_auth_profile_trigger.sql`: Automatic profile creation trigger on `auth.users` signup.
- `0006_notifications_triggers_and_realtime.sql`: Like/comment/follow notification triggers, deduplication index, and `supabase_realtime` publication.
- `0007_user_preferences.sql`: `user_preferences` table with owner-only RLS.
- `0008_stories_system.sql`: `stories`, `story_views`, `story_likes`, `story-media` bucket, and `cleanup_expired_stories()`.

## Authentication & Authorisation

- Authentication is handled by Supabase Auth using PKCE (`exchangeCodeForSession` in `src/app/auth/callback/route.ts`).
- Server-side API routes always derive the current user from `supabase.auth.getUser()` and never trust client-supplied user IDs.

## Row Level Security & Data Protection

- RLS is enabled on all exposed tables.
- Mutations verify ownership (`auth.uid() = author_id` / `user_id` / `recipient_id`), and `user_preferences` / `notifications` / `profiles` enforce strict owner-only access.

## Project Folder Structure

```text
PROBLEMTRACE/
├── src/
│   ├── app/
│   │   ├── api/            # Next.js Route Handlers (posts, users, stories, notifications, preferences, public)
│   │   ├── auth/callback/  # PKCE verification callback
│   │   ├── login/          # Login page
│   │   ├── signup/         # Signup page
│   │   ├── forgot-password/
│   │   ├── reset-password/
│   │   ├── layout.tsx      # Root layout, SEO metadata, JSON-LD, theme script
│   │   ├── page.tsx        # Public landing (unauthenticated) / Main app (authenticated)
│   │   ├── robots.ts       # robots.txt generator
│   │   └── sitemap.ts      # sitemap.xml generator
│   ├── components/         # UI components (auth, feed, landing, layout, notifications, profile, settings, users)
│   ├── lib/supabase/       # Supabase clients and domain services
│   └── types/              # Shared TypeScript interfaces
├── supabase/migrations/    # Versioned SQL migrations (0001 - 0008)
└── package.json
```

## Installation & Local Setup

```bash
git clone https://github.com/dhivya-1010/SmartPark.git
cd PROBLEMTRACE
npm install
```

Apply the SQL migrations in `supabase/migrations/` (`0001` through `0008`) in order in your Supabase SQL Editor.

## Environment Variables

Create `.env.local` in the `PROBLEMTRACE` root (never commit this file):

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

## Development Commands

```bash
npm run dev       # Start development server (runs build-css.mjs first)
npm run build     # Build Tailwind CSS and Next.js production bundle
npm run start     # Start production server
npm run lint      # Run ESLint
npx tsc --noEmit  # Run TypeScript type check
```

## Deployment

1. Deploy the `PROBLEMTRACE` directory to Vercel.
2. Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_SITE_URL=https://problemtrace.app.beta4ge.cv` in Vercel Environment Variables.
3. In **Supabase Dashboard → Authentication → URL Configuration**, set **Site URL** to `https://problemtrace.app.beta4ge.cv` and add `https://problemtrace.app.beta4ge.cv/auth/callback` to **Redirect URLs**.

## Screenshots

- *Landing Page*: Placeholder — add screenshot of `https://problemtrace.app.beta4ge.cv`
- *Main Feed & Stories*: Placeholder — add screenshot of authenticated feed
- *Settings Center*: Placeholder — add screenshot of Dark/Light theme settings

## Future Roadmap

- Vector-based semantic search for problem deduplication
- Automated expired-story media cleanup job
- Community moderation and reporting workflows

## Contributing

1. Fork the repository and create a feature branch.
2. Run `npx tsc --noEmit` and `npm run lint` before opening a pull request.
3. Never commit `.env.local` or credentials.

## Security

If you discover a security vulnerability, please report it privately to the repository maintainers rather than opening a public issue.
