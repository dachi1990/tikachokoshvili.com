# tikachokoshvili.com

Portfolio website of Tika Chokoshvili, architect and interior designer, in English and Georgian.

It is a plain website: HTML, CSS and JavaScript files. A small script adds what each address needs before the site goes online.

## Folders

| Path | What it is |
| --- | --- |
| `site/` | The website itself: page, styles, scripts, pictures and fonts. It runs on its own, without the other folders. |
| `site/js/content.js` | All words on the site as `[English, Georgian]`: the projects and the order of their pictures, About, Contact, buttons and picture descriptions. |
| `site/js/sizes.js` | The size of every picture and the widths it exists in, and the files of every film. |
| `site/film/` | The films, each in three formats. A browser takes the first one it can play. |
| `hosting/build.mjs` | Writes `dist/`, the folder that goes online. It makes one HTML file for each address in both languages, with its own title, description, share picture and text for search engines, and it writes the site map. |
| `hosting/files/` | The "page does not exist" page, the icon of the browser tab and the share pictures. |
| `tools/` | Scripts that prepare pictures and check the site. They do not go online. |
| `CLAUDE.md` | How Claude changes this site when someone asks for it in a chat. |
| `vercel.json` | Hosting settings: the script to run, clean addresses, security headers and how long browsers keep files. |

## Addresses

`/`, `/projects`, `/about`, `/contact` and one for each project, such as `/lisi`. Georgian has the same ones under `/ka`, such as `/ka/lisi`. They come from `site/js/content.js`, so a new project gets its addresses by itself.

## Adding or changing a project

1. Prepare each picture: `python3 tools/picture.py <file> <name>`. It needs Python with Pillow, and Node.
2. Change `site/js/content.js`: the project, its pictures and their captions.
3. If the first picture of a project changed, or a project was added, removed or moved: `python3 tools/covers.py`. It makes the pictures on the ring and the share pictures, which people see when someone sends a link.
4. Check everything: `node tools/check.cjs`. It needs Playwright with Chromium.

Changed files can keep their names: the build gives them a new address, so nobody sees an old version.

A film is a picture whose name begins with `film-`. Its files go in `site/film/`, its first moment goes in `site/img/` as a picture, and both are listed in `site/js/sizes.js`.

## How a change goes online

1. Make the change on a branch and open a pull request.
2. Vercel puts that branch on its own address and writes it into the pull request, so it can be looked at first.
3. Merging into `main` updates tikachokoshvili.com.

`main` holds only the parts of the site that have been agreed on. Versions that are still being compared stay out of it.

## Who can see it

tikachokoshvili.com is open to everyone since December 27, 2026. The addresses of branches open for everyone who has the link, so a draft can be looked at on any phone. This repository is public too. `tikachokoshvili.vercel.app`, the address Vercel gives every project, leads to tikachokoshvili.com.

To lock the site again, go to the project on Vercel, then **Settings → Deployment Protection → Vercel Authentication**, and choose **All Deployments**. **Standard Protection** opens it.

## Look at it on your own computer

```sh
node hosting/build.mjs
npx serve dist
```

On `localhost` the site uses addresses with `#`, such as `/#lisi`. On its own domain and on Vercel it uses `/lisi`.
