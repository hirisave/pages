# pages

Personal blog / developer notes at **https://www.sachinhirisave.com**.

Built with **Jekyll**, the site generator built into GitHub Pages, and styled with **[Primer CSS](https://primer.style/css)**, GitHub's own design system. No theme repo, no submodules.

---

## How it works

```
_posts/*.md  ──┐
_layouts/    ──┼──>  Jekyll (GitHub Pages)  ──>  _site/  ──>  www.sachinhirisave.com
_config.yml  ──┘     .github/workflows/deploy.yml
```

- Push to `main` → the workflow builds with `actions/jekyll-build-pages` (same Jekyll + plugins as GitHub Pages) and deploys.
- Pull requests only build, to catch errors. They don't deploy.

---

## Run locally

You need Ruby **3.3** (the version GitHub's Jekyll builder uses).

```bash
brew install ruby@3.3
export PATH="/opt/homebrew/opt/ruby@3.3/bin:$PATH"

bundle config set --local path vendor/bundle
# macOS only: eventmachine can't find the C++ headers without this
bundle config set --local build.eventmachine "--with-cppflags=-I$(xcrun --show-sdk-path)/usr/include/c++/v1"
bundle install

bundle exec jekyll serve --livereload
```

Open **http://localhost:4000/**. Pages reload when you save a file. Stop with `Ctrl+C`.

---

## Write a post

Add `_posts/YYYY-MM-DD-slug.md`:

```markdown
---
title: "My post title"
tags:
  - java
  - shell
---

Post body in GitHub-flavored Markdown.
```

It is published at `/posts/slug/`. Tags show up as filters on `/posts/` automatically.

The first tag sets the colored dot on the home page card. Add a color for a new tag in `_data/tag_colors.yml`.

GitHub alerts work, same syntax as on github.com:

```markdown
> [!TIP]
> Use `lsof -i :8080` to see what holds the port.
```

Types: `NOTE`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`. Posts with 3 or more `##`/`###` headings get an "Outline" in the sidebar.

---

## Keyboard shortcuts

| Keys | Action |
|------|--------|
| `/` or `⌘K` / `Ctrl K` | Search posts (command palette) |
| `g` `h` / `g` `p` / `g` `a` | Go home / posts / about |
| `t` | Switch theme: dark (default) → light → dark dimmed |
| `?` | Show the shortcuts |

---

## Project layout

| Path | Purpose |
|------|---------|
| `_config.yml` | Site settings: title, URL, plugins, permalinks |
| `_posts/` | Blog posts |
| `index.md`, `about.md`, `posts.html` | Home, About, and the post list with tag filters |
| `_layouts/` | Page templates (`default` → `home` / `page` / `post`) |
| `_includes/` | Header, footer, dialogs (search, shortcuts), cards, tag labels, post rows, reading time, Octicons |
| `_data/octicons.yml` | Octicon SVG paths, shared by the templates and `site.js` |
| `_data/tag_colors.yml` | Dot color per tag on the home page cards |
| `_data/reading.yml` | Reading list on the About page, grouped by year. Each book has a title, author, year, and two cover colors |
| `assets/css/site.css` | Additions on top of Primer: fonts, hero, cards, post sidebar, code headers, alerts, palette |
| `assets/js/site.js` | Theme switch, ⌘K search, shortcuts, code headers + copy, alerts, outline, progress bar, tag filter, comments |
| `assets/fonts/` | Mona Sans and Hubot Sans, GitHub's open-source fonts (SIL OFL) |
| `feed.json` | JSON feed (`/atom.xml` comes from `jekyll-feed`) |
| `404.html` | Not-found page. Also sends old `/tags/<tag>/` links to `/posts/#<tag>` |
