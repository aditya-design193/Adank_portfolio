# ADANK · Photography & Cinematography

[**View the live portfolio**](https://adank-portfolio.adank5588.workers.dev/) · [Run the college demo](#run-the-college-demo) · [Explore the code](#explore-the-code)

![ADANK portfolio cover with a tree reflected in the water at sunset](demo-media/share.jpg)

ADANK brings together the photography and short films of **Aditya Raj & Ankush Raj**. The name takes **AD** from Aditya and **ANK** from Ankush.

This BCA project explores a practical web development problem. How can visitors browse a large collection on a phone while the photographers keep control of publishing, captions and reviews?

## Run the college demo

Install Node.js 24. Open a terminal in the folder that contains `demo.mjs` and run the following command.

```sh
node demo.mjs
```

Open [127.0.0.1:4179](http://127.0.0.1:4179/) in Chrome. The demo uses Node's built-in SQLite support and runs without an npm installation or a cloud account. Keep the terminal open. Press **Ctrl+C** to stop it.

1. Open Photography. The demo shows eight photos. Select **More photos** to see the remaining four.
2. Search for `P102` and open the photo. Try the full-screen viewer, then clear the search.
3. Play the silent film in the video section. Try a star rating or a message with fictional details.
4. Restart the server to clear local messages and ratings. Favourites can stay in the browser.

The sample includes 12 reduced photographs, one silent clip and a small cover image. It uses the brand logo on the About page. The original collection, founders’ portrait, live contacts, account configuration and visitor data stay outside this repository. The link to the live portfolio and the Instagram links open external services.

## How the live website works

| Component | Responsibility |
| --- | --- |
| HTML, CSS and browser JavaScript | Mobile menu, slideshow, filters, photo viewer, film player and ratings |
| Cloudflare Worker | Builds the public page, checks permissions and handles requests |
| Cloudflare D1 | Stores edits, messages, ratings and session records |
| Workers KV | Stores photographs, thumbnails and video files |
| Firebase Authentication | Signs in the owner. The Worker verifies identity before granting editing access. |

The college demo runs the guest experience against an in-memory database and local files. The live owner dashboard is available only to the portfolio owner. This repository contains the dashboard and authentication code for study. `wrangler.example.json` uses placeholder values. No deployment step is needed for the demo.

## Explore the code

| Start here | What to look for |
| --- | --- |
| [Homepage](portfolio/home.html) and [styles](public/adank/photo.css) | Page structure and responsive layout |
| [Gallery](public/adank/portfolio.js) | Find `drawPhotos`, then follow the `more` button's click handler |
| [Worker](worker.js) and [request handlers](portfolio/service.js) | Follow a photo request from the browser to its visibility check |
| [Media](portfolio/storage.js) | Video seeking through HTTP byte ranges |
| [Ratings](portfolio/ratings.js) and [database](schema.sql) | Recording votes, calculating the average and approving written reviews. The ratings module creates its own tables when enabled. |
| [Owner sign-in](portfolio/auth.js) and [Studio](portfolio/studio.html) | Session checks, editing and publishing |
| [Local server](demo.mjs) and [test fixtures](tests/local.mjs) | How the same application logic runs with temporary storage |

## Run the tests

Two checks use Node.js alone.

```sh
node tests/gallery.mjs
node tests/ratings.mjs
```

For the complete suite, install the locked dependency for authentication tests. npm will need internet access on the first install.

```sh
npm ci
npm test
```

The authentication tests generate temporary local identities. The tests do not require a password, send reset emails or change the deployed site.

## Credits

Photography, cinematography and branding by Aditya Raj & Ankush Raj. Development and testing included AI assistance. The photographs, clip and brand assets are provided for viewing in the project demo. Please request permission before republishing them. Font licenses are included in [public/adank/font](public/adank/font).
