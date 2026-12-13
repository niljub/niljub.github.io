(() => {
  const rows = [...document.querySelectorAll(".service[data-repo]")];
  const summary = document.querySelector(".summary");
  const snapshotDate = summary.querySelector(".checked").dateTime;
  const monthCount = 48;
  const commitLimit = 100;
  const day = 24 * 60 * 60 * 1000;
  const ttl = 15 * 60 * 1000;
  const states = {
    active: ["●", "Operational (active)"],
    idle: ["○", "Operational (idle)"],
    archived: ["■", "Archived"],
    unknown: ["?", "Unknown"],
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
      for (const entry of row.querySelector(".bars").dataset.counts.split(" ")) {
        const [date, count] = entry.split(":");
        counts.set(getMonth(date), Number(count));
      }
    }
    return { start, end, counts };
  }

  function renderActivity(row, activity, start, end, peak) {
    const chart = row.querySelector(".bars");
    const path = [];
    const labels = [];
    let total = 0;
    const first = Math.max(start, activity.start);
    const last = Math.min(end, activity.end);

    for (let month = first; month <= last; month++) {
      const count = activity.counts.get(month);
      if (!count) continue;
      const x = (month - start) * 10 + 5;
      const top = 35 - Math.max(3, 34 * count / peak);
      path.push(`M${x} 35V${Number(top.toFixed(2))}`);
      labels.push(`${monthFormat.format(dateFromMonth(month))}: ${count}`);
      total += count;
    }

    chart.querySelector(".chart-columns").setAttribute("d", path.join(" "));
    const hasCoverage = first <= last;
    const left = (first - start) * 10;
    const right = (last - start + 1) * 10;
    chart.querySelector(".chart-baseline").setAttribute("d", hasCoverage ? `M${left} 35H${right}` : "");
    const unchecked = [];
    if (!hasCoverage) {
      unchecked.push("M0 35H480");
    } else {
      if (first > start) unchecked.push(`M0 35H${left}`);
      if (last < end) unchecked.push(`M${right} 35H480`);
    }
    chart.querySelector(".chart-unchecked").setAttribute("d", unchecked.join(" "));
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
    row.querySelector(".commit-total").textContent = `${total} ${total === 1 ? "commit" : "commits"} shown`;
  }

  function setSource(element, label, date) {
    const time = element.querySelector(".checked");
    time.dateTime = date;
    time.textContent = date.slice(0, 10);
    element.querySelector(".source").textContent = label;
  }

  function updateSummary(live) {
    const statuses = rows.map((row) => row.dataset.status);
    const operational = statuses.filter((status) => status === "active" || status === "idle").length;
    let status;
    let icon;
    let title;
    if (operational === rows.length) {
      status = "active";
      icon = "✓";
      title = "All systems operational";
    } else if (statuses.includes("unknown")) {
      status = "unknown";
      [icon] = states.unknown;
      title = "Some service statuses unknown";
    } else {
      status = "archived";
      [icon] = states.archived;
      title = "Archived services";
    }
    summary.dataset.status = status;
    summary.querySelector(".summary-icon").textContent = icon;
    summary.querySelector(".summary-title").textContent = title;
    summary.querySelector(".summary-count").textContent = `${operational} / ${rows.length} services operational`;
    if (live.length === rows.length) {
      setSource(summary, "GitHub as of", new Date(Math.min(...live.map((result) => result.checked))).toISOString());
    } else if (live.length) {
      setSource(summary, "Mixed · snapshot as of", snapshotDate);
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
      setSource(row, "GitHub as of", new Date(checked).toISOString());
    }
    const [icon, label] = states[state];
    row.dataset.status = state;
    row.querySelector(".state-icon").textContent = icon;
    row.querySelector(".state-label").textContent = label;
  }

  async function refresh() {
    const results = [];
    // Queue requests so a rate-limit response can stop the rest.
    for (const row of rows) results.push(await getRow(row.dataset.repo));
    rows.forEach((row, index) => renderRow(row, results[index]));

    updateSummary(results.filter(Boolean));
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
