export function getPeerOptions() {
  const host = import.meta.env?.VITE_PEER_HOST;
  const port = import.meta.env?.VITE_PEER_PORT;
  const secure = import.meta.env?.VITE_PEER_SECURE === 'true';

  const opts = {
    debug: 1,
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    }
  };

  if (host) {
    opts.host = host;
    if (port) opts.port = Number(port);
    opts.secure = secure;
    opts.path = '/';
  }

  return opts;
}
