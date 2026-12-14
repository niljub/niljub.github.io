(() => {
  const rows = [...document.querySelectorAll(".service")];
  const publicRowCount = rows.filter((row) => row.dataset.repo).length;
  const dataDate = document.querySelector(".data-date");
  const checkedDate = dataDate.querySelector(".checked");
  const snapshotDate = checkedDate.dateTime;
  const monthCount = 48;
  const commitLimit = 100;
  const day = 24 * 60 * 60 * 1000;
  const ttl = 15 * 60 * 1000;
  const statusTags = {
    archived: "Archived",
    unknown: "Unknown",
  };
  const monthFormat = new Intl.DateTimeFormat("en", {
    month: "long", year: "numeric", timeZone: "UTC",
  });

  function isTimestamp(value) {
    return typeof value === "string"
      && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value)
      && Number.isFinite(Date.parse(value))
      && new Date(value).toISOString() === value.replace("Z", ".000Z");
  }

  function validMetadata(data) {
    return data && isTimestamp(data.pushed)
      && Number.isSafeInteger(data.stars) && data.stars >= 0
      && typeof data.archived === "boolean";
  }

  function validCommits(dates) {
    return Array.isArray(dates) && dates.length <= commitLimit && dates.every(isTimestamp);
  }

  function readCache(key) {
    try {
      const entry = JSON.parse(sessionStorage.getItem(`github-status:v2:${key}`));
      const time = entry?.failedAt ?? entry?.checked;
      const age = Date.now() - time;
      return Number.isFinite(time) && age >= 0 && age < ttl ? entry : null;
    } catch {
      return null;
    }
  }

  function writeCache(key, entry) {
    try {
      sessionStorage.setItem(`github-status:v2:${key}`, JSON.stringify(entry));
    } catch {
      // The refresh still works without storage.
    }
  }

  let coolingDown = Boolean(readCache("cooldown"));

  async function request(url) {
    let response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    } catch {
      // A transport failure can affect every GitHub request.
    }
    if (!response || response.status === 403 || response.status === 429) {
      coolingDown = true;
      writeCache("cooldown", { failedAt: Date.now() });
    }
    return response;
  }

  async function fetchRow(repo) {
    const url = `https://api.github.com/repos/niljub/${repo}`;
    const response = await request(url);
    if (response?.status === 404) return { checked: Date.now(), missing: true };
    if (response?.status !== 200) return null;

    const meta = await response.json();
    const data = {
      pushed: meta?.pushed_at,
      stars: meta?.stargazers_count,
      archived: meta?.archived,
    };
    if (!validMetadata(data)) return null;

    const history = await request(`${url}/commits?per_page=${commitLimit}`);
    if (history?.status !== 200) return null;
    const commits = await history.json();
    data.commits = Array.isArray(commits)
      ? commits.map((item) => item?.commit?.committer?.date)
      : null;
    return validCommits(data.commits) ? { checked: Date.now(), data } : null;
  }

  async function getRow(repo) {
    const cached = readCache(repo);
    if (cached?.missing === true) return cached;
    if (validMetadata(cached?.data) && validCommits(cached.data.commits)) return cached;
    if (cached?.failedAt || coolingDown) return null;

    let result;
    try {
      result = await fetchRow(repo);
    } catch {
      // A malformed response uses the dated snapshot.
    }
    writeCache(repo, result ?? { failedAt: Date.now() });
    return result;
  }

  function getMonth(value) {
    const utc = new Date(value);
    return utc.getUTCFullYear() * 12 + utc.getUTCMonth();
  }

  function dateFromMonth(month) {
    return new Date(Date.UTC(Math.floor(month / 12), month % 12, 1));
  }

  function getActivity(row, result) {
    const end = getMonth(result ? result.checked : snapshotDate);
    let start = end - monthCount + 1;
    const counts = new Map();
    if (result) {
      const months = result.data.commits.map(getMonth);
      if (months.length === commitLimit) {
        start = Math.max(start, Math.min(...months));
      }
      for (const month of months) {
        if (month >= start && month <= end) {
          counts.set(month, (counts.get(month) ?? 0) + 1);
        }
      }
    } else {
      for (const entry of row.querySelector(".sparkline").dataset.counts.split(" ")) {
        const [date, count] = entry.split(":");
        counts.set(getMonth(date), Number(count));
      }
    }
    return { start, end, counts };
  }

  function renderActivity(row, activity, start, end, peak) {
    const chart = row.querySelector(".sparkline");
    const blocks = "▁▂▃▄▅▆▇█";
    let glyphs = "";
    const labels = [];
    const first = Math.max(start, activity.start);
    const last = Math.min(end, activity.end);

    for (let month = start; month <= end; month++) {
      if (month < first || month > last) {
        glyphs += "-";
        continue;
      }
      const count = activity.counts.get(month);
      if (!count) {
        glyphs += ".";
        continue;
      }
      glyphs += blocks[Math.ceil(count * blocks.length / peak) - 1];
      labels.push(`${monthFormat.format(dateFromMonth(month))}: ${count}`);
    }

    chart.firstElementChild.replaceChildren(...glyphs.split(/([▁-█]+)/).map((part, index) => {
      if (index % 2 === 0) return part;
      const blockRun = document.createElementNS(chart.namespaceURI, "tspan");
      blockRun.textContent = part;
      return blockRun;
    }));
    const hasCoverage = first <= last;
    const range = `${monthFormat.format(dateFromMonth(start))} to ${monthFormat.format(dateFromMonth(end))}`;
    const coverage = !hasCoverage ? " No coverage in this range."
      : first !== start || last !== end
        ? ` Coverage: ${monthFormat.format(dateFromMonth(first))} to ${monthFormat.format(dateFromMonth(last))}.`
        : "";
    const counts = labels.length ? ` ${labels.join(", ")}. No commits shown in other covered months.` : " No commits shown.";
    chart.setAttribute("aria-label", `${range}.${coverage}${counts}`);

    const dates = row.querySelectorAll(".chart-range time");
    dates[0].dateTime = dates[0].textContent = dateFromMonth(start).toISOString().slice(0, 7);
    dates[1].dateTime = dates[1].textContent = dateFromMonth(end).toISOString().slice(0, 7);
  }

  function updateDataDate(checks) {
    if (!checks.length) return;
    checkedDate.dateTime = new Date(Math.min(...checks.map((result) => result.checked))).toISOString();
    checkedDate.textContent = checkedDate.dateTime.slice(0, 10);
    dataDate.querySelector(".source").textContent = "GitHub checked on";
    if (checks.length < publicRowCount || checks.some((result) => result.missing)) {
      dataDate.querySelector(".data-note").textContent = ` (some rows from the snapshot of ${snapshotDate})`;
    }
  }

  function renderRow(row, result) {
    if (!result) return;
    let state = "unknown";
    if (!result.missing) {
      const { data, checked } = result;
      const recent = checked - Date.parse(data.pushed) <= 90 * day;
      state = data.archived ? "archived" : recent ? "active" : "idle";
      const pushed = row.querySelector(".pushed");
      pushed.dateTime = data.pushed;
      pushed.textContent = data.pushed.slice(0, 10);
      row.querySelector(".stars").textContent = data.stars;
    }
    row.dataset.status = state;
    const tag = row.querySelector(".status-tag");
    tag.textContent = statusTags[state] ?? "";
    tag.hidden = !tag.textContent;
  }

  async function refresh() {
    const results = [];
    // Queue requests so a rate-limit response can stop the rest.
    for (const row of rows) results.push(row.dataset.repo ? await getRow(row.dataset.repo) : null);
    rows.forEach((row, index) => renderRow(row, results[index]));

    updateDataDate(results.filter(Boolean));
    const activityChecks = results.filter((result) => result?.data);
    if (!activityChecks.length) return;

    const end = getMonth(Math.max(...activityChecks.map((result) => result.checked)));
    const start = end - monthCount + 1;
    const charts = rows.map((row, index) => getActivity(row, results[index]?.data ? results[index] : null));
    const peak = Math.max(1, ...charts.flatMap(({ counts }) =>
      [...counts].filter(([month]) => month >= start && month <= end).map(([, count]) => count)));
    rows.forEach((row, index) => renderActivity(row, charts[index], start, end, peak));
  }

  refresh().catch(() => {
    // Keep the page usable if refresh is unavailable.
  });
})();
