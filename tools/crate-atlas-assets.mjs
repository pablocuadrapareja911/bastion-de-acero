import crateData from '../src/five-crates-sprites.mjs';

const request = './five-crates-sprites.mjs?atlas-urls';
const virtual = '\0bastion-crate-atlas-urls';
const devPath = '/__bastion_crate_atlases/';

// Keep the existing authored data as the source of truth. The game receives
// only Vite's asset URLs for the large WebPs, not their base64 strings.
export function crateAtlasAssets() {
  let dev = false;
  const inline = {};
  const assets = new Map();
  for (const [id, data] of Object.entries(crateData)) {
    const bytes = Buffer.from(data.slice('data:image/webp;base64,'.length), 'base64');
    if (bytes.length < 4096) inline[id] = data;
    else assets.set(id, bytes);
  }
  return {
    name: 'bastion-crate-atlases',
    enforce: 'pre',
    configResolved(config) { dev = config.command === 'serve'; },
    resolveId(id) { if (id === request) return virtual; },
    configureServer(server) {
      server.middlewares.use(devPath, (req, res, next) => {
        const match = /^\/([a-z]+)\.webp(?:\?.*)?$/.exec(req.url);
        const bytes = match && assets.get(match[1]);
        if (!bytes) return next();
        res.setHeader('Content-Type', 'image/webp');
        res.end(bytes);
      });
    },
    load(id) {
      if (id !== virtual) return;
      const urls = Object.entries(inline).map(([name, data]) => `${JSON.stringify(name)}:${JSON.stringify(data)}`);
      for (const [name, source] of assets) {
        const expression = dev ? JSON.stringify(`${devPath}${name}.webp`) :
          `import.meta.ROLLUP_FILE_URL_${this.emitFile({type: 'asset', name: `${name}.webp`, source})}`;
        urls.push(`${JSON.stringify(name)}:${expression}`);
      }
      return `export default {${urls.join(',')}};`;
    },
  };
}
