import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ID = 'velas-vanesa-lt';
const ORIGIN = 'https://velas-vanesa-lt.web.app';
const OUTPUT_PATH = path.resolve(__dirname, '../public/sitemap.xml');

const fetchJson = (url) =>
  new Promise((resolve, reject) => {
    https.get(url, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        try {
          resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
        } catch (err) {
          reject(err);
        }
      });
    }).on('error', reject);
  });

const escapeXml = (s) =>
  String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

async function main() {
  const today = new Date().toISOString().slice(0, 10);
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/productos?pageSize=200`;
  const data = await fetchJson(url);
  const docs = Array.isArray(data.documents) ? data.documents : [];

  const productUrls = docs
    .filter((d) => {
      const f = d.fields || {};
      const estado = f.estado?.stringValue || 'publicado';
      const activo = f.activo?.booleanValue;
      return estado !== 'borrador' && activo !== false;
    })
    .map((d) => {
      const id = d.name.split('/').pop();
      const lastmod = (d.updateTime || today).slice(0, 10);
      return {
        loc: `${ORIGIN}/producto/${encodeURIComponent(id)}`,
        lastmod,
        changefreq: 'weekly',
        priority: '0.8'
      };
    });

  const entries = [
    { loc: `${ORIGIN}/`, lastmod: today, changefreq: 'daily', priority: '1.0' },
    ...productUrls
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries
    .map(
      (e) =>
        `  <url>\n    <loc>${escapeXml(e.loc)}</loc>\n    <lastmod>${e.lastmod}</lastmod>\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`
    )
    .join('\n')}\n</urlset>\n`;

  fs.writeFileSync(OUTPUT_PATH, xml, 'utf8');
  console.log(`✅ sitemap.xml actualizado con ${entries.length} URL(s) (${productUrls.length} productos)`);
}

main().catch((err) => {
  console.error('❌ Error generando sitemap:', err);
  process.exit(1);
});
