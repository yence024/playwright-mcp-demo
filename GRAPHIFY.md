# Graphify Usage

This repository uses Graphify to provide repository-aware context for AI-assisted development.

## Prerequisites

Install Graphify once on your machine:

```powershell
winget install -e --id astral-sh.uv
uv tool install "graphifyy[mcp]"
```

If `graphify` is not found, add the uv tools path for your shell session:

```powershell
$env:Path = "C:\Users\User\.local\bin;" + $env:Path
```

## Build The Repository Graph

Use code-only extraction to avoid API key requirements:

```powershell
graphify extract . --code-only
```

This writes graph artifacts under `graphify-out/`.

## Keep The Graph Fresh

```powershell
graphify extract . --code-only --update
```

## Query The Graph

Use targeted questions before broad file searches:

```powershell
graphify query "How is the Playwright fixture layer wired to page objects?" --graph graphify-out/graph.json
graphify path "pages.fixtures.ts" "LoginPage"
graphify explain "HomePage"
```

## npm Shortcuts

```powershell
npm run graphify:build
npm run graphify:update
npm run graphify:cluster
npm run graphify:query -- "What files are involved in article creation?" --graph graphify-out/graph.json
```

## Copilot Integration

Graphify is configured for VS Code Copilot Chat. For architecture and relationship questions, Copilot should prefer graph-first commands:

- `graphify query` for scoped architecture/codebase questions
- `graphify path` for relationships between symbols/components
- `graphify explain` for concept-level summaries

In PowerShell, use `graphify .` instead of `/graphify .`.
