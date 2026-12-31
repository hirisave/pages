---
title: "Rebuilding this blog: from Hugo to Jekyll and Primer"
tags:
  - jekyll
  - css
---

This blog started the year on Hugo with a theme in a git submodule and the built site committed to the repo. It ends the year on plain Jekyll and GitHub's own CSS, with a lot less to maintain. Here's what changed, what I added, and the gotchas I hit.

---

## Before and after

```
 Before                                   After
 +------------------------------+         +------------------------------+
 | Hugo                         |         | Jekyll (GitHub Pages native) |
 | theme = git submodule        |         | Primer CSS from a CDN        |
 | public/ build output in git  |         | no build output in git       |
 | custom theme CSS to maintain |         | ~1 CSS file of additions     |
 +------------------------------+         +------------------------------+
```

Why move?

- **Fewer moving parts.** No submodule to update, no `public/` folder to rebuild and commit.
- **Native to GitHub Pages.** Push Markdown, GitHub builds it.
- **A look I already like.** [Primer](https://primer.style/css) is the CSS behind github.com. Markdown, code blocks, buttons, and dark mode come for free.

---

## The pieces

```
 _posts/*.md ─┐
 _data/*.yml ─┼──> Jekyll ──> HTML + Primer CSS + site.css + site.js
 _includes/  ─┘
```

- **Posts** are Markdown files in `_posts/`. The file name gives the date and URL.
- **Data** in `_data/` drives things I didn't want hard-coded: tag colors, the reading list on the About page.
- **`site.css`** only adds on top of Primer: fonts, the home hero, cards, the header.
- **`site.js`** is small and optional. Every page works without it.

---

## Things I added (and how)

**Command palette (⌘K).** Search across posts and actions. Jekyll builds a `feed.json` with every post's title, tags, and summary; the palette filters it in the browser. No search service.

**GitHub-style alerts.** The same syntax as on github.com:

```markdown
> [!TIP]
> Use `lsof -i :8080` to see what holds the port.
```

A few lines of JS turn those blockquotes into styled alerts.

**Code block headers.** Language, line count, and a copy button, added by JS to every highlighted block.

**Post sidebar.** An outline of the headings that highlights where you are, plus a reading progress bar.

**Dark by default, no flash.** A tiny script in `<head>` reads your saved theme and sets it *before* the page paints. Without that, you see a white flash on every load.

**A full-screen intro on the home page.** The latest posts fade in as you scroll, using `IntersectionObserver`. With JS off, or with "reduce motion" on, they simply show.

**A floating glass header.** Transparent at the top, frosted glass once you scroll, with a gradient underline that slides to the current page. On the home page, my name hides in the header while the big intro already says it, so it never shows twice.

**A reading shelf.** The 2026 books on the [About](/about/) page are CSS "covers" generated from a YAML file. No images.

---

## Gotchas

> [!WARNING]
> **Indented HTML in Markdown becomes a code block.** If an include outputs HTML lines indented by 4 spaces, Kramdown turns them into `<pre>`. Keep include output flush-left, or use `{::nomarkdown}`.

- **Pin the `github-pages` gem** to the same version GitHub's builder uses. Otherwise your local build and the real one disagree.
- **A JS file with front matter is a Liquid template.** Any {% raw %}`{{`{% endraw %} in your JavaScript gets eaten. Keep Liquid to one line at the top (like reading a config value) and nothing else.
- **Changes to `_config.yml` need a server restart.** Live reload doesn't pick them up.
- **Posts dated in the future don't publish** until a build runs after that date. Handy for scheduling, confusing the first time.

---

## How I tested it

Every change was checked in a real browser before it went anywhere:

```
 edit ──> local preview ──> scripted browser screenshots ──> branch ──> PR ──> main
          (jekyll serve)    desktop + phone, dark + light,
                            JS off, reduced motion
```

Taking screenshots at a few widths caught most problems: a title wrapping badly on phones, an arrow overlapping text, a card too tall. Nothing goes to `main` directly.

---

## What's next

More posts, mostly. The point of making the site simple was to make writing the only work left.
