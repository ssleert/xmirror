type Handler = (r: Request) => Promise<Response>;

export default (
  routes: Record<
    string,
    Handler
  >,
) => ({
  async fetch(req: Request) {
    const h = routes[new URL(req.url).pathname];
    if (!h) {
      return await routes["*"](req);
    }
    return await h(req);
  },
});
