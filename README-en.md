# skills-web

A Tauri 2.x desktop application for managing agent skills installed via the `npx skills` CLI.

> 中文说明: [README-zh.md](README-zh.md)

## Features

- **Browse Skills**: Search and discover available agent skills
- **Installed List**: View locally installed skills with installation paths
- **Install/Uninstall**: One-click install or uninstall skills
- **Check Updates**: Check if installed skills have updates
- **Batch Update**: Update all installed skills at once

## Tech Stack

- **Backend**: Rust + Tauri 2.x (Windows, macOS, Linux)
- **Frontend**: TypeScript + Vite (vanilla HTML/CSS, no framework)
- **Design**: Vercel Geist style

## Development

```bash
# Install dependencies
npm install

# Development mode
npm run tauri dev

# Build
npm run tauri build
```

## Platform Support

- Windows: Uses `npx.cmd` to invoke npx
- macOS/Linux: Uses `npx` via `sh -c`

## Project Structure

```
skills-web/
├── src/                    # Frontend source
│   ├── main.ts            # TypeScript logic
│   └── styles.css         # Styles
├── src-tauri/             # Rust backend
│   ├── src/lib.rs         # Command implementations
│   └── Cargo.toml         # Rust dependencies
├── index.html             # Entry HTML
└── package.json           # npm config
```

## Keyboard Shortcuts

- `Ctrl+K` / `Cmd+K`: Focus search box
- `Enter`: Execute search
- `Esc`: Clear search

## License

MIT
