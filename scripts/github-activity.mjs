import { writeFile } from "node:fs/promises";

const account = "sanjayyalla";
const checked = Date.now();
const day = 86_400_000;
const since = new Date((Math.floor(checked / day) + 1 - 36 * 7) * day).toISOString();

async function get(path) {
  const headers = process.env.GITHUB_TOKEN
    ? { Authorization: "Bearer " + process.env.GITHUB_TOKEN }
    : {};
  const response = await fetch("https://api.github.com/" + path, {
    headers,
    signal: AbortSignal.timeout(20_000),
  });
  if (response.status === 409 && path.includes("/commits?")) return [];
  if (!response.ok) throw new Error("GitHub activity request failed with HTTP " + response.status);
  return response.json();
}

const latest = await get("users/" + account + "/repos?sort=pushed&per_page=8");
const repos = await Promise.all(latest.map(async ({ name, language, pushed_at, default_branch }) => {
  const path = "repos/" + account + "/" + encodeURIComponent(name) + "/commits";
  const dates = [];
  for (let page = 1; ; page++) {
    const commits = await get(path + "?since=" + since + "&per_page=100&page=" + page);
    dates.push(...commits.map(entry => Date.parse(entry.commit.committer.date)));
    if (commits.length < 100) break;
  }
  return { name, language, pushed_at, default_branch, dates };
}));
await writeFile("dist/github-activity.json", JSON.stringify({ checked, repos }));
