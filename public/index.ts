/// <reference lib="dom" />
/// <reference types="@types/webrtc" />

import "webrtc-adapter";

class App {
  connConfig: RTCConfiguration = {
    iceServers: [
      { urls: "stun:stun.stunprotocol.org:3478" },
      { urls: "stun:stun.l.google.com:19302" },
      {
        urls: "turn:coturnonme.zapto.org",
        credential: "swagonme",
        username: "cantstopmyswag",
      },
    ]
  };

  constraints = {
    video: true,
    audio: true,
  };

  uuid: string;

  localVideo: HTMLVideoElement;
  remoteVideo: HTMLVideoElement;
  socket: WebSocket;

  localStream?: MediaStream;
  peerConn?: RTCPeerConnection;

  constructor() {
    this.check();
    this.uuid = crypto.randomUUID();

    this.localVideo = document.getElementById("localVideo") as HTMLVideoElement;
    this.remoteVideo = document.getElementById(
      "remoteVideo",
    ) as HTMLVideoElement;

    this.socket = this.connectSocket();
  }

  async main() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia(
        this.constraints,
      );

      this.localStream = stream;
      this.localVideo.srcObject = stream;
    } catch (error) {
      this.errorDialog(error);
    }
  }

  async start(caller: boolean) {
    try {
      this.peerConn = new RTCPeerConnection(this.connConfig);
      this.peerConn.onicecandidate = (e) => this.onIceCandidate(e);
      this.peerConn.ontrack = (e) => this.onTrack(e);

      if (!this.localStream) {
        this.errorDialog(new Error("this.localStream empty"));
        return;
      }
      for (const track of this.localStream.getTracks()) {
        this.peerConn.addTrack(track, this.localStream);
      }

      if (caller) {
        const session = await this.peerConn.createOffer();
        await this.sendSessionDescription(session);
      }
    } catch (error) {
      this.errorDialog(error);
    }
  }

  async sendSessionDescription(sessionDescription: RTCSessionDescriptionInit) {
    if (!this.peerConn) {
      this.errorDialog(new Error("this.peerConn empty"));
      return;
    }

    await this.peerConn.setLocalDescription(sessionDescription);
    this.socket.send(JSON.stringify({
      sdp: this.peerConn.localDescription,
      uuid: this.uuid,
    }));
  }

  onIceCandidate(event: RTCPeerConnectionIceEvent) {
    if (event.candidate === null) {
      this.errorDialog(new Error("event.candidate === null"));
      return;
    }

    this.socket.send(JSON.stringify({
      ice: event.candidate,
      uuid: this.uuid,
    }));
  }

  onTrack(event: RTCTrackEvent) {
    this.remoteVideo.srcObject = event.streams[0];
  }

  connectSocket() {
    const socket = new WebSocket(
      `wss://${globalThis.window.location.hostname}/api/events`,
    );
    socket.onmessage = (e) => this.onMessage(e);

    return socket;
  }

  async onMessage(event: MessageEvent) {
    try {
      if (!this.peerConn) {
        await this.start(false);
      }
      console.log(`event.data = ${event.data}`);

      if (!this.peerConn) {
        this.errorDialog(new Error("this.peerConn empty"));
        return;
      }

      const data: {
        uuid: string;
        sdp?: RTCSessionDescriptionInit;
        ice?: RTCIceCandidateInit;
      } = JSON.parse(event.data);

      if (this.uuid == data.uuid) {
        return;
      }

      if (data.sdp) {
        await this.peerConn.setRemoteDescription(
          new RTCSessionDescription(data.sdp),
        );
        if (data.sdp.type !== "offer") {
          return;
        }

        const answer = await this.peerConn.createAnswer();
        this.sendSessionDescription(answer);
        return;
      }
      if (data.ice) {
        this.peerConn.addIceCandidate(new RTCIceCandidate(data.ice));
      }
    } catch (error) {
      this.errorDialog(error);
    }
  }

  check() {
    if (!navigator.mediaDevices.getUserMedia) {
      alert("Your browser does not support getUserMedia API");
    }
  }

  errorDialog(error: unknown) {
    alert(error);
    console.error(error);
  }
}

let app = null as unknown as App;
(globalThis as unknown as { main: typeof app.main }).main = () => {
  app = new App();
  return app.main();
};

(globalThis as unknown as { start: typeof app.start }).start = (caller) => {
  return app.start(caller);
};
