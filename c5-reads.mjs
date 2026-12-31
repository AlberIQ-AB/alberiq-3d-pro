// Called after the panel's identity and origin checks. No machine commands here.
const assets = new Map([
  ['/app.js', ['c5-app.js', 'text/javascript']],
  ['/app.css', ['c5-app.css', 'text/css']],
  ['/sw.js', ['c5-sw.js', 'text/javascript']],
  ['/manifest.webmanifest', ['c5.webmanifest', 'application/manifest+json']],
  ['/icon.svg', ['creator5.svg', 'image/svg+xml']]
]);

function asset(path, file, respond) {
  const [name, type] = assets.get(path);
  const bytes = name === 'c5-app.js'
    ? Buffer.concat([file('c5-display.js'), Buffer.from('\n'), file(name)])
    : file(name);
  return respond(bytes, type);
}

async function media(path, panel, res, respond, api) {
  const item = /^\/catalog55\/([a-f0-9]{64})\.(png|bin)$/.exec(path);
  if (item) {
    const thumbnail = item[2] === 'png';
    if (!thumbnail && !panel) return res.writeHead(403).end();
    return respond(api.catalogFile(item[1], thumbnail), thumbnail ? 'image/png' : 'application/octet-stream');
  }
  const last = /^\/final55\/(\d{13})$/.exec(path);
  if (last) {
    const bytes = api.finalImage(last[1]);
    return bytes ? respond(bytes, 'image/jpeg') : res.writeHead(404).end();
  }
  const frame = /^\/frames\/(\d{13})\/(\d{1,3})$/.exec(path);
  if (frame) return respond(api.frame(frame[1], frame[2]), 'image/jpeg');
  const movie = /^\/movie\/(\d{13})$/.exec(path);
  if (movie) {
    const bytes = await api.video(movie[1]);
    res.setHeader('Content-Disposition', 'attachment; filename="Creator5-' + movie[1] + '.mp4"');
    return respond(bytes, 'video/mp4');
  }
  const preview = /^\/preview\/([0-9a-f]{16})$/.exec(path);
  if (preview) return respond(api.file('jobs/' + preview[1] + '.png'), 'image/png');
  return res.writeHead(403).end();
}

export async function readPanel(req, res, origin, respond, api) {
  if (req.method !== 'GET') return res.writeHead(403).end();
  const path = req.url;
  if (assets.has(path)) return asset(path, api.file, respond);
  if (path.startsWith('/plate-qr/')) return respond(await api.plateQR(path, origin), 'image/png');
  const roll = /^\/roll-qr\/([a-z0-9-]{1,48})$/.exec(path);
  if (roll) return respond(await api.qrLabel(roll[1], origin), 'image/png');

  const panel = req.headers['x-panel'] === 'tailscale';
  if (panel && path === '/lab89') return respond(api.scenarios());
  if (panel && path === '/overview') return respond(api.overview());
  return media(path, panel, res, respond, api);
}
