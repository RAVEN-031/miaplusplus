# MIA++

An ITS student's classes, deadlines and academic record in one window, behind
one myITS sign-in. A Tauri 2 desktop app: a SvelteKit SPA in the system
webview, with every network call made by the Rust backend.

An independent student project. Not an official ITS product.

## Requirements

- [Bun](https://bun.sh) 1.3 or newer
- Rust 1.99 or newer, with `rustfmt` and `clippy`
- **Windows**: the WebView2 runtime, which Windows 10 and 11 normally include
- **Linux**: WebKitGTK 4.1, GTK 3, and a Secret Service provider such as
  gnome-keyring or KWallet

On Debian and Ubuntu:

```sh
sudo apt install libwebkit2gtk-4.1-dev libgtk-3-dev \
  libayatana-appindicator3-dev librsvg2-dev
```

## Run

```sh
bun install
bun run tauri dev
```

The frontend alone runs in a browser at <http://localhost:1420> and shows the
sample workspace. Signing in needs the desktop app: in a browser there is no
backend to hold the session.

## Build

```sh
bun run tauri build
```

A release publishes an AppImage and a deb for Linux, and the NSIS installer plus
a portable zip for Windows. Only the Windows installer and the AppImage update
themselves; the deb reports no update support, so a new release has to be
downloaded.

`tauri.conf.json` asks for every bundle its platform offers, so a local Linux
build also attempts an rpm, which needs `rpmbuild` installed.

An AppImage needs `libfuse2` on the host. Where it is missing, run the file
with `--appimage-extract-and-run`.

## Checks

```sh
bun run check:all
```

That runs `svelte-check`, the unit tests, the design-token contrast checks, the
formatter check, `cargo fmt`/`clippy`/`test`, and a production build. Individually:
`bun run check`, `bun run test`, `bun run check:design`, `bun run check:rust`.

## Layout

| Path                       | What lives there                                                                                                                |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `src/routes`               | The five places (`/dashboard`, `/schedule`, `/assignments`, `/presensi`, `/record`), `/login`, and the `/design-system` catalog |
| `src/lib/workspace`        | One `Workspace` store over per-command data sources, plus the pure logic with its tests                                         |
| `src/lib/components`       | UI primitives and the course-line parts                                                                                         |
| `src/lib/styles`           | Design tokens, the motion grammar, overlay keyframes                                                                            |
| `src-tauri/src/auth`       | myITS sign-in and the MIA, Classroom and Kemahasiswaan clients                                                                  |
| `src-tauri/src/updates.rs` | The self-updater                                                                                                                |

`PRODUCT.md` holds the product truth and `DESIGN.md` the visual system; both are
worth reading before changing a surface.

## Session storage

The app keeps exactly one cookie, the central myITS session, in the OS
credential store: Credential Manager on Windows, the keychain on macOS, and the
Secret Service on Linux. Signing out removes it. Nothing else is written to
disk, and the data the app reads is held in memory only.
