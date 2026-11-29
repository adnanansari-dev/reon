# Day 024 — Preparing for Production Release

**Date: 29 November 2026**

So today I thought I would finally push everything to main and get the new version of VetMate live. Well, that didn't happen lol. Every time I thought we were almost done, there was another thing that needed to be checked.

At least today was more about fixing the remaining issues and preparing for production rather than rebuilding the entire authentication system again.

## Fixing the Vercel preview

Yesterday, after pushing everything to develop, I opened the Vercel preview and instead of seeing my landing page, I got a message saying "Authentication is unavailable."

At first I thought I had messed up something in the Vercel environment variables or the Supabase configuration. But after investigating it with Codex, I found out that the problem was actually in the authentication proxy.

Basically, the security system was doing its job a little too well.

I got Codex to fix the preview behaviour so that the public landing page could load normally while the private parts of the application remained protected.

I also made sure that none of the landing page designs or animations were changed because of this fix.

## More testing and another security audit

After implementing the fix, I switched to Astra High to independently review everything.

There were no critical, high or medium severity issues found in the preview fix, but there were a few things that could be improved in the tests.

So instead of ignoring them, I switched back to Sol Medium and got those tests improved as well.

We added more tests covering different types of requests, authentication boundaries and preview deployment behaviour.

I also ran the complete authentication test suite again using my local PostgreSQL database.

The final result was:

- Total tests: 64
- Passed: 64
- Failed: 0
- Skipped: 0

Yesterday we had 54 passing tests, and now we have 64.

The TypeScript checks, lint checks and production build also passed. There are still two existing lint warnings, but they aren't blocking the build.

I then committed the changes separately instead of putting everything into one random commit.

- 8a9213e — fix(auth): allow anonymous homepage rendering in disabled previews
- 3309ea8 — test(auth): cover disabled previews and authentication boundaries

After that, I pushed both commits to develop.

## Finally, the preview works

Vercel automatically started building the new deployment, and this time it completed in around 19 seconds.

I opened the preview, and finally the landing page was there instead of the authentication unavailable message.

I checked the scrolling animations, navigation, mobile layout and authentication restrictions. All eight of the preview checks passed.

This was exactly what I wanted.

## Checking the deployments

The next thing I had to do was review the previous Vercel deployments and their security configurations.

This took quite some time because I had to go through different settings, open deployment URLs in an InPrivate browser and verify their behaviour.

I also reviewed the project domains, environment configurations and deployment history.

I never really paid much attention to these things when I started VetMate. I used to just push my code and wait for Vercel to build it.

Now I am learning that managing deployments properly is also an important part of developing an application.

I'm keeping the specific security configurations and audit findings private.

## Cleaning up the environment variables

Another thing I needed to finish was cleaning up the old authentication configuration.

Since VetMate now uses Supabase for authentication, most of the old Auth.js environment variables are no longer needed.

I asked Codex to perform a read-only audit of the environment variables and find out which ones were actually being used by the current code.

There was also some confusion about whether I needed to replace the old local configuration or remove it entirely.

After the audit, I found out that four obsolete variables could safely be removed from my local environment.

There was another small issue where Codex was interpreting the path to my environment file incorrectly and couldn't find it. After giving it the correct path, it successfully completed the cleanup without changing any of the remaining values.

It also verified that the environment files were still ignored by Git and that no tracked files had been modified.

I restarted the development server and tested the authentication system again.

Google sign-in worked, my existing profile was still there, refreshing preserved the session, logout worked and protected routes redirected correctly after logging out.

All eight local authentication checks passed.

So now I know that the new authentication system works independently of the obsolete local Auth.js configuration.

## The final production security audit

At this point I thought we were finally ready to push to main.

I switched to Astra High and asked it to perform a complete production release and rollback audit.

The good news was that it didn't find any new confirmed critical or high severity application defects in the current release candidate.

It also performed another dependency advisory check and found zero matching advisories across 627 package names.

Develop was 23 commits ahead of the remote main branch, with no divergent commits, so integrating the changes should be pretty straightforward.

However, the audit identified some remaining security and recovery requirements that I need to address before releasing the new version.

I'm keeping the technical details private until everything is resolved.

So instead of rushing into production, I decided to prepare a proper recovery strategy and complete the remaining safety checks tomorrow.

## Why I didn't push to main today

I was really hoping to get everything live today, especially after spending the last few days working almost entirely on authentication.

But I don't want to rush the release without having a proper recovery plan in case something goes wrong.

The new version is working locally, the tests are passing, and the preview is working. The remaining work is mostly related to making sure the transition to production is safe.

I need to prepare a recovery option, complete the remaining security requirements and create a fresh encrypted database backup.

I also need to verify that the backup can actually be restored before relying on it.

The final database migration is still pending, and I am intentionally keeping it that way until the production release and its verification are complete.

## Random TypeScript issue

While Codex was doing the final audit, VS Code suddenly started showing an error in my tsconfig.json file.

Apparently, the baseUrl option is deprecated in TypeScript 6.0 and will stop functioning in TypeScript 7.0.

For a moment I thought something had broken during the audit, but it seems to be related to the TypeScript version being used by VS Code.

Since the previous TypeScript checks and production builds passed, I decided not to randomly change the configuration in the middle of the release audit.

I'll verify the TypeScript versions and fix this separately.

## Current project status

- Authentication tests: 64/64 passed
- Vercel preview checks: 8/8 passed
- Local authentication checks after cleanup: 8/8 passed
- Current dependency advisory matches: 0
- Local environment cleanup: Completed
- Final release audit: Completed
- Production release: Pending remaining safety requirements
- Additional money spent today: ₹0

## Plans for Day 025

Tomorrow I want to focus on actually getting VetMate into production.

First, I need to complete the remaining production security requirements.

After that, I need to prepare the recovery deployment, create and verify another encrypted database backup, check the production environment configuration and finally merge develop into main if everything passes.

Once the new version is live, I will test Google sign-in, existing profiles, onboarding, session renewal, logout, cookies, protected routes and the AI restrictions on the actual production domain.

Only after observing the new production version and completing the remaining safety checks will I consider applying the final database migration.

## Final thoughts

Today wasn't really about adding new features or making VetMate look better. Most of the day was spent checking things, fixing small problems, reviewing security reports and making sure I wasn't about to break something by rushing into production.

I didn't expect authentication to take this much time when I first started working on VetMate. I thought it was just going to be a Google sign-in button, a database and a dashboard.

But there is so much more behind it. Session management, token renewal, database permissions, environment variables, deployment protection, backups, rollback strategies and all the other things that users probably never even notice.

Sometimes it gets annoying because I just want to move on to building the actual features of VetMate. But I am also learning why these things matter, especially if I eventually want real farmers and veterinarians to use this application.

At least the new authentication system is working, the preview is fixed, all 64 tests are passing and I haven't spent any additional money.

Hopefully tomorrow will finally be the day I push everything to main.

That's it for Day 024.
