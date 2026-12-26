---
name: create-pr
description: Write and open a pull request that follows the Zentrix standard - problem, root cause, use cases, trade-offs and evidence (screenshots for UI, test case table for backend).
when_to_use: "Before running gh pr create or gh pr edit, or when the user asks to open, write or improve a pull request."
allowed-tools: Read, Bash, Grep, Glob, Write
version: 1.0.0
---

# Create a Pull Request

`gh pr create --body` ignores the GitHub template, so follow these steps instead.

## Rules

- **Only report what you ran.** Never describe a check, screenshot or result you did not produce in this branch. Put everything untested under "Rủi ro & chưa kiểm tra".
- **Language:** title and commits in English (`type(scope): summary`), description in Vietnamese.
- **Say why, not which files.** The diff already lists the files. Give `file:line` for a root cause.
- **No secrets or real customer data** in text, logs or screenshots.
- Push or open a PR only when the user asked for it. Never merge it yourself.

## Steps

1. Read the whole change: `git log origin/dev..HEAD` and `git diff origin/dev...HEAD`.
2. Check for an open PR: `gh pr list --head "$(git branch --show-current)"`. If there is one, do steps 3 to 5, push, then update it with `gh api -X PATCH repos/{owner}/{repo}/pulls/NUMBER -F body=@/tmp/pr-body.md` (`gh pr edit` fails on older `gh` versions).
3. Collect the evidence described below.
4. Copy `.github/pull_request_template.md` to a temporary file and fill it in.
   - `feat`, `fix`, `perf`: all seven sections.
   - `chore`, `ci`, `docs`, `build`, `test`, `style`, `refactor`, `revert`: "Vấn đề", "Giải pháp" and "Bằng chứng"; delete the sections you do not use.
5. Check it, and fix what it reports:

   ```bash
   git diff --name-only origin/dev...HEAD > /tmp/pr-files.txt
   python3 .github/scripts/check_pr_description.py --title "TITLE" --body-file /tmp/pr-body.md --files-from /tmp/pr-files.txt
   ```

6. Push, then `gh pr create --base dev --title "TITLE" --body-file /tmp/pr-body.md`.
7. Read the CI result with `gh pr checks` and report it with the PR link.

## What each section needs

| Section | Good | Not enough |
|---|---|---|
| Vấn đề | Who is affected, when, and the effect | "Cải thiện UX" |
| Nguyên nhân | The root cause with `file:line` | The symptom again |
| Giải pháp | Behavior before → after | A list of files |
| Use case | One row per situation, including the unhappy ones | Only the happy path |
| Đánh đổi | A real cost, and the option you rejected with the reason | "Không có" without a reason |
| Bằng chứng | Images or test cases a reviewer can check | "Đã test" |
| Rủi ro & chưa kiểm tra | Impact, rollback, what you did not test | Left empty |

## This repository

- **Base branch:** `dev`
- **Public repository:** screenshots are public too.
- **Risks to cover:** which roles (F0, F1, F2) are affected, and backend APIs that must be deployed first.
- **Checks:** `bun run verify` and `bun run build`; the pre-push hook runs both. The hook may add a screenshot commit and stop the push; look at that commit, then push again.

### Screenshots

1. Capture the same screen before and after the change, on a phone (about 390px wide) and on desktop (1280px). For "before", run the base branch in a separate worktree: `git worktree add --detach /tmp/pr-before origin/dev`.
2. No backend is needed: `scripts/screenshot-backend.ts` has a fixture backend and session, and `scripts/capture-screenshots.ts` shows how to use them. Extend a temporary copy when the screen needs other data or another role. Never use a real account.
3. Look at every image before uploading: right screen, right state, no real data.
4. Upload them, then put the printed links in the "Trước" and "Sau" columns. Use `<img src="URL" alt="NAME" width="280">` for phone screenshots, so they stay readable side by side:

   ```bash
   python3 .agents/skills/create-pr/scripts/upload_pr_assets.py before-mobile.png after-mobile.png
   ```

   The images go to the `pr-assets` branch, never to the PR branch.
5. Delete temporary pages, scripts and worktrees.

If the change has no visible effect, write "Không đổi giao diện" and why instead of adding images.
