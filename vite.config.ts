import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

const sampleStory = (): Plugin => ({
  name: 'sample-story',
  configureServer(server) {
    server.middlewares.use('/api/story', (_request, response, next) => {
      server
        .ssrLoadModule('/sample-story.ts')
        .then(({ SAMPLE }) => {
          response.setHeader('Content-Type', 'application/json');
          response.end(JSON.stringify(SAMPLE));
        })
        .catch(next);
    });
  },
});

export default defineConfig({
  root: fileURLToPath(new URL('./page', import.meta.url)),
  server: { host: '127.0.0.1' },
  build: { outDir: '../dist/page', emptyOutDir: true },
  plugins: [sampleStory()],
});
