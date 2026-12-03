# Olamov OS

Browser-based retro desktop that hosts a portfolio of web apps, games and tools

Live: https://olamov.com

## Overview

olamov.com is a purple, Windows 9x-style desktop that runs entirely in the browser. It is the hub for the author's projects: each one is listed in My Projects and in the dock on the right edge, and most open as a window inside the desktop. It is a fork of [daedalOS](https://github.com/DustinBrett/daedalOS) by Dustin Brett, restyled and extended; the desktop shell, the virtual file system and most bundled apps come from upstream.

## Features

- Project dock and My Projects window driven by one registry; embeddable projects open in a credentialless iframe window, the rest in a new tab
- Desktop, Start Menu, taskbar and window manager in a purple Windows 9x theme
- Virtual file system: a read-only HTTP mount of `public/` with a writable IndexedDB overlay
- Olamov Terminal, Notepad, Paint, Photos, Video Player, File Explorer, Browser, olamovStream (online video queue) and a Nostr-based Messenger
- Games: DOS titles through js-dos, Quake III Arena, Space Cadet, ClassiCube, DX-Ball, Chess
- Emulators: Virtual x86, Commodore 64, TIC-80, Ruffle (Flash), BoxedWine
- Clean public routes per app and project (`/apps/<name>`, `/games/<name>`, `/gallery/<name>`) with their own title, description and share card, plus a generated sitemap

## Architecture

A static Next.js export. `contexts/process/directory.ts` maps each app id to its component, icon and window size. The desktop and Start Menu are plain files under `public/Users/Public/`, indexed at build time into `public/.index/fs.9p.json` and mounted with BrowserFS. Projects come from `components/apps/MyProjects/projects.ts`; `ExternalApp` embeds them by URL.

### Components

| Component                       | Role                                                                                          |
| ------------------------------- | --------------------------------------------------------------------------------------------- |
| `components/system/`            | Desktop, Start Menu, taskbar, windows, project dock                                           |
| `components/apps/`              | Bundled apps, including `MyProjects` and `ExternalApp`                                        |
| `contexts/process/directory.ts` | App registry                                                                                  |
| `utils/seoRoutes.json`          | Public routes with title, description and share image                                         |
| `scripts/`                      | Build-time generators: file index, sitemap and robots, search index, HTML minify, share cards |
| `public/`                       | The served file system: desktop, Start Menu, wallpapers, icons, app assets                    |

## Tech Stack

| Technology           | Role                               |
| -------------------- | ---------------------------------- |
| Next.js 16           | Static export (`output: "export"`) |
| React 19             | UI                                 |
| TypeScript 7         | Language                           |
| styled-components 6  | Styling and theme                  |
| BrowserFS (vendored) | Virtual file system                |
| Jest 30, Playwright  | Unit and end-to-end tests          |
| oxlint               | Lint                               |
| Cloudflare Pages     | Hosting                            |

## Installation

```powershell
git clone https://github.com/wannabexaker/olamovOS.git
cd olamovOS
corepack yarn install --frozen-lockfile
```

## Usage

```powershell
$env:NODE_OPTIONS="--openssl-legacy-provider"; corepack yarn dev -p 3001
```

Open `http://localhost:3001`.

## Testing

```powershell
corepack yarn test
corepack yarn build:prebuild
corepack yarn lint
corepack yarn e2e --config playwright.olamov.config.ts --project chromium
```

## Deployment

Every push to `main` deploys to Cloudflare Pages: build command `yarn build:cloudflare`, output directory `out`, with `NODE_VERSION=22` and `YARN_VERSION=1.22.22`. See [docs/cloudflare-pages.md](docs/cloudflare-pages.md). CI (`.github/workflows/main.yml`) runs Jest, lint, a production build, a credential scan of the build output, and Playwright on Chromium, Firefox and WebKit.

## Project Structure

```text
olamovOS/
├── components/
│   ├── apps/          — bundled apps, MyProjects, ExternalApp
│   └── system/        — desktop shell
├── contexts/process/  — app registry
├── pages/             — Next.js pages, including /apps, /games, /gallery
├── public/            — served file system and assets
├── scripts/           — build-time generators
├── utils/             — helpers and seoRoutes.json
├── e2e/               — Playwright tests
├── __tests__/         — Jest tests
└── docs/              — deployment and file-system notes
```

## Notes

- Adding a project: one entry in `projects.ts`; an embeddable one also needs an `ExternalApp` entry in `contexts/process/directory.ts` and a route in `utils/seoRoutes.json`.
- `preinstall` appends `node-options=--openssl-legacy-provider` to the user's `~/.npmrc`.
- Files a visitor adds stay in that browser's IndexedDB; they are never uploaded.
- How the file system and content are built: [docs/filesystem-content-strategy.md](docs/filesystem-content-strategy.md).

## License

MIT, see [LICENSE](LICENSE) (upstream copyright, Dustin Brett). Credits in [public/CREDITS.md](public/CREDITS.md).
