# pages

Personal blog / developer notes at **https://www.sachinhirisave.com**.

Built with **Jekyll**, the site generator built into GitHub Pages, and styled with **[Primer CSS](https://primer.style/css)**, GitHub's own design system. No theme repo, no submodules, no Node build.

- [How it works](#how-it-works)
- [Set up and run locally](#set-up-and-run-locally)
- [Write a post](#write-a-post)
- [Edit the other pages](#edit-the-other-pages)
- [Publish](#publish)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Project layout](#project-layout)
- [Troubleshooting](#troubleshooting)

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

## Set up and run locally

### One-time setup (macOS)

You need Ruby **3.3** (the version GitHub's Jekyll builder uses). The macOS system Ruby is too old.

```bash
xcode-select --install          # C compiler for native gems (skip if already installed)
brew install ruby@3.3
echo 'export PATH="/opt/homebrew/opt/ruby@3.3/bin:$PATH"' >> ~/.zshrc   # or export it in each new shell
export PATH="/opt/homebrew/opt/ruby@3.3/bin:$PATH"

git clone git@github.com:hirisave/pages.git && cd pages

bundle config set --local path vendor/bundle
# macOS only: eventmachine can't find the C++ headers without this
bundle config set --local build.eventmachine "--with-cppflags=-I$(xcrun --show-sdk-path)/usr/include/c++/v1"
bundle install
```

Gems go into `vendor/bundle` (git-ignored), so nothing is installed globally. `Gemfile.lock` is git-ignored on purpose: the `github-pages` gem pins every version.

### Run the preview

```bash
bundle exec jekyll serve --livereload
```

Open **http://localhost:4000/**. Pages reload when you save a file. Stop with `Ctrl+C`.

| Want to… | Command |
|----------|---------|
| Also show drafts | `bundle exec jekyll serve --livereload --drafts` |
| Use another port | `bundle exec jekyll serve --livereload --port 4001` |
| Do a production build (same as CI) | `JEKYLL_ENV=production bundle exec jekyll build` → output in `_site/` |

> [!NOTE]
> Changes to `_config.yml` are **not** picked up live. Stop the server and start it again.

---

## Write a post

### 1. Create the file

Add `_posts/YYYY-MM-DD-slug.md`. The date and slug come from the file name.

```markdown
---
title: "My post title"
tags:
  - java
  - shell
---

The first paragraph is the summary. It shows on the home page card and in search.

## A section

Post body in GitHub-flavored Markdown.
```

It is published at `/posts/slug/`. Tags show up as filters on `/posts/` automatically.

Posts dated in the future are **not** published until that date (the next build after it).

### 2. Pick a tag color (optional)

The first tag sets the card color (tag pill and corner glow) on the home page. Add a color for a new tag in `_data/tag_colors.yml`. Tags not listed there are gray.

### 3. Preview, then publish

Run the preview, check the post, then follow [Publish](#publish).

### Drafts

Put unfinished posts in `_drafts/slug.md` (no date in the name). They only show with `--drafts`. Move the file to `_posts/` with a date to publish it.

### What you can use in a post

**Code blocks** get a header with the language, line count, and a copy button. Always set the language:

````markdown
```bash
lsof -i :8080
```
````

**GitHub alerts**, same syntax as on github.com:

```markdown
> [!TIP]
> Use `lsof -i :8080` to see what holds the port.
```

Types: `NOTE`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`.

**Images**: put them in `assets/images/` and link them like this:

```markdown
![What the image shows]({{ '/assets/images/my-image.png' | relative_url }})
```

**Outline**: posts with 3 or more `##`/`###` headings get an "Outline" in the sidebar automatically.

Reading time, the reading progress bar, and comments (utterances, stored as issues in this repo) are added automatically.

---

## Edit the other pages

| What | Where |
|------|-------|
| Home greeting and tagline | `index.md` (`greeting:` in the front matter; the text below it is the tagline) |
| About text | `about.md` |
| Reading list | `_data/reading.yml`. Each book needs `title`, `author`, `year`, and `colors` (two hex colors for the cover gradient). For a new year, add a `"2027":` section and `{% include reading-list.html year="2027" %}` in `about.md` |
| Contact email | `email:` in `_config.yml`. Used by the "Say hello" card, the footer, and the ⌘K palette. Remove it to hide all three |
| Site title, description, URL | `_config.yml` |

---

## Publish

Never push straight to `main`. Use a branch and a pull request:

```bash
git switch -c my-change
# edit, preview locally
git add -A && git commit -m "Add post: my post title"
git push -u origin my-change
```

Open the pull request on GitHub. The workflow builds it to catch errors. Merge it, and the site deploys in a minute or two.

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
| `_config.yml` | Site settings: title, URL, contact email, plugins, permalinks |
| `_posts/` | Blog posts |
| `index.md`, `about.md`, `posts.html` | Home, About, and the post list with tag filters |
| `_layouts/` | Page templates (`default` → `home` / `page` / `post`) |
| `_includes/` | Header, footer, dialogs (search, shortcuts), post cards, page hero, reading list, contact card, reading time, Octicons |
| `_data/octicons.yml` | Octicon SVG paths, shared by the templates and `site.js` |
| `_data/tag_colors.yml` | Color per tag for the home page cards (pill and corner glow) |
| `_data/reading.yml` | Reading list on the About page, grouped by year |
| `assets/css/site.css` | Additions on top of Primer: fonts, hero, cards, post sidebar, code headers, alerts, palette |
| `assets/js/site.js` | Theme switch, ⌘K search, shortcuts, code headers + copy, alerts, outline, progress bar, tag filter, home reveal, comments |
| `assets/fonts/` | Mona Sans and Hubot Sans, GitHub's open-source fonts (SIL OFL) |
| `feed.json` | JSON feed, used by search (`/atom.xml` comes from `jekyll-feed`) |
| `404.html` | Not-found page. Also sends old `/tags/<tag>/` links to `/posts/#<tag>` |

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `bundle: command not found` or Ruby 2.6 errors | Ruby 3.3 isn't on your `PATH`. Run the `export PATH=...ruby@3.3...` line |
| `eventmachine` fails to build | Run the `bundle config ... build.eventmachine` line from setup, then `bundle install` again |
| `Address already in use` on port 4000 | Another preview is running. Stop it (`pkill -f "jekyll serve"`) or use `--port 4001` |
| A `_config.yml` change does nothing | Restart `jekyll serve` |
| New post doesn't show | Check the file name (`YYYY-MM-DD-slug.md`), the front matter `---` lines, and that the date isn't in the future |
| Build warning "github-pages gem can't satisfy your Gemfile" | The `github-pages` version in `Gemfile` must match the one in `actions/jekyll-build-pages` |
