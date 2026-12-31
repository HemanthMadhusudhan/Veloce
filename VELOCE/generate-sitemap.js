import fs from 'fs/promises';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://gyxjytykxzivbtmymtek.supabase.co';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_NQhEUCQp7vP04rcMcO9jTA_Zd0wtfJi';
const SITE_URL = 'https://velocewear.shop';

const REMOVED_CATEGORIES = new Set(['f1', 'basketball', 'accessories']);
const REMOVED_BLOG_SLUGS = new Set([
  'top-f1-merchandise-2026',
  'f1-teamwear-guide',
  'ferrari-merch-guide',
  'red-bull-racing-apparel',
  'mercedes-f1-gear',
  'why-nba-jerseys-are-streetwear',
  'basketball-jersey-styling',
  'retro-basketball-jerseys-trend',
]);

const BRAND_RE = /\b(?:adidas|addidas|nike|puma|new\s+balance|kappa|umbro|macron|castore|joma|hummel|under\s+armour|reebok|asics|mizuno)\b/gi;

function sanitizeText(value = '') {
  return String(value || '')
    .replace(/\b(?:adidas|addidas|nike|puma|new\s+balance|kappa|umbro|macron|castore|joma|hummel|under\s+armour|reebok|asics|mizuno)\s*x\s*/gi, '')
    .replace(/\s*x\s*(?:adidas|addidas|nike|puma|new\s+balance|kappa|umbro|macron|castore|joma|hummel|under\s+armour|reebok|asics|mizuno)\b/gi, '')
    .replace(BRAND_RE, '')
    .replace(/\b1:1\s*master\s*copy\b/gi, 'Match-Grade')
    .replace(/\bmaster\s*copy\b/gi, 'Match-Grade')
    .replace(/\bfirst\s*copy\b/gi, 'Match-Grade')
    .replace(/\b100%\s*(?:authentic|authenticated|official|genuine|original)\b/gi, 'Match-Grade')
    .replace(/\b1:1\s*(?:authentic|authenticated|official|genuine|original)\b/gi, 'Match-Grade')
    .replace(/\bofficially\s+licensed\s+by\s+[^.]+\./gi, 'Designed for dedicated supporters.')
    .replace(/\bofficially\s+licensed\b/gi, 'match-grade')
    .replace(/\bofficially\s+inspired\b/gi, 'match-inspired')
    .replace(/\bclub-certified\b/gi, 'matchday-ready')
    .replace(/\bauthenticity\b/gi, 'detail')
    .replace(/\bcertified\b/gi, 'tested')
    .replace(/\breplicates?\b/gi, 'echoes')
    .replace(/\b(?:authentic|authenticated|official|officially|licensed|genuine|replica|original|copy)\b/gi, '')
    .replace(/\b1:1\b/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/^\s*[-–—·]+\s*/, '')
    .trim();
}

function escapeXml(str = '') {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function slugify(text = '') {
  return String(text || '')
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

function toAbsoluteImageUrl(src) {
  if (!src || typeof src !== 'string') return null;
  const trimmed = src.trim();
  if (!trimmed || trimmed.startsWith('data:')) return null;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    return `${SITE_URL}${trimmed}`;
  }
  return `${SITE_URL}/${trimmed}`;
}

async function loadUniformImageMap() {
  try {
    const raw = await fs.readFile('./src/lib/uniform-images.json', 'utf8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

async function loadFallbackProducts() {
  try {
    const raw = await fs.readFile('./src/lib/default-products.json', 'utf8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

async function loadValidBlogRoutes() {
  try {
    const dir = './public/blogs';
    const files = await fs.readdir(dir);
    return files
      .filter((f) => f.endsWith('.md'))
      .map((f) => f.replace(/\.md$/i, ''))
      .filter((slug) => !REMOVED_BLOG_SLUGS.has(slug.toLowerCase()))
      .map((slug) => `/blog/${slug}`);
  } catch {
    return [];
  }
}

async function loadSeoCollectionRoutes() {
  try {
    const raw = await fs.readFile('./src/lib/seo-collections.json', 'utf8');
    const cols = JSON.parse(raw);
    if (!Array.isArray(cols)) return [];
    return cols
      .map((c) => (c && c.slug ? `/teams/${String(c.slug).trim()}` : null))
      .filter(Boolean);
  } catch {
    return [];
  }
}

function renderUrlEntry({ loc, lastmod, changefreq, priority, images = [] }) {
  const safeLoc = escapeXml(loc);
  let xml = `  <url>\n`;
  xml += `    <loc>${safeLoc}</loc>\n`;
  xml += `    <xhtml:link rel="alternate" hreflang="x-default" href="${safeLoc}" />\n`;
  xml += `    <lastmod>${lastmod}</lastmod>\n`;
  xml += `    <changefreq>${changefreq}</changefreq>\n`;
  xml += `    <priority>${priority}</priority>\n`;
  for (const img of images) {
    xml += `    <image:image>\n`;
    xml += `      <image:loc>${escapeXml(img.loc)}</image:loc>\n`;
    if (img.title) xml += `      <image:title>${escapeXml(img.title)}</image:title>\n`;
    if (img.caption) xml += `      <image:caption>${escapeXml(img.caption)}</image:caption>\n`;
    xml += `    </image:image>\n`;
  }
  xml += `  </url>\n`;
  return xml;
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function generateSitemap() {
  try {
    console.log('Generating international sitemaps...');
    const todayIso = new Date().toISOString().split('T')[0];

    // 1. Pages Sitemap (only live, indexable, non-redirecting routes)
    const blogRoutes = await loadValidBlogRoutes();
    const teamRoutes = await loadSeoCollectionRoutes();
    const pageEntries = [
      {
        path: '',
        changefreq: 'daily',
        priority: '1.0',
        images: [
          {
            loc: `${SITE_URL}/og-image.jpg`,
            title: 'Veloce Wear — Buy Football Jerseys Online from ₹799',
            caption: 'Shop 26/27 club, World Cup & retro football jerseys from ₹799 at Veloce Wear.',
          },
        ],
      },
      { path: '/shop', changefreq: 'daily', priority: '0.95' },
      { path: '/shop/football', changefreq: 'daily', priority: '0.95' },
      { path: '/shop/worldcup', changefreq: 'daily', priority: '0.9' },
      { path: '/shop/retro', changefreq: 'weekly', priority: '0.9' },
      { path: '/under-799', changefreq: 'daily', priority: '0.9' },
      { path: '/under-899', changefreq: 'daily', priority: '0.9' },
      { path: '/under-1399', changefreq: 'daily', priority: '0.85' },
      { path: '/teams', changefreq: 'weekly', priority: '0.9' },
      ...teamRoutes.map((p) => ({ path: p, changefreq: 'daily', priority: '0.85' })),
      { path: '/new-kits', changefreq: 'daily', priority: '0.9' },
      { path: '/player-version', changefreq: 'daily', priority: '0.9' },
      { path: '/customised', changefreq: 'weekly', priority: '0.85' },
      { path: '/mystery-box', changefreq: 'weekly', priority: '0.85' },
      { path: '/track-order', changefreq: 'monthly', priority: '0.6' },
      { path: '/shop/cricket', changefreq: 'weekly', priority: '0.8' },
      { path: '/blog', changefreq: 'weekly', priority: '0.7' },
      ...blogRoutes.map((p) => ({ path: p, changefreq: 'monthly', priority: '0.65' })),
      // Verified /info/$page routes matching info.$page.tsx PAGES keys
      { path: '/info/about', changefreq: 'monthly', priority: '0.5' },
      { path: '/info/journal', changefreq: 'weekly', priority: '0.6' },
      { path: '/info/sustainability', changefreq: 'monthly', priority: '0.4' },
      { path: '/info/careers', changefreq: 'monthly', priority: '0.4' },
      { path: '/info/contact', changefreq: 'monthly', priority: '0.5' },
      { path: '/info/shipping', changefreq: 'monthly', priority: '0.6' },
      { path: '/info/returns', changefreq: 'monthly', priority: '0.6' },
      { path: '/info/faq', changefreq: 'monthly', priority: '0.6' },
      { path: '/info/privacy-policy', changefreq: 'yearly', priority: '0.3' },
      { path: '/info/terms-and-conditions', changefreq: 'yearly', priority: '0.3' },
      { path: '/info/cookies', changefreq: 'yearly', priority: '0.3' },
    ];

    let pagesXml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n` +
      `        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"\n` +
      `        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n`;

    for (const entry of pageEntries) {
      pagesXml += renderUrlEntry({
        loc: `${SITE_URL}${entry.path}`,
        lastmod: todayIso,
        changefreq: entry.changefreq,
        priority: entry.priority,
        images: entry.images || [],
      });
    }
    pagesXml += `</urlset>\n`;
    await fs.writeFile('./public/sitemap-pages.xml', pagesXml, 'utf8');
    console.log(`Generated sitemap-pages.xml (${pageEntries.length} URLs)`);

    // 2. Products Sitemap with Image SEO tags
    console.log('Fetching live products from Supabase database...');
    let products = [];
    const { data, error } = await supabase
      .from('products')
      .select('id, name, category, team, slug, images, created_at');

    if (error || !Array.isArray(data) || data.length === 0) {
      console.warn('Supabase products fetch unavailable, falling back to default-products.json:', error?.message || 'empty');
      products = await loadFallbackProducts();
    } else {
      products = data;
      console.log(`Found ${products.length} live products.`);
    }

    const uniformMap = await loadUniformImageMap();
    const seenUrls = new Set();
    let productsXml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n` +
      `        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"\n` +
      `        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n`;

    let productCount = 0;
    let skippedExternalImages = 0;
    for (const product of products) {
      const category = String(product.category || 'football').toLowerCase().trim();
      if (REMOVED_CATEGORIES.has(category)) continue;

      const cleanName = sanitizeText(product.name || 'Football Jersey') || 'Football Jersey';
      const cleanTeam = sanitizeText(product.team || '');
      const slug = (product.slug && String(product.slug).trim()) || slugify(product.name || product.id);
      if (!slug) continue;

      const loc = `${SITE_URL}/${category}/${slug}`;
      if (seenUrls.has(loc)) continue;
      seenUrls.add(loc);

      const lastmod = product.created_at
        ? new Date(product.created_at).toISOString().split('T')[0]
        : todayIso;

      const uniformImgs = Array.isArray(uniformMap[product.id]) ? uniformMap[product.id] : [];
      const dbImgs = Array.isArray(product.images) ? product.images : [];
      const rawImgs = uniformImgs.length > 0
        ? [...uniformImgs, ...dbImgs.slice(uniformImgs.length)]
        : dbImgs;

      const uniqueImgUrls = [];
      for (const src of rawImgs) {
        const abs = toAbsoluteImageUrl(src);
        if (!abs) continue;
        if (!abs.startsWith(`${SITE_URL}/`)) {
          skippedExternalImages += 1;
          continue;
        }
        if (!uniqueImgUrls.includes(abs)) {
          uniqueImgUrls.push(abs);
        }
        if (uniqueImgUrls.length >= 5) break;
      }

      const caption = cleanTeam
        ? `${cleanName} — ${cleanTeam} match-grade football jersey shipped worldwide by Veloce Wear.`
        : `${cleanName} — match-grade jersey shipped worldwide by Veloce Wear.`;

      productsXml += renderUrlEntry({
        loc,
        lastmod,
        changefreq: 'daily',
        priority: category === 'cricket' ? '0.8' : '0.9',
        images: uniqueImgUrls.map((imgUrl) => ({
          loc: imgUrl,
          title: cleanName,
          caption: category === 'cricket'
            ? `${cleanName} — match-grade cricket jersey at Veloce Wear.`
            : caption,
        })),
      });
      productCount += 1;
    }
    productsXml += `</urlset>\n`;
    await fs.writeFile('./public/sitemap-products.xml', productsXml, 'utf8');
    console.log(`Generated sitemap-products.xml (${productCount} URLs, skipped ${skippedExternalImages} external hotlinked images)`);

    // 3. Sitemap Index (primary entry submitted to Google Search Console & Bing)
    const indexXml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      `  <sitemap>\n` +
      `    <loc>${SITE_URL}/sitemap-pages.xml</loc>\n` +
      `    <lastmod>${todayIso}</lastmod>\n` +
      `  </sitemap>\n` +
      `  <sitemap>\n` +
      `    <loc>${SITE_URL}/sitemap-products.xml</loc>\n` +
      `    <lastmod>${todayIso}</lastmod>\n` +
      `  </sitemap>\n` +
      `</sitemapindex>\n`;

    await fs.writeFile('./public/sitemap.xml', indexXml, 'utf8');
    console.log('Sitemap index generated successfully at public/sitemap.xml');

    // 4. Clean robots.txt for global crawlers + image search
    const robotsTxt = [
      'User-agent: *',
      'Allow: /',
      'Allow: /products/',
      'Allow: /assets/',
      'Allow: /runway/',
      'Disallow: /admin',
      'Disallow: /checkout',
      'Disallow: /profile',
      'Disallow: /login',
      'Disallow: /wishlist',
      'Disallow: /auth',
      'Disallow: /reset-password',
      'Disallow: /search',
      '',
      'User-agent: Googlebot-Image',
      'Allow: /',
      '',
      `Sitemap: ${SITE_URL}/sitemap.xml`,
      `Sitemap: ${SITE_URL}/sitemap-pages.xml`,
      `Sitemap: ${SITE_URL}/sitemap-products.xml`,
      '',
    ].join('\n');

    await fs.writeFile('./public/robots.txt', robotsTxt, 'utf8');
    console.log('robots.txt generated successfully at public/robots.txt');

    // 5. Sync site_images table to default-site-images.json for permanent persistence
    console.log('Fetching live site_images from Supabase...');
    const { data: siteImages, error: imgError } = await supabase.from('site_images').select('slot, url');
    if (!imgError && siteImages && siteImages.length > 0) {
      await fs.writeFile('./src/lib/default-site-images.json', JSON.stringify(siteImages, null, 2), 'utf8');
      console.log(`Synced ${siteImages.length} site images to default-site-images.json`);
    }
  } catch (err) {
    console.error('Error generating sitemap / syncing images:', err);
  }
}

generateSitemap();
