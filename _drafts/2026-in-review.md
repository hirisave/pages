---
title: "2026 in review"
date: 2026-12-31 12:00:00 -0600
tags:
  - personal
---

The last day of the year. A short look back at what I built, what I learned, and what I read in 2026.

---

## At a glance

```
 2026
 ├── built     workflows, APIs, a lot of code reviews, this blog (again)
 ├── learned   networking, Temporal, how to review well
 ├── wrote     6 posts, all of them this month
 └── read      6 books
```

---

## Built

Most of my year went into backend services in Go: APIs that kick off long-running work, and [Temporal](https://temporal.io) workflows that do that work reliably, with retries and history.

I also reviewed more pull requests than ever. Reviewing taught me as much as writing code did. The patterns that kept coming up became a post: [Six things I kept flagging in code reviews this year](/posts/code-review-patterns-2026/).

And I rebuilt this blog from scratch. The story is in [Rebuilding this blog](/posts/rebuilding-this-blog/).

---

## Learned

**Networking, from zero.** I write software that configures networks, and this was the year I stopped nodding along in meetings. VLANs, BGP, VRFs, route targets: [written up in plain English](/posts/networking-for-software-engineers/).

**Scheduled work done right.** Many pods, one job, no duplicates: [One cron job, many pods](/posts/one-cron-many-pods-temporal/).

**Security is mostly about boring details.** Which value did we actually check? [Authorize what they asked for, not what's in their token](/posts/authorize-what-they-asked-for/).

**Working with an AI coding agent.** It became part of my daily routine: reviewing diffs, digging through logs, checking data read-only, drafting docs. The trick was setting clear rules (test before you claim it works, never push to main) and checking its work like any other review.

---

## Read

Six books, listed on my [About](/about/) page:

- *The Alchemist*, Paulo Coelho
- *The White Tiger*, Aravind Adiga
- *Lord of the Flies*, William Golding
- *1Q84*, Haruki Murakami
- *The Wind-Up Bird Chronicle*, Haruki Murakami
- *Siddhartha*, Hermann Hesse

Two Murakamis in one year. Strange, slow, and I'd do it again.

---

## Next year

Keep it simple: write more often, and read more.

Thanks for reading. Happy new year 🎉
