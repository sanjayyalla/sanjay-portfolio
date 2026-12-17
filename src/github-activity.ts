type Repository = {
  name: string;
  language: string | null;
  pushed_at: string;
  default_branch: string;
};
type Activity = Repository & { dates: number[] };
type Cache = { checked: number; repos: Activity[] };

const account = "sanjayyalla";
const cacheKey = "portfolio.github.v1";
const interval = 5 * 60_000;
const day = 86_400_000;
const week = 7 * day;
const colors: Record<string,string> = {
  JavaScript: "js", Python: "py", Java: "java", "Jupyter Notebook": "html",
  TypeScript: "ts", CSS: "css", HTML: "html", Vue: "vue"
};
const format = new Intl.DateTimeFormat("en-US", {month:"short",day:"numeric",timeZone:"UTC"});
const commits = (n:number) => n + (n === 1 ? " commit" : " commits");

async function github<T>(path:string):Promise<T[]> {
  const response = await fetch("https://api.github.com/" + path, {
    signal: AbortSignal.timeout(12000), cache:"no-cache"
  });
  if (response.status === 409 && path.includes("/commits?")) return []; // Empty repository
  if (!response.ok) throw new Error("GitHub " + response.status);
  return response.json();
}

async function loadRepo(repo:Repository, since:number):Promise<Activity> {
  const dates:number[] = [];
  const path = "repos/" + account + "/" + encodeURIComponent(repo.name) + "/commits";
  const start = new Date(since).toISOString();
  for (let page = 1; ; page++) {
    const entries = await github<{commit:{committer:{date:string}}}>(
      path + "?since=" + start + "&per_page=100&page=" + page
    );
    for (const entry of entries) dates.push(Date.parse(entry.commit.committer.date));
    if (entries.length < 100) break;
  }
  return {...repo, dates};
}

export function setupActivity(root:HTMLElement) {
  const template = root.querySelector("template")!.content;
  const clone = (selector:string) => template.querySelector(selector)!.cloneNode(true) as HTMLElement;
  const filters = root.querySelector(".gh-filter-list")!;
  const graph = root.querySelector(".gh-graph")!;
  const period = root.querySelector(".period")!;
  const readout = root.querySelector(".gh-live-readout")!;
  let selected = "All";
  let cache:Cache | undefined;
  let busy = false;
  let lastAttempt = 0;
  try {
    const saved = JSON.parse(localStorage.getItem(cacheKey) || "null");
    if (saved && Array.isArray(saved.repos)) cache = saved;
  } catch { /* Storage may be disabled. */ }

  function draw(data:Cache) {
    const end = (Math.floor(data.checked / day) + 1) * day;
    const start = end - 36 * week;
    const languages = ["All", ...new Set(data.repos.map(r => r.language || "Other"))];
    if (!languages.includes(selected)) selected = "All";
    const label = "Weekly commits · " + format.format(start) + " – " + format.format(end-day)
      + " · Default branches · Select a colored square for details";
    const color = (lang:string) => "var(--lang-" + (colors[lang] || "ts") + ")";
    function filter() {
      let count = 0;
      for (const row of graph.querySelectorAll<HTMLElement>(".repo-lane")) {
        const show = selected === "All" || selected === row.dataset.language;
        row.classList.toggle("is-hidden", !show);
        if (show) count++;
      }
      for (const button of filters.querySelectorAll<HTMLElement>("button")) {
        button.setAttribute("aria-pressed", String(button.dataset.lang === selected));
      }
      readout.textContent = count + (count === 1 ? " repo" : " repos");
      period.textContent = label;
    }
    filters.replaceChildren();
    for (const language of languages) {
      const button = clone(".filter-chip");
      button.dataset.lang = language;
      if (language !== "All") button.style.setProperty("--chip-accent", color(language));
      button.append(language);
      button.onclick = () => { selected = language; filter(); };
      filters.append(button);
    }
    graph.replaceChildren();
    for (const repo of data.repos) {
      const row = clone(".repo-lane");
      const language = repo.language || "Other";
      row.dataset.language = language;
      const link = row.querySelector("a")!;
      link.href = "https://github.com/" + account + "/" + encodeURIComponent(repo.name);
      link.textContent = repo.name + " ↗";
      const track = row.querySelector<HTMLElement>(".commit-track")!;
      track.style.setProperty("--sq-color",color(language));
      const weeks = Array<number>(36).fill(0);
      let total = 0;
      for (const date of repo.dates) {
        if (date < start || date >= end) continue;
        weeks[Math.floor((date-start)/week)]++;
        total++;
      }
      row.querySelector(".repo-desc")!.textContent = language + " · " + commits(total);
      weeks.forEach((count,i) => {
        const square = clone(count ? "button.commit-sq" : "span.commit-sq");
        if (count) {
          const from = start + i * week;
          const detail = repo.name + " · " + format.format(from) + " – " + format.format(from+6*day) + " · " + commits(count);
          square.setAttribute("aria-label",detail);
          square.onclick = square.onfocus = () => { period.textContent = detail; };
        }
        track.append(square);
      });
      graph.append(row);
    }
    filter();
  }

  async function refresh() {
    const now = Date.now();
    if (busy || document.hidden || now - Math.max(lastAttempt,cache?.checked || 0) < interval) return;
    lastAttempt = now;
    busy = true;
    try {
      const list = await github<Repository>("users/" + account + "/repos?sort=pushed&per_page=8");
      const recent = list.map(({name, language, pushed_at, default_branch}) =>
        ({name, language, pushed_at, default_branch}));
      const since = (Math.floor(now/day)+1)*day - 36*week;
      const repos = await Promise.all(recent.map(repo => {
        const previous = cache?.repos.find(r => r.name === repo.name);
        if (previous && previous.pushed_at === repo.pushed_at && previous.default_branch === repo.default_branch) {
          return {...repo, dates:previous.dates};
        }
        return loadRepo(repo,since);
      }));
      const changed = !cache || Math.floor(cache.checked/day) !== Math.floor(now/day)
        || repos.length !== cache.repos.length || repos.some((r,i) =>
          r.dates !== cache!.repos[i].dates || r.language !== cache!.repos[i].language);
      cache = {checked:now,repos};
      if (changed) draw(cache);
      root.querySelector(".gh-meta")!.textContent = "GitHub activity";
      try { localStorage.setItem(cacheKey,JSON.stringify(cache)); } catch { /* Keep in memory. */ }
    } catch {
      if (!cache) {
        try {
          const response = await fetch(root.dataset.fallback!, {signal:AbortSignal.timeout(6000)});
          if (response.ok) {
            const fallback:Cache = await response.json();
            cache = fallback;
            draw(fallback);
          }
        } catch { /* The profile link remains available. */ }
      }
      if (cache) root.querySelector(".gh-meta")!.textContent = "Cached · " + new Date(cache.checked).toLocaleString();
      if (!cache) period.textContent = "GitHub is temporarily unavailable. Open @sanjayyalla to see the repositories.";
    } finally {
      busy = false;
    }
  }
  if (cache) draw(cache);
  void refresh();
  window.setInterval(refresh,30_000);
  document.addEventListener("visibilitychange",refresh);
}
