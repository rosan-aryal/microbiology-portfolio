/** Serves the built site the way a static host does: npm start, or node scripts/serve.mts <folder> <port> */
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";

const root = resolve(process.argv[2] ?? "out");
const port = Number(process.argv[3] ?? process.env.PORT ?? 3000);
const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf",
};

if (!existsSync(join(root, "index.html"))) {
  console.error(`There is no built site in ${root}. Run npm run build first.`);
  process.exit(1);
}

const isFile = (path: string) => existsSync(path) && statSync(path).isFile();

createServer((request, response) => {
  let path = "/";
  try {
    path = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
  } catch {
    // A broken address is a wrong address: it gets the 404 page below.
    path = "/404";
  }
  const wanted = resolve(join(root, path));
  const inside = wanted === root || wanted.startsWith(root + sep);
  const found = inside && [wanted, `${wanted}.html`, join(wanted, "index.html")].find(isFile);
  const file = found || join(root, "404.html");
  response.writeHead(found ? 200 : 404, {
    "content-type": types[extname(file)] ?? "application/octet-stream",
  });
  createReadStream(file).pipe(response);
}).listen(port, () => console.log(`Open http://localhost:${port}`));
