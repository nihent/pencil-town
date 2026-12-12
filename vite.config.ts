import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

function selfContainedHtmlPlugin(): Plugin {
  const htmlPath = path.resolve(__dirname, 'index.html');
  return {
    name: 'self-contained-html',
    resolveId(id) {
      if (id === 'three' || id.startsWith('three/')) {
        return {id, external: true};
      }
      return null;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = (req.url || '/').split('?')[0];
        if (url === '/' || url === '/index.html') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(fs.readFileSync(htmlPath, 'utf-8'));
          return;
        }
        next();
      });
    },
    closeBundle(error?: Error) {
      if (error) return;
      const distDir = path.resolve(__dirname, 'dist');
      if (fs.existsSync(distDir) && fs.existsSync(htmlPath)) {
        fs.copyFileSync(htmlPath, path.resolve(distDir, 'index.html'));
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [selfContainedHtmlPlugin()],
    build: {
      rollupOptions: {
        external: ['three', /^three\//],
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
