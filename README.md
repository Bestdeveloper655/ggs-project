# Genuine Global Services: "Global Vision" website

A static website concept for **Genuine Global Services (GGS)**, a small-molecule drug development and pharmaceutical manufacturing company. It uses plain HTML, CSS and vanilla JavaScript, with no framework, build step or dependencies.

## Pages

| File | Page |
|------|------|
| `index.html` | Home: hero with rotating globe, about, six-step process (interactive orbit), technology, API solutions, global reach, advisory board, FAQ, contact form |
| `contact.html` | Contact |
| `privacy-policy.html` | Privacy Policy |
| `terms-and-conditions.html` | Terms & Conditions |

## Running it

- **Locally:** open `index.html` in a browser. No server is needed. Fonts (Plus Jakarta Sans) load from Google Fonts.
- **Hosting:** any static host works (Netlify, Vercel, GitHub Pages, S3). Publish the repository root as-is.

## Structure

```
index.html, contact.html, privacy-policy.html, terms-and-conditions.html
css/style.css     all styles; colors and fonts are CSS variables at the top
js/main.js        navigation (scrollspy, mobile menu), globe animation,
                  process diagram, FAQ accordion, contact-form validation
assets/           logo, favicon, photos, avatars
```

## Brand colors

Defined as CSS custom properties at the top of `css/style.css`:

| Role | Hex |
|------|-----|
| Primary | `#176A8D` |
| Secondary | `#39783F` |
| Accent | `#E5A12B` |
| Background | `#F0F7FA` |
| Text | `#243746` |

## Before going live

- **Contact form:** it validates and shows a success message, but does not send anything yet. Connect Formspree, EmailJS or a backend at the `TODO` comment in `js/main.js`.
- **Placeholders:** everything in `[square brackets]` (address, phone, email domain, "Last updated" date, governing-law state) needs real values.
- **Photos:** the images in `assets/img/` are low-resolution placeholders taken from third-party sources and **are not licensed for production use**. Replace them with the client's own photography or properly licensed stock.
- **Portraits:** `assets/img/avatars/` contains placeholder headshots of unrelated people (from randomuser.me), **not photos of the real advisors**. A note under the advisory board says so. Replace them with real headshots, used with each person's consent, then remove the `placeholder-note` line in `index.html`.
- **Advisory board:** confirm every listed advisor has agreed to appear, and their preferred titles.
- **Legal pages:** the Privacy Policy and Terms are template text and must be reviewed by a qualified lawyer.
