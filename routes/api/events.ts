const sockets: WebSocket[] = []

export default (req: Request) => {
  const { socket, response } = Deno.upgradeWebSocket(req);

  socket.onopen = () => {
    console.trace("client connected");
  };

  socket.onmessage = (event: MessageEvent) => {
    if (event.data === "ping") {
      socket.send("pong");
    }

    for (const client of sockets) {
      client.send(event.data);
    }
  };

  sockets.push(socket);

  return response;
};
