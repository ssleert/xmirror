import main from "./main.ts"

Deno.serve({
  cert: Deno.readTextFileSync("./certs/cert.crt"),
  key: Deno.readTextFileSync("./certs/cert.key"),
  port: 8000,
}, main.fetch)
