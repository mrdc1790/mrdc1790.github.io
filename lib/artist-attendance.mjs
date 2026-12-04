export function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false, closed = false;
  text = text.replace(/^\uFEFF/, "");
  function finishField() {
    row.push(field);
    field = "";
    closed = false;
  }
  function finishRow() {
    finishField();
    if (row.some((value) => value.trim())) rows.push(row);
    row = [];
  }
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
        closed = true;
      } else field += c;
    } else if (c === ",") finishField();
    else if (c === "\r" || c === "\n") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      finishRow();
    } else if (c === '"' && !field && !closed) quoted = true;
    else if (c === '"' || closed) throw new Error("Unexpected text after a CSV quote.");
    else field += c;
  }
  if (quoted) throw new Error("A quoted CSV field is incomplete.");
  finishRow();
  return rows;
}

const key = (text) => text.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const cell = (row, index) => row[index]?.trim() ?? "";

function columns(text, labels) {
  const [header, ...rows] = parseCsv(text);
  if (!header) throw new Error("The CSV is empty.");
  const names = header.map(key);
  const indices = Object.fromEntries(labels.map(([name, choices, required]) => {
    const accepted = choices.map(key);
    const matches = names.flatMap((value, index) => accepted.includes(value) ? [index] : []);
    if (matches.length > 1) throw new Error("The CSV has ambiguous columns for " + name + ".");
    if (required && !matches.length) throw new Error("Missing CSV column: " + choices[0] + ".");
    return [name, matches[0] ?? -1];
  }));
  return { rows, indices };
}

function date(value) {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
  if (!iso && !us) return null;
  const [year, month, day] = iso ? iso.slice(1) : [us[3], us[1], us[2]];
  const normalized = [year, month.padStart(2, "0"), day.padStart(2, "0")].join("-");
  const parsed = new Date(normalized + "T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === normalized
    ? normalized : null;
}

function safeLink(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export function importAttendance(rankCsv, setCsv, aliasCsv = "") {
  const rankings = columns(rankCsv, [
    ["name", ["Artist Name", "Artist"], true],
    ["score", ["TOTAL", "Total Score", "Weighted score / 10"], true],
    ["genre", ["Genre"], false],
  ]);
  const log = columns(setCsv, [
    ["date", ["Date", "Set date"], true],
    ["billing", ["Artist(s)", "Artist", "Billed as"], true],
    ["event", ["Event"], false],
    ["link", ["Source set URL", "Set URL"], false],
  ]);
  const aliases = new Map();
  if (aliasCsv.trim()) {
    const alias = columns(aliasCsv, [
      ["from", ["Logged as"], true], ["to", ["Count as"], true],
    ]);
    for (const row of alias.rows) {
      const logged = key(cell(row, alias.indices.from));
      const canonical = cell(row, alias.indices.to);
      if (!logged || !key(canonical)) continue;
      if (aliases.has(logged) && key(aliases.get(logged)) !== key(canonical)) {
        throw new Error("An alias maps to two different artists. Review the alias CSV.");
      }
      aliases.set(logged, canonical);
    }
  }

  let unscored = 0, skippedSets = 0;
  const artists = new Map();
  for (const row of rankings.rows) {
    const name = cell(row, rankings.indices.name);
    const id = key(name);
    if (!id) continue;
    if (artists.has(id)) throw new Error("Two ranking rows share the same artist key: " + name + ".");
    const raw = cell(row, rankings.indices.score);
    const numeric = Number(raw);
    const score = Number.isFinite(numeric) && numeric > 0 && numeric <= 10 ? numeric : null;
    if (score === null) unscored++;
    artists.set(id, { id, name, score, genre: cell(row, rankings.indices.genre) });
  }

  const sets = [];
  for (const [index, row] of log.rows.entries()) {
    const day = date(cell(row, log.indices.date));
    const billing = cell(row, log.indices.billing);
    const credits = new Map();
    for (const name of billing.split(/\s+(?:b\s*2\s*b|back[- ]to[- ]back)\s+/i)) {
      const corrected = aliases.get(key(name)) ?? name;
      if (key(corrected)) credits.set(key(corrected), corrected);
    }
    if (!day || !credits.size) {
      skippedSets++;
      continue;
    }
    sets.push({
      id: index + 1, day, billing, credits,
      event: cell(row, log.indices.event),
      url: safeLink(cell(row, log.indices.link)),
    });
  }
  return { artists, sets, unscored, skippedSets };
}

export function attendanceView(data, filters = {}) {
  const counted = data.sets.filter((set) => !filters.year || set.day.startsWith(filters.year + "-"));
  const byArtist = new Map();
  for (const set of counted) {
    for (const id of set.credits.keys()) {
      if (!byArtist.has(id)) byArtist.set(id, []);
      byArtist.get(id).push(set);
    }
  }
  const query = key(filters.search ?? "");
  const ranked = [...data.artists.values()].map((artist) => ({
    ...artist,
    sets: (byArtist.get(artist.id) ?? []).sort((a, b) => b.day.localeCompare(a.day) || a.id - b.id),
  }));
  return {
    totalSets: counted.length,
    uniqueArtists: byArtist.size,
    rankedSeen: ranked.filter((artist) => artist.sets.length).length,
    rows: ranked
      .filter((artist) => (!query || key(artist.name + artist.genre).includes(query))
        && (!filters.minimum || (artist.score ?? 0) >= filters.minimum)
        && (filters.attendance === "seen" ? artist.sets.length > 0
          : filters.attendance === "unseen" ? artist.sets.length === 0 : true))
      .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.name.localeCompare(b.name)),
  };
}
