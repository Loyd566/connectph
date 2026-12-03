# ConnectPH — setup guide

ConnectPH is a Next.js social-network starter with a unique responsive interface and Supabase-backed authentication, public profiles, posts and likes.

## 1. Create the free backend
1. Create a project at https://supabase.com (free plan).
2. Open **SQL Editor** in your Supabase dashboard.
3. Open `supabase/schema.sql` from this project, copy all SQL, and run it.
4. In **Project Settings → API**, copy the Project URL and anon/public key.

## 2. Configure the app
1. Copy `.env.example` to `.env.local`.
2. Add your Supabase Project URL and anon/public key.
3. Never put a Supabase `service_role` key in this website or share it publicly.

## 3. Run locally
Install Node.js 20 or newer, then run:

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## 4. Put it online for free
1. Push this folder to a GitHub repository.
2. Create a free account at https://vercel.com and import that repository.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` under Vercel Project → Settings → Environment Variables.
4. Deploy. Vercel will give you a public URL you can share.
5. In Supabase → Authentication → URL Configuration, set the Site URL to your Vercel URL and add it to Redirect URLs.

## Current implementation
- Responsive ConnectPH-branded feed layout
- Email/password signup and sign-in
- Profile creation on signup
- Public posts and likes
- Search across loaded posts
- Supabase Row Level Security policies
- Starter schema for comments, friend requests and user reports

## Important before inviting the public
This is a starter build, not a finished or moderated production social network. Before public launch, add:
- Email verification, password reset, rate limits and bot protection
- Admin moderation tools and a process for reviewing reports
- Block/mute controls and stronger privacy settings
- Comment UI, friend-request UI, private messaging and notifications
- Safe image upload using a restricted Supabase Storage bucket, file size/type checks and moderation
- Terms of Service, Privacy Policy, age-appropriate community rules and a way to contact the site operator

The current UI uses sample posts in preview mode until Supabase is configured. Messages, stories, groups, and several navigation destinations are visual placeholders and are not yet live features.
