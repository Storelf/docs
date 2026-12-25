# Storelf Docs

The guides at [docs.storelf.com](https://docs.storelf.com), in English (`/`) and Chinese (`/zh/`). Built with [VitePress](https://vitepress.dev).

```sh
npm ci
npm run dev                      # look at the site while you write
npm run build && npm run check   # what the pull request checks
```

A page is in the menu when it is in `.vitepress/pages.mjs`. `npm run check` fails when a page is missing in one language, a picture does not exist, or a number in a picture has no explanation under it.

## Where things are

Before every picture stands `<Where to="booking-rules" />`: which part of Storelf it shows, and what to press to get there. The steps are in `.vitepress/where.mjs`, once for all pages and both languages. For the admin they also make a picture (`to-…`): `npm run shots -- to-` presses each step in the product, and fails when one leads somewhere else.

## Pictures

Pictures show the demo store of the product, never a real store. `scripts/pictures.mjs` says which page to open, what to press and what the numbers point at; one run takes both languages.

```sh
npm run shots                    # all pictures
npm run shots -- today sale      # only pictures with these words in the name
```

This needs a checkout of the product in `../kshop/kshop-tenant`, or its folder in `STORELF_PRODUCT`. The logo, gift card designs and storefront picture of the demo store are in `scripts/art`.

In every picture it is 10:05 on a Wednesday in the middle of a month, whatever the real time is: `scripts/clock` sets the clock of the demo store, and `shots.mjs` that of the browser. A number that would cover words moves to a free place beside its ring; when there is none, the script stops with an error.

Pictures of the app are screens of its sample store, listed in `scripts/app-pictures.mjs`: `node scripts/app-shots.mjs FOLDER`.

## Publishing

A push to `main` builds, checks and publishes the site to Vercel. GitHub signs in to Vercel with OIDC: there is no token to keep.
