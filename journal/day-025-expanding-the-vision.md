# Day 025 — A Bigger Vision for VetMate

**Date: 5–6 December 2026**

## Back after a few days

Finally got some time to work on VetMate again. I haven't been able to spend much time on the project recently because of school and my upcoming exams.

I didn't really write much code today, but I spent quite a lot of time researching, improving my development setup and experimenting with some designs on Procreate.

I also have some new ideas for what I want VetMate to eventually become.

## Upgrading my Codex setup

I spent a good amount of time exploring different skills that could actually be useful for development instead of just installing random ones.

I ended up installing 12 new skills:

**Design and creative development:**

- Hallmark
- Impeccable
- MotionSites
- Anatomy

**Engineering and testing:**

- API Design
- React Patterns
- React Testing
- E2E Testing
- Security Review
- Diagnosing Bugs
- TDD
- Ponytail Review

All 122 installed files were verified, and the existing six built-in skills remained unchanged.

There are still a few things I want to explore, including Blender MCP, Playwright and Cloudflare's official Security Audit skill.

I already have Blender installed on my PC, so that's something I can experiment with later.

## Some new design ideas

I've been looking at Lusion's website, and I really like how they combine art, programming, 3D and animations without making everything look unnecessarily complicated.

I spent some time experimenting with visual concepts on Procreate as well.

It made me think about how much more creative I could be with VetMate's landing page.

Imagine starting with an illustrated farm, with subtle movements in the environment, and then gradually transitioning towards the animals, their health information and eventually the actual VetMate dashboard as the user scrolls.

I want the entire experience to feel connected instead of having a bunch of unrelated sections stacked on top of each other.

Some things I would love to experiment with:

- Living 2D farm illustrations.
- Interactive 3D livestock models.
- SVG animations and morphing.
- Layered illustrations and parallax effects.
- Smooth transitions between different environments.
- Interactive animal anatomy.

The anatomy part could actually be useful inside the application. Instead of asking a farmer to describe exactly where an animal is experiencing a problem, they could potentially select the affected body part on an interactive illustration.

Of course, the veterinary information would need to be properly reviewed.

I don't want to copy Lusion, though. I want VetMate to have its own identity. And I definitely don't want to throw away everything I've already built just because I have some new ideas.

## What if websites had graphics settings?

This was probably one of my favourite ideas from today.

Games have automatic graphics settings that adjust depending on the hardware. Why couldn't VetMate do something similar?

One of the problems with introducing 3D models and complex animations is that not everyone has a powerful device.

I might be developing everything on my PC, where most of these things would run perfectly fine, but that's not necessarily what the experience will be like for an actual farmer using an affordable smartphone.

So I'm thinking about introducing four graphics profiles in the future:

- Auto
- Low
- Medium
- High

Auto would try to determine what the device can comfortably handle and adjust the visual quality based on actual performance.

Low could use lightweight SVG illustrations and static images, while higher settings could introduce more detailed models and animations.

I also want to make sure that the website only downloads what it actually needs.

There's no reason for someone opening their livestock records to download an entire 3D farm environment.

I'll need to learn more about dynamic imports, asset compression, rendering performance, caching and adaptive resolution before implementing this properly.

It's something I'm genuinely interested in experimenting with, but definitely not something I'm starting right now.

## The AI assistant

I also thought more about the Jarvis-like assistant I wanted to build earlier.

I don't really want VetMate's AI to just be another chatbot sitting in the corner of the screen.

I want users to be able to ask it to find an animal record, open a particular page or help them complete a task without having to manually navigate through everything.

It should understand what the user is trying to do and help them do it.

Obviously, permissions, privacy and veterinary safety will be important here. I also need to figure out how much of this I can realistically achieve without paying for expensive APIs.

## Back to the actual development

As exciting as all these ideas are, I still have unfinished backend work.

I ran a detailed read-only audit using Codex, along with the newly installed Security Review and Ponytail Review skills.

The good thing is that the current authentication architecture doesn't need another major rewrite.

There are still some things that need to be completed before the production release:

- Dependency security checks.
- Additional authentication regression tests.
- Database verification.
- Backup and recovery testing.
- Production authentication transition.
- Migration 005.

I also manually went through the Vercel dashboard, checked the deployments, reviewed the build warnings and verified the deployment protection settings.

I tested six deployment URLs in a signed-out browser. The five tested non-public URLs were protected, while the public website remained accessible.

There are still a few production-related tasks left, which I'll continue in the next session.

No application code or database migrations were changed today.

## Where I want to take this project

The more I work on VetMate, the more things I find that I want to learn.

It started as an idea for helping farmers and veterinarians, but it's also becoming a project where I can explore different areas of computer science and creative development.

I want to learn backend engineering, security, AI integration, 3D, animation and performance optimization through actually building something.

I don't want the final result to look like another generic AI-generated SaaS website.

More importantly, I want to understand what I'm building instead of just getting things to work.

There's still a long way to go, but I'm excited to see what this project eventually becomes.

## Next time

First, I need to finish the remaining authentication and production work. Then I can continue building the actual features and gradually start experimenting with the creative ideas separately.

Migration 005 is still pending, and I'll continue working on the remaining release requirements in the next session.

I'll also review the official Cloudflare Security Audit skill before installing it.

Anyway, it's already around 1:26 AM, it's freezing cold, and I'm getting really sleepy.

Enough development for today.
