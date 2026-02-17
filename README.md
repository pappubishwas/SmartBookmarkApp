---

# 🔖 Smart Bookmark App

A real-time, secure bookmark manager built with **Next.js 15**, **Supabase**, and **Tailwind CSS**. This application allows users to sign in with Google, manage their private bookmarks, and see updates instantly across multiple devices without refreshing the page.

**[🚀 View Live Demo]()** *( https://smart-bookmark-app-nu-hazel.vercel.app/ )*

---

## ✨ Features

* **Google OAuth Authentication:** Secure passwordless login.
* **Real-time Synchronization:** Adds and deletes appear instantly on all open tabs/devices using Supabase Realtime (WebSockets).
* **Row Level Security (RLS):** Users can only view, edit, and delete their own bookmarks.
* **Optimistic UI:** Interface updates immediately for a snappy user experience.
* **Responsive Design:** Modern split-screen layout (Form + List) styled with Tailwind CSS.

---

## 🛠️ Tech Stack

* **Framework:** Next.js 15 (App Router)
* **Backend:** Supabase (PostgreSQL, Auth, Realtime)
* **Styling:** Tailwind CSS + Lucide React Icons
* **Deployment:** Vercel

---

## 🚀 Getting Started Locally

### 1. Clone the repository

```bash
git clone https://github.com/pappubishwas/SmartBookmarkApp
cd smart-bookmark-app

```

### 2. Install dependencies

```bash
npm install

```

### 3. Environment Setup

Create a `.env.local` file in the root directory and add your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

```

### 4. Database Setup (Supabase)

Run the following SQL in your Supabase SQL Editor to set up the table and security policies:

```sql
-- 1. Create Table
create table bookmarks (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  title text not null,
  url text not null,
  user_id uuid references auth.users not null default auth.uid()
);

-- 2. Enable Row Level Security (RLS)
alter table bookmarks enable row level security;

-- 3. Create Security Policies
create policy "Users can view own bookmarks" on bookmarks for select using (auth.uid() = user_id);
create policy "Users can insert own bookmarks" on bookmarks for insert with check (auth.uid() = user_id);
create policy "Users can delete own bookmarks" on bookmarks for delete using (auth.uid() = user_id);

-- 4. Enable Realtime & Delete Broadcasting
alter publication supabase_realtime add table bookmarks;
alter table bookmarks replica identity full; 

```

### 5. Run the App

```bash
npm run dev

```

Open [http://localhost:3000]() in your browser.

---

## 🧠 Challenges & Solutions

During development, I encountered several specific technical challenges. Here is how I solved them:

### 1. Real-time "Timeout" & Connection Limits

* **Problem:** Opening the app in multiple tabs or browsers caused the Supabase WebSocket connection to time out or disconnect frequently. This was caused by React (especially in Strict Mode) creating multiple Supabase clients, flooding the connection limit.
* **Solution:** I implemented a **Singleton Pattern** for the Supabase client using `useState(() => createClient())`. This ensures only one WebSocket connection is established per browser tab, keeping the connection stable and efficient.

### 2. "Delete" Events Not Broadcasting

* **Problem:** While adding bookmarks updated in real-time, deleting a bookmark did not reflect on other open tabs.
* **Solution:** PostgreSQL does not send the `OLD` row data (which contains the ID needed to identify what to delete) by default to save resources. I ran `ALTER TABLE bookmarks REPLICA IDENTITY FULL;` in the database, which forces Postgres to broadcast the ID of deleted rows to the client.

### 3. Next.js 15 Async Cookies

* **Problem:** The Google OAuth callback route threw a `TypeError: cookieStore.get is not a function`.
* **Solution:** In Next.js 15, `cookies()` became an asynchronous function. I updated the route handler in `app/auth/callback/route.ts` to `await cookies()` before accessing the cookie store.

### 4. Hydration Mismatches

* **Problem:** Browser extensions (like ColorZilla) were injecting code into the HTML, causing Next.js hydration warnings in the console.
* **Solution:** I added `suppressHydrationWarning={true}` to the `<body>` tag in `layout.tsx` to safely ignore these third-party attribute mismatches.

---

## 📄 License

This project is open-source and available under the MIT License.