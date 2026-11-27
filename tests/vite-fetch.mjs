import { IncomingMessage, OutgoingMessage } from "node:http";
import { Socket } from "node:net";
import { relative, sep } from "node:path";
import { PassThrough, Readable } from "node:stream";
import { fileURLToPath } from "node:url";

// Exercise Vite's actual static middleware without opening a listening socket.
// Fetch exposes the decoded body while retaining the HTTP response headers.
export function fetchFromVite(server, assetURL) {
  const req = new IncomingMessage(new Socket());
  const path = relative(server.config.publicDir, fileURLToPath(assetURL));
  req.url = "/" + path.split(sep).join("/");
  req.method = "GET";
  req.headers = { host: "localhost", "accept-encoding": "gzip" };

  return new Promise((resolve, reject) => {
    const res = new PassThrough();
    const meta = new OutgoingMessage();
    res.setHeader = meta.setHeader.bind(meta);
    res.getHeader = meta.getHeader.bind(meta);
    res.writeHead = (status, fields) => {
      const headers = new Headers({ ...meta.getHeaders(), ...fields });
      let body = Readable.toWeb(res);
      if (headers.get("Content-Encoding") === "gzip") {
        body = body.pipeThrough(new DecompressionStream("gzip"));
      }
      resolve(new Response(body, { status, headers }));
    };
    server.middlewares(req, res, (error) => {
      reject(error ?? new Error(`Vite did not serve ${req.url}`));
    });
  });
}
