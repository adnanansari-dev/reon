# Day 022 — Fixing Authentication

## Date: 27 November 2026

So today I continued working on VetMate from where I left yesterday. I didn't add any major new features today as most of the work was focused on fixing existing errors and improving the authentication system.

I started with a security audit of the authentication system. Luckily, there were no confirmed critical or high-severity security issues, but there were some errors that needed to be fixed. One of them was that opening the dashboard without logging in returned an HTTP 500 error instead of redirecting to the login page. I fixed that, and now the protected routes redirect properly.

I also removed the old Auth.js dependencies and unnecessary configurations since I am using Supabase now. I enabled TypeScript strict mode again and improved Google authentication security by adding limits to authentication challenges and automatic cleanup of expired challenges.

There were also some dependency and lockfile issues that I checked with the help of AI. Both clean installations and production builds passed successfully.

### Things completed today

- Completed the authentication security audit.
- Fixed the protected-route HTTP 500 errors.
- Removed unused Auth.js dependencies.
- Restored TypeScript strict mode.
- Improved Google authentication security.
- Made the new database migration backward compatible.
- Successfully verified clean dependency installation.
- Passed 15 authentication tests with zero failures.
- Decided to use Supabase SSR for session management.

One database test suite is still pending because I don't have PostgreSQL installed on my PC. I haven't applied the new migration to Supabase yet because I want to test it properly before making changes to the actual database.

I also decided to move to Supabase SSR instead of continuing with my current custom session system. This should make persistent login, email verification, password recovery and session management easier to implement.

I didn't work as much today compared to yesterday, but I managed to fix quite a few errors and improve the security of the application. There aren't many visible changes to the website since most of today's work was on the backend.

That's all for today. 