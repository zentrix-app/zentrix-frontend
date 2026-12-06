# CLAUDE.md

Claude Code entry point. The source of truth is the AG Kit in `.agents/`; `.claude/` mirrors it via symlinks
(`skills/` → `.agents/skills`, `agents/` → `.agents/agent`, `commands/` → `.agents/workflows`).

## Project conventions
@AGENTS.md

## Workspace rules (P0, binding)
@.agents/rules/core-protocol.md
@.agents/rules/request-routing.md
@.agents/rules/universal-rules.md
@.agents/rules/code-rules.md
@.agents/rules/design-rules.md
@.agents/rules/quick-reference.md

## Persistent memory
@.agents/memory/MEMORY.md

## Slash commands (from `.agents/workflows`)
`/brainstorm` `/coordinate` `/create` `/debug` `/deploy` `/enhance` `/orchestrate` `/plan` `/preview` `/remember` `/status` `/test` `/verify`

Subagents live in `.claude/agents` (e.g. `frontend-specialist`, `debugger`, `orchestrator`); skills in `.claude/skills`.
Full catalog: `.agents/ARCHITECTURE.md` (read on demand only).
