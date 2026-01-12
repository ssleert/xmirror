import router from "./utils/router.ts";
import { serveDir } from "@std/http/file-server";
import events from "./routes/api/events.ts";

export default router({
  "/api/events": events,
  "*": (req) => serveDir(req, {
    fsRoot: "dist",
    showIndex: true,
  }),
});

