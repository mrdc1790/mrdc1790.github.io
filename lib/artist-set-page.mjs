import { attendanceView, importAttendance } from "./artist-attendance.mjs";

const sampleRanks = `Artist Name,TOTAL,Genre
Night Prism,9.6,Downtempo bass
Signal Current,9.1,Experimental bass
Mica Bloom,8.8,UK garage
Copper Arc,8.5,Progressive house
Velvet Transit,8.2,Ambient
Lunar Static,7.8,Breaks`;

const sampleSets = `Date,Artist(s),Event
2025-03-08,Signal Current,North Pier
2025-03-08,Signal Current,Late Room
2025-08-15,Signal Current b2b Nite Prism,Harbor Weekend
2025-08-16,Mica Bloom,Harbor Weekend
2026-02-28,Night Prism,The Glasshouse
2026-06-06,Copper Arc,Summer Circuit
2026-10-24,Night Prism b2b Ember Grid,Warehouse Night`;
const sampleAliases = "Logged as,Count as\nNite Prism,Night Prism";

const byId = (id) => document.getElementById(id);
const form = byId("uploads");
const view = byId("filters");
const year = byId("set-year");
const results = byId("artists");
const detail = byId("set-detail");
const status = byId("status");
let data, selected;

function element(tag, value, className = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = value;
  return node;
}

function setData(value, label) {
  data = value;
  view.reset();
  year.replaceChildren(new Option("All years", ""));
  for (const item of [...new Set(data.sets.map((set) => set.day.slice(0, 4)))].sort().reverse()) {
    year.add(new Option(item, item));
  }
  selected = "";
  status.textContent = label + " · " + data.artists.size + " artists loaded"
    + (data.skippedSets ? " · " + data.skippedSets + " set rows skipped for missing or invalid dates or billing" : "")
    + (data.unscored ? " · " + data.unscored + " artists without a usable score" : "");
  status.classList.remove("att-error");
  render();
}

function showDetails(artist) {
  detail.replaceChildren();
  if (!artist) {
    detail.append(element("p", "Choose an artist to inspect their set history."));
    return;
  }
  detail.append(element("h2", artist.name), element("p", artist.genre || "Genre unavailable", "muted"));
  if (!artist.sets.length) {
    detail.append(element("p", "No logged sets for this artist in the selected years."));
    return;
  }
  const list = element("ol", "", "att-history");
  const format = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
  for (const set of artist.sets) {
    const row = element("li", "");
    const time = element("time", format.format(new Date(set.day + "T00:00:00Z")));
    time.dateTime = set.day;
    row.append(time, element("strong", set.event || set.billing));
    if (set.event) row.append(element("span", set.billing, "muted"));
    if (set.url) {
      const link = element("a", "Open source row", "att-link");
      link.href = set.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      row.append(link);
    }
    list.append(row);
  }
  detail.append(list);
}

function render() {
  const formData = new FormData(view);
  const output = attendanceView(data, {
    year: formData.get("year"),
    search: formData.get("search"),
    minimum: Number(formData.get("minimum")),
    attendance: formData.get("attendance"),
  });
  byId("sets-count").textContent = output.totalSets;
  byId("artist-count").textContent = output.uniqueArtists;
  byId("ranked-count").textContent = output.rankedSeen;
  byId("result-count").textContent = output.rows.length + (output.rows.length === 1 ? " ranked artist" : " ranked artists");
  selected = output.rows.some((artist) => artist.id === selected) ? selected : output.rows[0]?.id;
  results.replaceChildren();
  for (const artist of output.rows) {
    const tr = element("tr", "");
    const name = element("th", "");
    name.scope = "row";
    const button = element("button", artist.name, "att-artist");
    button.type = "button";
    button.setAttribute("aria-pressed", String(selected === artist.id));
    button.addEventListener("click", () => {
      selected = artist.id;
      for (const other of results.querySelectorAll("button")) other.setAttribute("aria-pressed", String(other === button));
      showDetails(artist);
    });
    name.append(button);
    if (artist.genre) name.append(element("small", artist.genre, "muted"));
    tr.append(name, element("td", artist.score === null ? "—" : artist.score.toFixed(2)),
      element("td", String(artist.sets.length)));
    results.append(tr);
  }
  if (!output.rows.length) {
    const tr = element("tr", "");
    const empty = element("td", "No artists match these filters.");
    empty.colSpan = 3;
    tr.append(empty);
    results.append(tr);
  }
  showDetails(output.rows.find((artist) => artist.id === selected));
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const input = byId("import-files");
  input.disabled = true;
  try {
    const [rank, sets, alias] = ["ranking-file", "sets-file", "alias-file"].map((id) => byId(id).files[0]);
    const [rankingText, setsText, aliasText] = await Promise.all([rank.text(), sets.text(), alias?.text() ?? ""]);
    setData(importAttendance(rankingText, setsText, aliasText), "Local CSV files");
  } catch (error) {
    status.textContent = error.message;
    status.classList.add("att-error");
  } finally {
    input.disabled = false;
  }
});
view.addEventListener("input", render);
view.addEventListener("submit", (event) => event.preventDefault());
byId("reset-demo").addEventListener("click", () => {
  form.reset();
  setData(importAttendance(sampleRanks, sampleSets, sampleAliases), "Sample data");
});
setData(importAttendance(sampleRanks, sampleSets, sampleAliases), "Sample data");
