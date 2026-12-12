# Tiny Invoice Studio

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/yotam1001)

Tiny Invoice Studio is a browser-based invoice maker for freelancers. It runs as a static site, stores invoice drafts in `localStorage`, imports and exports JSON, and prints a clean invoice without the editor chrome.

## Features

- Local-first drafts with no account, database, or backend.
- Live invoice preview while editing business, client, dates, tax, discount, and line items.
- Add and remove invoice items with automatic subtotal, tax, discount, and total calculations.
- Print stylesheet that outputs only the invoice.
- JSON export and import for backups or moving invoices between browsers.
- Responsive layout for desktop and small screens.

## Quick Start

Open `index.html` directly in a browser, or serve the folder locally:

```bash
npm start
```

The app stores data only in the current browser profile under the key `tinyInvoiceStudio:v1`.

## Development

No build step is required.

```bash
npm test
```

The smoke test checks that the core static files and local-first behavior markers are present.

## Deploying

Because this is a static project, it can be deployed on GitHub Pages, Netlify, Cloudflare Pages, Vercel, or any static host. For GitHub Pages, publish the repository and configure Pages to serve from the default branch root.

## Privacy

Invoice data stays in the browser unless you explicitly export a JSON file or print/save a PDF. There is no analytics package and no server component.

## Contributing

Issues and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before participating.

## License

MIT. See [LICENSE](LICENSE).
