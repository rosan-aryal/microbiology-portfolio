# Portfolio

A one-page portfolio for a microbiology graduate: teaching, lab work, research and education. Visitors can streak an agar plate, incubate it and see what grows.

Built with Next.js, TypeScript and Tailwind CSS.

## Run it

You need [Node.js](https://nodejs.org) 22.18 or newer.

```
npm install
npm run dev
```

Open http://localhost:3000. Dashed boxes on the page mark what is still blank. Only you see them: the finished site leaves them out.

## Add your facts

Everything about you is in one file: `content/profile.ts`. Write between the quotes and save. The page updates by itself.

1. **Check your name.** It is on the `name` line.
2. **Add your email.** This turns on the contact section and the "Get in touch" button. Without it, visitors cannot reach you.
3. **Add your jobs.** Fill in `place`, `dates` and `did` under `teaching` and `lab`. For a second job, copy the whole `{ ... },` block. For example:

   ```ts
   {
     title: "Lab assistant",
     place: "Name of the lab, City",
     dates: "2024 to 2025",
     did: ["First thing you did.", "Second thing you did."],
   },
   ```

4. **Add your research.** One block for each project, with what you asked, how you did it and what you found.
5. **Add your CV.** Put the file in the `public` folder as `cv.pdf`, then write `cv: "/cv.pdf"`.

Anything you leave as `""` or `[]` stays off the site. To list what is still blank, or find a mistake in an email, a link or the CV, with the line to edit:

```
npm run content:check
```

## Put it online

`npm run build` writes the finished site to the `out` folder as plain files. `npm start` shows it at http://localhost:3000.

The site is set up for [Render](https://render.com), which hosts static sites for free. Render builds it from a Git repository, and `render.yaml` holds the settings.

1. Put this project in a GitHub repository. A private one works.
2. Sign in to the [Render Dashboard](https://dashboard.render.com), choose New, then Blueprint, and pick the repository. The first time, Render asks for access to it on GitHub.
3. Approve what it lists. When the build is done, Render shows the address, which ends in `.onrender.com`.

After that, every push to the main branch updates the site. There are no passwords or keys in this project.

Any other static host can serve the `out` folder too. There, or with a domain of your own, write the address on the `siteUrl` line in `content/profile.ts` before you build. Shared links need it to show their picture.

## Change it safely

| Command | What it does |
|---|---|
| `npm test` | Every check below. The browser part needs Google Chrome and takes a minute or two. |
| `npm run test:rules` | Checks the plate's rules and the content check, in seconds. |
| `npm run test:site` | Builds the site twice, once with a made-up full profile, and uses both like a visitor. |
| `npm run typecheck`, `npm run lint` | Check the code. |
| `npm run images` | Redraws the still pictures of the plate. Run it after changing `lib/streak.ts` or `lib/draw-plate.ts`. |

| Folder | What is in it |
|---|---|
| `content` | Your facts |
| `app` | The page, the 404 page, the share picture, colours and type |
| `components` | The pieces of the page |
| `lib` | The rules of the plate, its drawing, and the content check |
| `tests`, `verify` | The checks |

## What the plate leaves out

It is a simplified simulation. It starts with 2,400 cells, far fewer than a real loop carries, and each cell left on the agar grows one colony. Real colonies can also start from a small clump of cells. The other plates on the page are drawings.

The fonts are Archivo and Literata, under the SIL Open Font License. Their licences are in `app/fonts`.
