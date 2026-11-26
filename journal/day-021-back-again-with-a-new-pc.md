# Day 021 – Back Again, With a New PC

## Date

26 November 2026

---

## What I Did Today

Soooo yeah, I'm back again.

First of all, sorry for disappearing for almost two months after literally saying "We're So Back" in my last journal. My old laptop was pretty much done for, and working on VetMate was getting difficult. But I finally bought a new PC and came back to the project as soon as I could.

Sooo today I started by setting up VetMate on my new PC and getting everything running locally again.

I made quite a few changes to the landing page, improved its responsiveness across different screen sizes, fixed the mobile navigation, improved accessibility and cleaned up some of the existing content.

I also added an `AGENTS.md` file so that whenever I use AI to fix bugs or errors, it understands the project structure and follows my instructions without unnecessarily changing other parts of the code.

Then I moved on to the authentication system, which took quite a while. I migrated from Auth.js to Supabase Auth, set up the database, implemented persistent session management and connected the onboarding system to the database.

I also made some security improvements to the AI chat API.

And then came the most annoying part of today. Google sign-in was displaying some random Supabase domain instead of VetMate. I really didn't like that, especially because my older authentication system displayed the actual name.

Sooo after a lot of debugging and configuring things, I integrated Google Identity Services, and FINALLY, it says "to continue to VetMate" again.

Google sign-in is now working locally and successfully redirects me to the onboarding page.

## Notes

I still have to properly test the authentication system, persistent login, onboarding and logout. Email/password authentication, email verification and forgot password are also yet to be implemented.

I also realised that I should probably commit my changes more frequently instead of making one huge commit after doing everything. I'll try to improve my Git workflow and use a separate development branch from now on.

And yeah, my Class 10 boards are still there, so I can't really promise that I'll work on VetMate every single day.

But at least I have a proper PC now, and I can finally continue working on this project without my laptop holding me back.

Hopefully, I won't disappear for another two months after writing this.

Sooo yeah, we're back. Again.
