# Day 023 – Rebuilding and Securing Authentication

## Date
28 November 2026

---

## What I Did Today

Soooo yeah, today was a LONG day.

I thought I would just finish fixing the authentication system from yesterday and probably move on to designing the login page or adding email and password authentication. But nope, authentication itself took almost the entire day.

Today was mostly about databases, security, sessions, testing, backups and making sure that whatever I am building actually works properly and is not just something that looks like it works.

There isn't much of a visual difference in VetMate compared to yesterday, but a lot has changed behind the scenes.

---

## Starting With PostgreSQL

Yesterday, I couldn't complete all the authentication tests because some of them required an actual PostgreSQL database.

So today I started by installing PostgreSQL 17 on my PC. I wanted to use the same version as my Supabase database so that the testing environment would be as close as possible to the actual database.

I created a separate local database specifically for testing VetMate.

And ofc it didn't work on the first try.

The test runner was having problems connecting to PostgreSQL because of how the database connection and environment variables were being handled. It was trying to use my Windows username instead of the PostgreSQL user.

Spent some time figuring out what was actually causing it instead of randomly changing things until they worked.

Eventually, with the help of Codex, I fixed the test runner so that it could connect properly without exposing the database password in the terminal or logs.

Ran the tests again and finally got:

- 32 tests passed
- 0 failed
- 0 skipped

This was the first time I could properly run all those database tests instead of having to skip some of them.

---

## Applying Migration 003

The next thing was applying the third database migration to Supabase.

This migration was mainly for limiting how many Google sign-in challenges could be generated and preventing the authentication endpoint from being abused.

But before applying it, I wanted to make sure that I wouldn't accidentally break the existing authentication system.

I checked the existing database functions, tables, permissions, security settings and everything that the migration depended on.

I also had to make sure that the older version of VetMate could still work after applying the migration because the new version wasn't deployed yet.

This was something I hadn't really thought much about before. Just because the latest version of the code works doesn't mean that changing the database won't break the version that is currently deployed.

---

## Database Backups (Another Thing I Had to Learn Today)

Before applying the migration, I wanted to create a backup of the database.

Went to Supabase and found out that the managed backup feature required an upgrade.

And well, the budget for VetMate is still ₹0, so that wasn't an option.

Instead, I learned how to use `pg_dump` and `pg_restore` to create and restore PostgreSQL backups manually.

Had some issues connecting to the database at first. The password authentication failed, and I had to figure out the correct connection details and use the Supabase session pooler.

Eventually, I managed to create the backup.

But creating a backup wasn't enough. What if the backup itself didn't work when I actually needed it?

So I created another temporary database on my PC and tried restoring parts of the backup into it.

Initially, I restored the table and function but realised that some of the indexes and security settings hadn't been included in that particular restore.

Had to go back and restore those as well.

After checking the restored data, indexes and Row Level Security settings, I was finally comfortable enough to apply Migration 003.

Applied it through the Supabase SQL Editor, checked the results and tested Google authentication again.

Everything worked.

---

## Rebuilding the Session System

Now came probably the biggest part of today's work.

I wanted VetMate to have a proper persistent authentication system instead of users having to sign in again and again.

The previous system used custom sessions, and although it worked, there were things that could be improved.

So I started moving the authentication system to Supabase SSR.

The main things I wanted were:

- Users should remain logged in after closing the website.
- Refreshing the page shouldn't log them out.
- Expired access tokens should be renewed automatically.
- Users should be able to stay logged in on multiple devices.
- Logging out from one device shouldn't necessarily log them out everywhere.
- There should also be an option to log out from all devices.
- Existing profiles and user data shouldn't be lost during the migration.
- Protected pages should actually be protected.

I also wanted to remove the second Google sign-in option from the login page.

Earlier, there were basically two ways to sign in with Google. One showed VetMate in the Google account selection screen, while the other showed the Supabase project domain.

I didn't like how that looked. It didn't feel like a proper finished product.

So now there is only one visible Google sign-in button, and it shows VetMate as the application name. The internal redirect mechanism is still available where needed, but users aren't presented with two different Google login buttons anymore.

---

## The Security Audit

After implementing the new session system, I used another model to independently review the changes.

And yeah, it found quite a few things.

The first audit wasn't a GO for deployment.

There were issues with how the migration would affect older deployments, how session refresh worked on the homepage, what would happen if logout failed halfway through, and some dependency vulnerabilities.

One of the biggest problems was that the original version of Migration 004 would remove access required by the older authentication system.

Meaning that if I applied the migration before deploying the new code, I could potentially break the older version of VetMate.

So instead of doing everything in one migration, the changes were separated into two migrations.

Migration 004 introduces the new session system while maintaining compatibility with the older Supabase authentication system.

Migration 005 will retire the older session system later, once I have properly deployed the new version and made sure that the older deployments are no longer accessible.

I also had to fix the homepage session refresh behaviour because it was possible for the server to refresh a session without properly sending the updated cookies back to the browser.

There were also improvements to logout recovery, request size limits, session cleanup and how revoked sessions are handled.

This took multiple rounds of implementation, auditing and fixing things again.

Basically, one model would implement the changes, another would review them, and then I would go through the results and test things myself.

I didn't want to just accept that everything was secure because an AI said it was.

---

## Updating the Dependencies

During the audit, I also found out that the project had 29 reported dependency vulnerabilities.

Including some critical ones.

That was definitely not something I wanted to ignore, especially when I was working on authentication.

Updated Next.js from 16.2.12 to 16.4.6 along with some other dependencies that needed updates.

Had to make sure that updating everything didn't introduce new problems or break the existing application.

After the updates:

- Production dependency audit: 0 known vulnerabilities.
- Full dependency audit: 0 known vulnerabilities.
- TypeScript checks passed.
- Production build passed.
- ESLint passed with two remaining warnings.

There were some warnings during installation as well, but the clean installation and build worked without having to bypass the normal dependency installation process.

Obviously, having zero reported vulnerabilities doesn't mean that the entire application is magically secure, but at least the known dependency issues identified today were addressed.

---

## Migration 004 and More Backups

Before applying Migration 004, I wanted to be even more careful than I was with Migration 003.

Created another database backup, this time making sure it included the relevant authentication data, application tables, functions and other database objects.

I also installed 7-Zip and encrypted the backups.

Since the database contains authentication-related information, I didn't want to leave unencrypted backup files sitting somewhere on my PC.

Tested the encrypted archives to make sure they could actually be opened and that the data inside wasn't corrupted.

Then came another restore test.

The first restore attempt failed because the local database didn't have the required authentication schema.

Created the schema and tried again.

This time I managed to restore the relevant application and authentication schemas into a separate local database.

Checked the restored tables, functions, indexes, permissions and Row Level Security settings.

I even compared the fingerprint of an existing database function with the one in the live database to make sure that it had been restored correctly.

This wasn't a complete recreation of the entire managed Supabase environment, but it was enough to verify the application-level recovery process that I was testing.

After finishing the recovery tests, I removed the temporary recovery databases and the unencrypted backup files.

Kept the encrypted backups outside the project directory so they wouldn't accidentally end up on GitHub.

Also learned that deleting a normal file isn't necessarily the same thing as securely erasing it.

A lot of things that I never really had to think about when I was just building the landing page.

---

## Finally Applying Migration 004

After the second security review, database checks and backup verification, I finally applied Migration 004 to Supabase.

It introduced the new session management and revocation system.

The current session policy is:

- Access tokens last for 1 hour.
- Sessions can remain active for up to 30 days of inactivity.
- Sessions have a maximum lifetime of 90 days.
- Access tokens are renewed automatically when required.
- Revoked sessions should no longer be able to access protected resources.

The 1-hour access token lifetime doesn't mean that users have to log in every hour, which was something I understood much better today.

The access token and the actual login session are two different things.

After applying the migration, I checked the new database functions, their permissions and the compatibility of the older authentication system.

Migration 004 was successfully applied.

Migration 005 is still pending, intentionally.

---

## Testing the Older Version of VetMate

Since the database had changed but the new version of VetMate wasn't deployed yet, I wanted to make sure that the older version could still authenticate users.

Created a separate Git worktree using the previous committed version of the project.

Ran the older version on localhost:3000 while keeping the new version running on localhost:3001.

This allowed me to test both versions without having to constantly switch branches or mess up the changes in my main project directory.

Tested the older version's Google sign-in, dashboard access, page refresh, logout and protected routes.

Also tested its older redirect-based Google authentication.

Everything I tested worked.

After that, I stopped the older development server and removed the temporary worktree.

This was also my first time properly using Git worktrees for something like this.

Pretty useful actually.

---

## Testing the New Authentication System

Then I started testing the new version manually.

Signed in with Google, checked that my existing profile was still there, opened the dashboard, refreshed the page and navigated back to the homepage.

Everything worked.

But I also wanted to test what would happen if the same account was signed in on two different browsers.

So I signed in on both browsers using the same Google account.

First, I tested local logout.

Logged out from one browser and checked whether the other browser was still logged in.

It was.

The browser that I logged out from could no longer access the protected dashboard, while the other browser continued working normally.

Then I tested global logout.

Logged out from all devices using one browser and refreshed the other browser.

Both sessions lost access to the protected dashboard.

Signed in again afterward and everything worked normally.

I also checked the authentication cookies through the browser developer tools.

Learned more about HttpOnly cookies, SameSite settings, cookie chunking and why production cookies need different security settings compared to localhost.

There was also a small mistake where I accidentally exposed authentication cookie values in a screenshot while checking them.

Had to log out globally, clear the cookies and sign in again.

Definitely something I need to be more careful about in the future. Authentication cookies aren't just random text that I can share in screenshots.

---

## Running All the Tests Again

After all the changes, the authentication test suite had grown from 32 tests to 54 tests.

Ran all of them using the actual local PostgreSQL database.

Results:

- 54 passed
- 0 failed
- 0 skipped

The tests covered things like Google sign-in challenge limits, session registration, session expiration, revocation, logout, request validation, compatibility with older sessions and the pending retirement migration.

But I didn't want to rely only on tests running in my existing project directory.

So I created another temporary Git worktree from the committed version of the new code.

This time, the goal was to make sure that the project could actually be installed, built and tested from a clean checkout.

No existing node_modules or cached project files to make things work accidentally.

There was another small mistake during the database verification where I entered my local PostgreSQL password into the wrong terminal prompt.

Had to deal with that before continuing.

Eventually, ran all 54 tests again from the clean checkout.

And again:

54 passed, 0 failed, 0 skipped.

The clean installation, TypeScript checks, production build and dependency audits also passed.

After completing everything, removed the temporary worktree.

---

## Git Commits

Separated today's changes into multiple commits instead of putting everything into one massive commit.

The main commits were:

- Fixing the PostgreSQL authentication test runner.
- Updating the framework and authentication dependencies.
- Adding the new SSR session database policies and compatibility system.
- Migrating the application to Supabase SSR.
- Preparing the future retirement of the older session system.

I also made sure that the pending migration was separate and wasn't automatically being applied anywhere.

The changes are still on the develop branch.

I haven't merged them into main because there are still production-specific things that need to be verified.

---

## Checking Vercel and Supabase

Before pushing the changes, I wanted to make sure that pushing the develop branch wouldn't accidentally deploy the new version to production or apply Migration 005.

Went through the Vercel project settings, Git configuration, build settings, environments and integrations.

Confirmed that the production branch is main and that there aren't any installed Vercel integrations that would automatically run the database migrations.

Also enabled two-factor authentication on my Vercel account.

Then checked Supabase.

There was no GitHub repository connected, no preview branches and no identified automatic migration configuration.

The only installed database integrations were Data API and Vault.

So based on the configurations I checked, pushing develop should create a Vercel preview deployment without automatically applying the pending database migration.

Still need to verify the actual preview build after pushing.

---

## The Final Test of the Day

This was probably the most satisfying part of today.

I wanted to see if the automatic token renewal actually worked after the access token expired naturally.

Instead of changing the token lifetime to something like one minute, I decided to keep the actual one-hour configuration and wait.

Around 6:25–6:30 PM, I closed the VetMate tabs without logging out.

Kept the development server running and waited until around 7:35 PM.

At around 7:37 PM, I opened VetMate again.

Went to the homepage, opened the dashboard and refreshed the page.

Both browsers were still logged in.

No login screen. No need to select my Google account again.

But I wanted actual proof that the tokens had been renewed instead of just assuming that they had.

So I checked the session timestamps directly in the Supabase database.

One session was created at around 6:14 PM and refreshed at 7:37 PM.

The other was created at around 6:25 PM and also refreshed at 7:37 PM.

Both had been active for longer than the one-hour access token lifetime.

So yeah, automatic token renewal actually worked.

After spending almost the entire day working on authentication, seeing those two refresh timestamps was pretty satisfying.

---

## Current Status

As of today:

- Google authentication is working.
- Google sign-in displays VetMate as the application name.
- There is only one visible Google sign-in button.
- Existing user profiles are preserved.
- Persistent login is working.
- Automatic access token renewal has been verified.
- Multiple independent browser sessions are working.
- Local and global logout are working.
- Protected routes are working.
- Older Supabase authentication remains compatible with the new database changes.
- All 54 automated authentication tests are passing.
- Both dependency audits report zero known vulnerabilities.
- Encrypted database backups have been created and tested.
- Four database migrations have been applied.
- Migration 005 has been prepared but not applied.

The new version still needs production deployment verification.

---

## Things I Still Need to Do

There are still quite a few things left.

I haven't added email and password authentication yet. I still need to work on email verification, forgot password, account recovery and the onboarding experience.

I also want to completely redesign the login page so that it actually matches the landing page.

Same colours, same typography, same buttons, same overall design language. Not some random purple authentication template that looks like a completely different website.

I also want to make a proper session-expired screen instead of just throwing the user back to the login page without explaining what happened.

Something friendly that tells them their session has expired, they need to sign in again and their saved data is still there.

Then there is the production deployment, securing the older deployments and eventually applying Migration 005.

And ofc the actual dashboard and AI features still need a LOT of work.

But I decided not to start anything new today.

---

## Notes

Today made me realise how much more there is to building a website than just making the UI look good.

When I started VetMate, most of my time went into designing pages, making animations and trying to make everything look professional.

Now I am spending hours working on things that a normal user probably won't even notice.

Database permissions, session policies, token renewal, backups, migration compatibility, dependency vulnerabilities, test environments and all that stuff.

But I guess that's the point.

A user shouldn't have to know about any of these things. They should just be able to open VetMate, sign in and use it without worrying about whether their account or data is being handled properly.

I also realised that I shouldn't rush to deploy something just because it works on localhost.

There were multiple times today when I thought I was done, only to find another issue during the next audit or test.

And instead of ignoring those issues and moving on to something more interesting, I actually spent the time fixing them.

Still have a lot to learn. I used AI for a lot of the implementation and reviewing today, but I also tried to understand why we were doing each step instead of blindly copying commands.

I didn't know much about PostgreSQL backups, database migrations, Git worktrees or session revocation before this.

Now at least I understand them a lot better than I did yesterday.

Soooo yeah.

Almost an entire day spent on authentication.

Barely any visible changes to the website.

But probably some of the most important work I have done on VetMate so far.

That's it for Day 023.