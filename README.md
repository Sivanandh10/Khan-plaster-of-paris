# Khan Plaster of Paris: website

One-page website for **Khan Plaster of Paris**, Mangammanapalya, Bengaluru: POP and gypsum false ceilings, cornices, arches and wall panels.
Made with ❤️ as a gift.

- Live: https://khan-plaster-of-paris.netlify.app
- Built with: Vite, plain JavaScript, GSAP (ScrollTrigger, SplitText, Flip, DrawSVG), Lenis smooth scroll.
- Every fact on the page comes from [docs/CONTENT.md](docs/CONTENT.md). Nothing is made up: no prices, years or reviews.

## Run it on your computer

You need Node.js 20 or newer.

```bash
npm install
npm run dev        # opens http://localhost:5173
npm run build      # makes the final site in dist/
npm run preview    # shows the built site at http://localhost:4173
```

## Swap or add photos

Photos are made in several sizes (AVIF + WebP) by one script. The original photos stay **outside** this repo.

1. Put the new original photo in `~/khan-pop-src/clean/` (for example `new-ceiling.jpg`).
   To use another folder, run the script with `MEDIA_SRC=/path/to/folder`.
2. Open `scripts/media.mjs` and add a line to the `photos` list:
   `['clean/new-ceiling.jpg', 'new-ceiling'],`
3. Run `npm run media`. It prints a size list at the end, for example `"new-ceiling":{"w":1200,"h":900,"sizes":[480,960,1200]}`.
   Copy that entry into `src/media.json`.
4. In `index.html`, add a tile inside the gallery (`<div class="masonry">`):
   ```html
   <button class="tile" data-cat="ceilings" data-caption="Short caption">
     <x-pic name="new-ceiling" alt="Describe what the photo shows" sizes="(min-width: 900px) 30vw, 46vw">
   </button>
   ```
   `data-cat` must be one of: `ceilings`, `mouldings`, `panels`, `videos`.
5. Run `npm run build` to check, then commit and push. Netlify publishes it.

To swap a video: put the original in `~/khan-pop-src/orig/`, edit the `clips` list in `scripts/media.mjs`, run `npm run media`, and point the `<video data-src="...">` in `index.html` at the new file.

Use only the shop's own photos. Never add pictures with someone else's watermark or stock images.

## Change the phone number

The number appears in several places. Search and replace both forms in `index.html`:

| Form | Used for | Example |
|---|---|---|
| `917304624040` | `tel:+91…` and `wa.me/91…` links | `tel:+917304624040` |
| `73046 24040` | Text people read | `+91 73046 24040` |
| `+91-73046-24040` | Google data block (JSON-LD) | `"telephone"` |

Then update `docs/CONTENT.md`, build, commit and push.

To change the WhatsApp greeting, edit the `?text=` part of the `wa.me` links (spaces are `%20`).

## Add a custom domain (for example khanpop.in)

1. Buy the domain from any registrar (GoDaddy, Hostinger, Namecheap…).
2. In Netlify: **Site configuration → Domain management → Add a domain**, type the domain, and follow the steps.
   Easiest: let Netlify manage DNS and change the domain's nameservers at the registrar to the four Netlify gives you.
   Or keep your DNS and add the records Netlify shows: a CNAME for `www` to `khan-plaster-of-paris.netlify.app`, and the `A` / `ALIAS` record for the bare domain.
3. Wait for DNS (minutes to a few hours). Netlify adds the free HTTPS certificate on its own.
4. Replace `https://khan-plaster-of-paris.netlify.app` with the new address in `index.html` (canonical, Open Graph, JSON-LD), `public/robots.txt` and `public/sitemap.xml`. Build, commit, push.
5. Optional: add the site to Google Search Console and submit `/sitemap.xml`, and put the website link in the Google Business Profile.

## Deploy

Pushing to `main` deploys automatically if the Netlify site is linked to this GitHub repo. To deploy by hand:

```bash
npx netlify-cli deploy --build --prod
```

## Files

| Path | What it is |
|---|---|
| `index.html` | All page content and SEO data |
| `src/style.css` | Look: colours, fonts, layout |
| `src/main.js` | Motion: preloader, scroll effects, gallery, lightbox, reels |
| `vite.config.js` | Turns `<x-pic>` into responsive `<picture>` tags and inlines the CSS |
| `scripts/media.mjs` | Makes all images and videos from the originals |
| `public/media/` | The finished images and videos |
| `docs/CONTENT.md` | Every fact, and where it came from |
