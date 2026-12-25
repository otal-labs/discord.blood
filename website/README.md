# The website

The documentation, built with Astro and Fumadocs UI and served by GitHub Pages. You need [Bun](https://bun.sh).

```sh
cd website
bun install
bun run dev                      # http://localhost:4321/discord.blood/
bun run test
bun run build && bun run check   # the site in dist/, then a search for dead links
```

## Where the text comes from

Nothing is written twice. `src/lib/docs-source.ts` reads:

| Page | File |
|---|---|
| The guides | `docs/*.md`. Each needs a `title` and a `description` in its front matter and a place in `src/lib/sidebar.ts`, or the build stops |
| Home, Getting started | Sections of `README.md`, found by their headings |
| Benchmarks, The voice package, Changelog | `bench/README.md`, `discord/voice/README.md`, `CHANGELOG.md` |
| Reference | The public items of `discord/**/*.blood` with their doc comments. `src/lib/reference.ts` says which file belongs to which page. The build stops if a file has none |

Links between the files are written for GitHub, and lead to the page on the site if there is one. `docs/decisions.md` is only on GitHub.

`src/grammars/blood.tmLanguage.json` is the grammar of Blood's own editor extension (`editors/textmate` in the Blood repository, MIT, see the
license beside it). When Blood's syntax changes, copy it again.

## Where it is served

`site.ts` has the address, with its path if there is one. The deploy workflow passes the one GitHub Pages reports, so after setting a custom
domain in the repository's settings, run the Website workflow again. Then change `site.ts` too, for local builds and pull requests.

Pages has to be on, with GitHub Actions as its source: Settings, Pages, Build and deployment.
