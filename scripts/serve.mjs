import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const publicFiles = new Set([
  "index.html",
  "projects.html",
  "yearly-favorites.html",
  "experience.html",
  "contact.html",
  "personal-music-library.html",
  "spotify-playlist-migrator.html",
  "soundcloud-likes-downloader.html",
  "artist-set-explorer.html",
  "styles.css",
  "app.js",
]);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};
const server = createServer(async (req, res) => {
  try {
    if (!["GET", "HEAD"].includes(req.method)) {
      res.writeHead(405, { Allow: "GET, HEAD" });
      return res.end();
    }
    const pathname = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    );
    if (pathname === "/ratings") {
      res.writeHead(308, { Location: "/ratings/" });
      return res.end();
    }
    const relative =
      pathname === "/" || pathname === "/ratings/"
        ? pathname.slice(1) + "index.html"
        : pathname.slice(1);
    const path = resolve(root, relative);
    const permitted =
      publicFiles.has(relative) ||
      /^(assets|lib)\//.test(relative) ||
      /^ratings\/[a-z0-9-]+\.html$/.test(relative);
    const hasHiddenOrParentSegment = relative
      .split(/[\\/]/)
      .some((segment) => segment.startsWith("."));
    if (
      !permitted ||
      hasHiddenOrParentSegment ||
      !path.startsWith(root.endsWith(sep) ? root : root + sep)
    ) {
      res.writeHead(404);
      return res.end("Not found");
    }
    const body = await readFile(path);
    res.writeHead(200, {
      "Content-Type": types[extname(path)] || "application/octet-stream",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
});
server.listen(Number(process.env.PORT || 8000), "127.0.0.1", () =>
  console.log(`Local: http://127.0.0.1:${server.address().port}`),
);
