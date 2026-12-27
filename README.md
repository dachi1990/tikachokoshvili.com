# tikachokoshvili.com

Portfolio website of Tika Chokoshvili, architect and interior designer.

It is a plain website: HTML, CSS and JavaScript files, with no build step. What is in `public/` is what goes online.

## Folders

| Path | What it is |
| --- | --- |
| `public/` | The website. `public/index.html` is the home page. |
| `public/fonts/` | Fonts, cached by browsers for a year. Give a changed font a new file name. |
| `vercel.json` | Hosting settings: which folder goes online, clean addresses, security headers. |

## How a change goes online

1. Make the change on a branch and open a pull request.
2. Vercel puts that branch on its own private address, so it can be looked at first.
3. Merging into `main` updates tikachokoshvili.com.

`main` holds only the parts of the site that have been agreed on. Versions that are still being compared stay out of it.

## Who can see it

Every address of the site, including tikachokoshvili.com, is locked to the owner's Vercel account until the site is ready. To open it to everyone, go to the project on Vercel, then **Settings → Deployment Protection → Vercel Authentication**, and choose **Standard Protection**. The previews stay private.

## Look at it on your own computer

```sh
npx serve public
```
