# 📝 Notizblock

A simple note-taking web app that lets you create, edit, search, delete and restore notes. All notes are stored locally in your browser using localStorage. No account is required.

## 🌐 Live Demo

👉 **[notizblock.wilhelm-global.com](https://notizblock.wilhelm-global.com/)**

## 🚀 Features

- ➕ **Add notes** with a title and a text
- ✏️ **Edit notes**: load a note back into the input fields and save the changes
- 🗑️ **Trash bin**: delete notes, restore them or remove them permanently
- 🔍 **Search** notes by title and text
- 💾 **Persistent storage** in the browser (`localStorage`)
- 📄 **Legal pages**: legal notice (Impressum) and privacy policy (Datenschutz)
- ✉️ **Contact form**: sent through a Cloudflare Worker (`/api/contact`) by email, protected by Cloudflare Turnstile, a honeypot field and rate limiting

## 🛠️ Tech Stack

- HTML5
- CSS3
- Vanilla JavaScript (no framework, no build step)
- Cloudflare Worker (`worker.js`, SMTP via Purelymail) for the contact form

## 📁 Project Structure

```
Notizblock/
├── index.html          # Main page (notes)
├── script.js           # Notes logic (add, edit, delete, restore, search, storage)
├── style.css           # Main styles
├── worker.js           # Contact form backend (Cloudflare Worker, /api/contact)
├── wrangler.jsonc      # Worker configuration (production + staging)
├── .assetsignore       # Files that must not be published as static assets
├── pages/              # Impressum, Datenschutz, contact form
├── scripts/            # Page scripts and HTML includes
├── styles/             # Component and page styles
├── templates/          # Header and footer templates
└── assets/icons/       # Icons and images
```

## ⚙️ Run Locally

The header and footer are loaded with `fetch`, so the project has to be served over HTTP (opening `index.html` directly does not work).

```bash
git clone https://github.com/viktor-wilhelm/Notizblock.git
cd Notizblock
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Notes, search and trash work with any static server.

The contact form posts to `/api/contact`, which is handled by the Worker. To try it locally, install the dependencies and start the Worker:

```bash
npm install
npx wrangler dev
```

For sending mails locally, create a `.dev.vars` file (ignored by Git and by the deployment) with `SMTP_PASS`. On `localhost` the Turnstile check is skipped. Static servers like `http.server` have no `/api/contact`, so the form shows an error message there.

## ✉️ Contact Form

- The form sends JSON to `/api/contact`. The Worker validates all fields on the server, checks the Cloudflare Turnstile token and a honeypot field, limits requests per IP (3 per minute) and sends the message by SMTP.
- The mail goes to `MAIL_TO` with the subject `[Notizblock] Neue Kontaktanfrage von {Vorname} {Name}`, names the source (Notizblock and its URL) and uses the visitor's email address as `Reply-To`. There is no automatic reply to the visitor.
- Success and error messages are shown on the page in German; the form is only reset after a successful send.

### Configuration

Non-secret values are in `wrangler.jsonc` (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `MAIL_FROM`, `MAIL_TO`). The following **secrets** are stored only in Cloudflare and never in the repository:

| Secret | Purpose |
| --- | --- |
| `SMTP_PASS` | SMTP password |
| `TURNSTILE_SECRET` | Turnstile secret key (server-side check) |

```bash
npx wrangler secret put SMTP_PASS
npx wrangler secret put TURNSTILE_SECRET
# the same for staging: add --env staging
```

The public Turnstile **site key** is set in `data-sitekey` in `pages/kontaktformular.html`.

## 🚢 Deployment

The app runs on Cloudflare Workers and is deployed by **Cloudflare Workers Builds**, which is connected to this GitHub repository.

| Branch | Worker | Deploy command | URL |
| --- | --- | --- | --- |
| `main` | `notizblock` | `npx wrangler deploy` | https://notizblock.wilhelm-global.com |
| any other branch | `notizblock-staging` | `npx wrangler deploy --env staging` | https://notizblock-staging.wilhelm-global.com |

Build command for both: `npm run check` (no `console.log` in `script.js`, `scripts/` and `worker.js`; JS files max. 400 lines).

`.assetsignore` keeps the Worker code, configuration, dependencies, secrets files and this README out of the published static assets.

## 📬 Contact

**Viktor Wilhelm**

- 📧 Email: [contact@wilhelm-global.com](mailto:contact@wilhelm-global.com)
- 🐙 GitHub: [viktor-wilhelm](https://github.com/viktor-wilhelm)
