# create-notion-agent

> Scaffold a Notion-integrated autonomous AI agent workflow into any project — for **Claude Code**, **Gemini CLI**, or **GitHub Copilot**.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/node-%3E%3D16-brightgreen)](https://nodejs.org)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-none-brightgreen)](./package.json)
[![Install from GitHub](https://img.shields.io/badge/install-github-blue)](https://github.com/Brendon20011007/auto-coding-agent)

---

```
$ npx github:Brendon20011007/auto-coding-agent

╔══════════════════════════════════════════╗
║      create-notion-agent  v1.0.0         ║
║  Notion-powered autonomous agent setup   ║
╚══════════════════════════════════════════╝

Sets up a Notion-integrated AI agent workflow in the current directory.
Target: /my-project

Which AI CLI are you using?
  1) Claude Code
  2) Gemini CLI
  3) GitHub Copilot
  4) All three

Enter choice [1-4]: 1
Database ID (or Enter to skip): abc-123-def-456
API Token (or Enter to skip): secret_xxx

Installing files...
  ✔ CLAUDE.md
  ✔ init.sh
  ✔ start-work.sh
  ✔ .claude/settings.json  (Notion MCP configured)

✅  Done!
```

---

## Features

- **Zero external dependencies** — built entirely on Node.js built-ins (`fs`, `path`, `readline`)
- **Three CLI targets** — Claude Code, Gemini CLI, and GitHub Copilot (or all three at once)
- **MCP auto-configuration** — paste your Notion token and the MCP server config is written automatically
- **Database ID injection** — your Notion Database ID is injected into every copied file
- **Non-destructive** — merges into existing `.claude/settings.json` / `.gemini/settings.json` rather than overwriting
- **Windows-compatible installer** — shell scripts (`init.sh`, `start-work.sh`) require WSL or Git Bash on Windows

---

## Quick Start

### 1. Run the installer

```bash
npx github:Brendon20011007/auto-coding-agent
```

> **Note:** The package is not yet published to the npm registry. See [Publishing to npm](#publishing-to-npm) if you want the short `npx create-notion-agent` command.

You will be prompted for:

| Prompt | Description |
|--------|-------------|
| **Which AI CLI?** | Claude Code / Gemini CLI / GitHub Copilot / All three |
| **Notion Database ID** | From your Notion database URL — can be filled in manually later |
| **Notion API Token** | From [notion.so/profile/integrations](https://www.notion.so/profile/integrations) — auto-configures MCP (optional) |

### 2. Make scripts executable

```bash
chmod +x init.sh start-work.sh
```

### 3. Initialize the environment

```bash
./init.sh
```

### 4. Start the agent

```bash
./start-work.sh        # Claude Code
# or launch Gemini CLI / Copilot manually — see below
```

---

## How It Works

```
Your Notion Database  →  AI Agent  →  Code committed to Git
     (task queue)    (reads tasks)   (one commit per task)
```

The agent reads your Notion board, picks the first `To Do` task, implements it, tests it, commits the code, and marks the task `Done` — then stops. Run it again for the next task, or loop it to process the entire backlog automatically.

The workflow was validated over a 10-hour unattended coding session that produced a full-stack Next.js app (Supabase, AI image generation, video generation) with every single commit authored by the agent.

---

## What Gets Installed

### Claude Code

```
your-project/
├── CLAUDE.md           ← Agent workflow instructions (SOP)
├── init.sh             ← Install deps + start dev server
├── start-work.sh       ← Launch Claude in autonomous mode
└── .claude/
    └── settings.json   ← Notion MCP server config (if token provided)
```

`CLAUDE.md` contains the full SOP the agent follows:
1. Run `init.sh` to prepare the environment
2. Query Notion for the first `To Do` task → mark `In Progress`
3. Implement the task following existing code conventions
4. Run `npm run lint` and `npm run build` — zero errors required
5. Test UI changes in the browser via Playwright MCP
6. Append a summary to `progress.txt`
7. Update Notion to `Done` + write `Agent Report`
8. Commit everything in a single atomic commit

`start-work.sh` invokes Claude with `--dangerously-skip-permissions` for fully autonomous operation.

### Gemini CLI

```
your-project/
├── GEMINI.md           ← Same workflow adapted for Gemini CLI
└── .gemini/
    └── settings.json   ← Notion MCP SSE config (if token provided)
```

Gemini CLI connects to Notion via SSE (Server-Sent Events) transport at `mcp.notion.com/sse`.

### GitHub Copilot

```
your-project/
└── .github/
    └── copilot-instructions.md  ← Workspace-level agent instructions
```

Copilot reads `.github/copilot-instructions.md` automatically as workspace instructions. MCP server support is not available for Copilot yet.

---

## Notion Database Setup

The agent expects a Notion database with these exact properties:

| Property Name | Type | Description |
|---------------|------|-------------|
| `Task Name` | Title | The name of the task |
| `Status` | Select | One of: `To Do`, `In Progress`, `Done`, `Blocked` |
| `Description` | Text | Full task requirements — the agent reads this |
| `Agent Report` | Text | Written by the agent after completing or blocking |

### Status Lifecycle

```
To Do  →  In Progress  →  Done
                       ↘  Blocked  (on unrecoverable error)
```

### Getting Your Database ID

Your Notion database URL looks like:

```
https://www.notion.so/myworkspace/[DATABASE_ID]?v=...
```

Copy the `DATABASE_ID` segment — it's a 32-character UUID.

---

## MCP Auto-Configuration

When you provide a Notion API Token at install time, the MCP server config is written automatically.

### Claude Code — `.claude/settings.json`

```json
{
  "mcpServers": {
    "notion": {
      "command": "npx",
      "args": ["-y", "@notionhq/notion-mcp-server"],
      "env": {
        "OPENAPI_MCP_HEADERS": "{\"Authorization\": \"Bearer YOUR_TOKEN\", \"Notion-Version\": \"2022-06-28\"}"
      }
    }
  }
}
```

`@notionhq/notion-mcp-server` is fetched automatically on first use — nothing to install manually.

### Gemini CLI — `.gemini/settings.json`

```json
{
  "mcpServers": {
    "notion": {
      "httpUrl": "https://mcp.notion.com/sse",
      "headers": {
        "Authorization": "Bearer YOUR_TOKEN"
      }
    }
  }
}
```

### Manual Setup (if you skipped the token)

**Claude Code:**
```bash
claude mcp add notion-api -- npx -y @notionhq/notion-mcp-server
```
Then edit `.claude/settings.json` to set `OPENAPI_MCP_HEADERS` with your token.

**Gemini CLI:**
Edit `~/.gemini/settings.json` and add the `mcpServers.notion` block above.

---

## Agent Workflow (Detail)

Every session follows this exact sequence:

```
┌─────────────────────────────────────────────────────────────┐
│ Step 1  Initialize                                          │
│         ./init.sh → install deps → start dev server         │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────────┐
│ Step 2  Fetch Task                                          │
│         notion_query_database → filter Status = "To Do"     │
│         notion_update_page   → set Status = "In Progress"   │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────────┐
│ Step 3  Implement                                           │
│         Read Description → write code → follow conventions  │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────────┐
│ Step 4  Test  (MANDATORY)                                   │
│         npm run lint  → 0 errors                            │
│         npm run build → must succeed                        │
│         Browser test  → UI changes via Playwright MCP       │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────────┐
│ Step 5  Document                                            │
│         Append session summary to progress.txt              │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────────┐
│ Step 6  Commit & Update Notion  (atomic)                    │
│         notion_update_page → Status = "Done"                │
│         git add . && git commit -m "[Task] - completed"     │
└─────────────────────────────────────────────────────────────┘
```

### Blocking Protocol

If the agent encounters an unrecoverable error (missing env vars, service down, bug after 3 retries):

1. Sets Notion task to **`Blocked`**
2. Writes the exact error to `Agent Report`
3. Appends the blocking reason to `progress.txt`
4. **Stops without committing any code**

This keeps broken code off the repo and makes failures immediately visible on your Notion board.

---

## Automation Loop

Process your entire Notion backlog back-to-back:

```bash
# Run 10 tasks in sequence (Claude Code)
for i in $(seq 1 10); do ./start-work.sh; done
```

Or use the included automation script if present:

```bash
./run-automation.sh 10
```

> **Warning:** Unattended automation bypasses all human review checkpoints. Monitor `progress.txt` and your Notion board between runs. Not recommended on production systems without review gates.

---

## Customization

Edit the installed files to adapt the workflow to your project:

| File | What to customize |
|------|-------------------|
| `CLAUDE.md` / `GEMINI.md` | Tech stack conventions, test commands, project structure |
| `init.sh` | Port number, env var validation, database seeding |
| `start-work.sh` | System prompt passed to the agent |
| `.claude/settings.json` | Additional MCP servers (Playwright, GitHub, etc.) |

### Recommended Additional MCP Servers

**Playwright** — browser testing for UI changes:
```bash
claude mcp add playwright -- npx -y @playwright/mcp
```

**GitHub** — PR creation and issue tracking:
```bash
claude mcp add github -- npx -y @modelcontextprotocol/server-github
```

---

## Publishing to npm

Once published, the install command becomes the simpler `npx create-notion-agent` (no `github:` prefix needed).

### Steps

**1. Create an npm account**

Sign up at [npmjs.com](https://www.npmjs.com) — the free tier is sufficient.

**2. Log in from the project root**

```bash
cd /path/to/auto-coding-agent
npm login
```

**3. Publish**

```bash
npm publish
```

The `package.json` is already correctly configured (`name`, `version`, `bin`, `files`, `license`). No changes needed before publishing.

**4. Verify it worked**

```bash
# Wait ~30 seconds for propagation, then:
npx create-notion-agent@1.0.0
# or
npm info create-notion-agent
```

**5. Update this README**

Replace the install command:

```diff
- npx github:Brendon20011007/auto-coding-agent
+ npx create-notion-agent
```

And remove the "not yet published" note.

### Optional: Scoped Package Name

To publish under your npm username (avoids any name conflicts):

```bash
# Edit package.json first:
# "name": "@brendon20011007/create-notion-agent"

npm publish --access public
# Command becomes: npx @brendon20011007/create-notion-agent
```

---

## Project Structure Reference

After running the installer with all three CLI targets:

```
your-project/
├── CLAUDE.md                          # Claude Code workflow (SOP)
├── GEMINI.md                          # Gemini CLI workflow
├── init.sh                            # Environment initialization
├── start-work.sh                      # Claude Code autonomous launcher
├── progress.txt                       # Agent session log (auto-created)
├── .claude/
│   └── settings.json                  # Claude Code MCP config
├── .gemini/
│   └── settings.json                  # Gemini CLI MCP config
└── .github/
    └── copilot-instructions.md        # GitHub Copilot workspace instructions
```

---

## Frequently Asked Questions

**Q: Why does the install command use `github:` instead of just `npx create-notion-agent`?**
The package hasn't been published to the npm registry yet. The `github:` prefix installs directly from the GitHub repository. See [Publishing to npm](#publishing-to-npm) to set up the short command.

**Q: Does the agent commit code automatically?**
Yes. `start-work.sh` runs Claude with `--dangerously-skip-permissions`, so it executes `git commit` without confirmation. Review `progress.txt` and `git log` after each session.

**Q: Can I use this without a Next.js project?**
Yes. The workflow files are framework-agnostic. Edit `CLAUDE.md` and replace `npm run lint` / `npm run build` with whatever test/build commands your project uses.

**Q: What if I don't have a Notion token yet?**
Skip it during installation. The workflow files are still copied (with a `[YOUR_NOTION_DATABASE_ID]` placeholder). Configure the MCP server manually later using the JSON snippets in the [MCP section](#mcp-auto-configuration).

**Q: Does this work on Windows?**
The `bin/cli.js` installer runs on Windows. The `init.sh` and `start-work.sh` shell scripts require [WSL](https://learn.microsoft.com/en-us/windows/wsl/install) or [Git Bash](https://gitforwindows.org).

**Q: Can I run multiple agents in parallel?**
Not recommended against the same Notion database. Each agent picks the first `To Do` task and immediately marks it `In Progress`. Two parallel agents may race and pick the same task.

---

## License

MIT

---

## Related Links

- [Claude Code documentation](https://docs.anthropic.com/claude-code)
- [Gemini CLI](https://github.com/google-gemini/gemini-cli)
- [Notion MCP server (`@notionhq/notion-mcp-server`)](https://www.npmjs.com/package/@notionhq/notion-mcp-server)
- [Model Context Protocol](https://modelcontextprotocol.io)
- [Notion API integrations](https://www.notion.so/profile/integrations)
