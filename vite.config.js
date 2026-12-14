import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function collectHtmlInputs() {
  const inputs = {
    main: path.resolve(__dirname, 'index.html'),
    shop: path.resolve(__dirname, 'shop/index.html'),
    cart: path.resolve(__dirname, 'cart/index.html'),
    checkout: path.resolve(__dirname, 'checkout/index.html'),
    confirmation: path.resolve(__dirname, 'checkout/confirmation/index.html'),
    wishlist: path.resolve(__dirname, 'wishlist/index.html'),
    sizeGuide: path.resolve(__dirname, 'size-guide/index.html'),
    shippingReturns: path.resolve(__dirname, 'shipping-returns/index.html'),
    about: path.resolve(__dirname, 'about/index.html'),
    contact: path.resolve(__dirname, 'contact/index.html'),
    notFound: path.resolve(__dirname, '404.html')
  };

  for (const [folder, prefix] of [
    ['collections', 'collection'],
    ['products', 'product']
  ]) {
    const dir = path.resolve(__dirname, folder);
    if (fs.existsSync(dir)) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          const htmlPath = path.join(dir, entry.name, 'index.html');
          if (fs.existsSync(htmlPath)) {
            inputs[`${prefix}_${entry.name}`] = htmlPath;
          }
        }
      }
    }
  }
  return inputs;
}

function mpaTrailingSlashPlugin() {
  return {
    name: 'lot-nine-mpa-routing',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawUrl = (req.url || '/').split('?')[0];
        if (rawUrl.includes('.') || rawUrl.startsWith('/@') || rawUrl.startsWith('/src/') || rawUrl.startsWith('/node_modules/')) {
          return next();
        }
        const rel = rawUrl.replace(/^\/+|\/+$/g, '');
        if (!rel) return next();
        const candidate = path.resolve(__dirname, rel, 'index.html');
        if (fs.existsSync(candidate)) {
          if (!rawUrl.endsWith('/')) {
            const qs = (req.url || '').includes('?') ? '?' + req.url.split('?')[1] : '';
            res.writeHead(302, { Location: `${rawUrl}/${qs}` });
            res.end();
            return;
          }
          req.url = `/${rel}/index.html`;
          return next();
        }
        req.url = '/404.html';
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawUrl = (req.url || '/').split('?')[0];
        if (rawUrl.includes('.')) {
          return next();
        }
        const rel = rawUrl.replace(/^\/+|\/+$/g, '');
        if (!rel) return next();
        const distCandidate = path.resolve(__dirname, 'dist', rel, 'index.html');
        if (fs.existsSync(distCandidate)) {
          req.url = `/${rel}/index.html`;
          return next();
        }
        req.url = '/404.html';
        res.statusCode = 404;
        next();
      });
    }
  };
}

export default defineConfig({
  plugins: [mpaTrailingSlashPlugin()],
  server: {
    host: true
  },
  build: {
    rollupOptions: {
      input: collectHtmlInputs()
    }
  }
});
