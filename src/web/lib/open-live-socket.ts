const PING_MS = 25_000;
const RETRY_MS = 3000;

type LiveSocketHandlers = {
  /** Each text frame the server sends, pongs left out. */
  onMessage: (text: string) => void;
  /** After every (re)connection: what was missed while offline must be read again. */
  onOpen?: () => void;
};

/**
 * Keeps a WebSocket to the API open: pings so proxies keep it, reconnects after a drop or when the
 * phone wakes the app. Returns how to send on it (dropped while it is down: nothing sent here is
 * worth replaying) and how to close it for good.
 */
export function openLiveSocket(path: string, { onMessage, onOpen }: LiveSocketHandlers) {
  let socket: WebSocket | null = null;
  let ping = 0;
  let retry = 0;
  let isClosed = false;
  let hasOpened = false;

  function connect() {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";

    socket = new WebSocket(`${protocol}//${window.location.host}${path}`);

    socket.addEventListener("open", () => {
      ping = window.setInterval(() => socket?.send("ping"), PING_MS);

      // The first connection comes with fresh data already; only reconnections catch up.
      if (hasOpened) {
        onOpen?.();
      }

      hasOpened = true;
    });

    socket.addEventListener("message", (event) => {
      if (typeof event.data === "string" && event.data !== "pong") {
        onMessage(event.data);
      }
    });

    socket.addEventListener("close", () => {
      window.clearInterval(ping);

      if (!isClosed) {
        retry = window.setTimeout(connect, RETRY_MS);
      }
    });
  }

  // A phone puts the app to sleep and its socket dies silently: reconnect as it comes back.
  function onVisible() {
    if (document.visibilityState === "visible" && socket?.readyState !== WebSocket.OPEN) {
      window.clearTimeout(retry);

      socket?.close();

      connect();
    }
  }

  connect();

  document.addEventListener("visibilitychange", onVisible);

  function send(text: string) {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(text);
    }
  }

  function close() {
    isClosed = true;

    document.removeEventListener("visibilitychange", onVisible);

    window.clearInterval(ping);

    window.clearTimeout(retry);

    socket?.close();
  }

  return { send, close };
}
