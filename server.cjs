const fs = require("fs"),
  http = require("http"),
  path = require("path"),
  { randomUUID } = require("crypto");
const port = Number(process.env.PORT || 4180),
  dir = process.env.DATA_DIR || path.join(__dirname, "du-lieu");
fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, "data.json");
let db = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : { versions: [], notes: [], guests: [] };
function save(next) {
  fs.writeFileSync(file + ".tmp", JSON.stringify(next));
  fs.renameSync(file + ".tmp", file);
  db = next;
}
const types = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  mp3: "audio/mpeg",
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
};
const media = /^[a-f0-9-]{36}\.(png|jpg|webp|mp3)$/;
http
  .createServer(async (req, res) => {
    const respond = (obj, status = 200) => {
      res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(obj));
    };
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    if (!["127.0.0.1:" + port, "localhost:" + port].includes(req.headers.host)) return respond({}, 403);
    try {
      let url = req.url.split("?")[0];
      if (req.method === "GET") {
        if (url === "/state") return respond(db);
        if (url === "/notes") return respond(db.notes.filter((n) => !n.hidden));
        if (url === "/config.js") {
          res.writeHead(200, { "Content-Type": "text/javascript" });
          return res.end("window.saved=" + JSON.stringify(db.versions[0]?.data || {}) + ";");
        }
        const n = url === "/" ? "index.html" : url === "/admin" ? "admin.html" : url.slice(1);
        const asset = media.test(n);
        if (!asset && !["index.html", "admin.html", "admin.js", "admin.css", "defaults.js", "hoa.png"].includes(n)) return respond({}, 404);
        const src = path.join(asset ? dir : __dirname, n);
        if (!fs.existsSync(src)) return respond({}, 404);
        res.writeHead(200, { "Content-Type": types[n.split(".").pop()] });
        fs.createReadStream(src)
          .on("error", () => res.destroy())
          .pipe(res);
        return;
      }
      if (req.method !== "POST" || req.headers.origin !== "http://" + req.headers.host) return respond({}, 403);
      const buffers = [];
      let len = 0;
      for await (const chunk of req) {
        len += chunk.length;
        if (len > (url === "/upload" ? 30000000 : 1000000)) return respond({}, 413);
        buffers.push(chunk);
      }
      const b = Buffer.concat(buffers);
      if (url === "/upload") {
        const ext =
          b[0] === 255 && b[1] === 216
            ? "jpg"
            : b.readUInt32BE(0) === 0x89504e47
              ? "png"
              : b.toString("ascii", 8, 12) === "WEBP"
                ? "webp"
                : b.toString("ascii", 0, 3) === "ID3" || (b[0] === 255 && b[1] >= 224)
                  ? "mp3"
                  : null;
        if (!ext) return respond({}, 415);
        const name = randomUUID() + "." + ext;
        fs.writeFileSync(path.join(dir, name), b);
        return respond({ name });
      }
      if (!req.headers["content-type"]?.includes("application/json")) return respond({}, 415);
      const data = JSON.parse(b),
        id = randomUUID(),
        time = new Date().toISOString();
      if (url === "/save") {
        if (
          !data.chuRe?.trim() ||
          !data.coDau?.trim() ||
          !Array.isArray(data.album) ||
          !["ngay", "ngayVuQuy", "ngayThanhHon"].every((k) => /^\d{4}-\d\d-\d\d$/.test(data[k])) ||
          !["gioLe", "gioVuQuy", "gioTiec"].every((k) => /^\d\d:\d\d$/.test(data[k]))
        )
          return respond({}, 400);
        save({ ...db, versions: [{ time, id, data }, ...db.versions] });
      } else if (url === "/note") {
        if (!data.name?.trim() || !data.wish?.trim() || data.name.length > 100 || data.wish.length > 1000) return respond({}, 400);
        save({ ...db, notes: [{ id, time, name: data.name.trim(), wish: data.wish.trim() }, ...db.notes] });
      } else if (url === "/toggle") {
        save({ ...db, notes: db.notes.map((n) => (n.id === data.id ? { ...n, hidden: !n.hidden } : n)) });
      } else if (url === "/guests" && Array.isArray(data)) {
        save({ ...db, guests: data });
      } else return respond({}, 404);
      respond({ saved: true });
    } catch {
      respond({}, 400);
    }
  })
  .listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port + "/admin"));
