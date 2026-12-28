import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin, type ViteDevServer } from 'vite';
import solid from 'vite-plugin-solid';

const savedTour = process.env.PULLSTORY_TOUR;

async function readTour(server: ViteDevServer): Promise<string> {
  if (savedTour) return readFile(savedTour, 'utf8');
  const { SAMPLE } = await server.ssrLoadModule('/sample-tour.ts');
  return JSON.stringify(SAMPLE);
}

const tourForDevelopment = (): Plugin => ({
  name: 'tour-for-development',
  configureServer(server) {
    server.middlewares.use('/api/review', (_request, response) => {
      response.statusCode = 501;
      response.end('The development page does not post to GitHub.');
    });
    server.middlewares.use('/api/list', (_request, response) => {
      response.end('null');
    });
    server.middlewares.use('/api/tour', (_request, response, next) => {
      readTour(server)
        .then((tour) => {
          response.setHeader('Content-Type', 'application/json');
          response.end(tour);
        })
        .catch(next);
    });
  },
});

export default defineConfig({
  root: fileURLToPath(new URL('./page', import.meta.url)),
  base: './',
  server: { host: '127.0.0.1' },
  build: {
    outDir: '../dist/page',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1000,
    license: { fileName: 'third-party-licenses.md' },
  },
  plugins: [solid(), tourForDevelopment()],
});
