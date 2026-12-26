import type { IssueContent } from './issue-content';

const GITHUB_API_URL = 'https://api.github.com';
const GITHUB_API_VERSION = '2026-03-10';
// GitHub rejects requests without a User-Agent, and Workers do not send one
const GITHUB_USER_AGENT = 'zentrix-feedback';
const GITHUB_TIMEOUT_MS = 10_000;

export interface GithubConfig {
  token: string;
  repo: string;
}

export function readGithubConfig(): GithubConfig | null {
  const token = process.env.GITHUB_FEEDBACK_TOKEN;
  const repo = process.env.GITHUB_FEEDBACK_REPO;
  return token && repo ? { token, repo } : null;
}

export async function createIssue(
  { token, repo }: GithubConfig,
  content: IssueContent
): Promise<number> {
  const res = await fetch(`${GITHUB_API_URL}/repos/${repo}/issues`, {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': GITHUB_USER_AGENT,
      'X-GitHub-Api-Version': GITHUB_API_VERSION
    },
    body: JSON.stringify(content),
    signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS)
  });
  if (!res.ok) throw new Error(`GitHub responded with ${res.status}`);
  const issue = (await res.json()) as { number: number };
  return issue.number;
}
