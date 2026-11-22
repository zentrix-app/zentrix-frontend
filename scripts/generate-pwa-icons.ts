import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { getCurrentTenant, resolveTenantConfig } from '../src/config/current-tenant';

function getEmblemPaths(fillColor: string) {
  return `
<path d='M13.7782 0L2.55509 19.4476L3.90494 18.2231C6.70107 15.7548 10.9049 12.6501 16.6129 10.2975C23.9792 7.2603 30.526 6.8457 34.4021 6.88427L0 45.7891H1.50413L52.6637 0H13.7782Z' fill='${fillColor}'/>
<path d='M58.1114 26.3318C58.0053 26.4379 57.8704 26.5536 57.745 26.6693C57.4558 26.9393 57.1569 27.2189 56.829 27.5081C54.0329 29.9861 49.8001 33.1197 44.044 35.4916C36.6776 38.5288 30.1212 38.9434 26.2452 38.9048L60.6472 0H59.1431L7.99316 45.7891H46.898L58.121 26.3318H58.1114Z' fill='${fillColor}'/>
`;
}

function createSvg(w: number, h: number, contentW: number, bg: string | null, fillColor: string) {
  const contentH = contentW * (45.7891 / 60.6472);
  const tx = (w - contentW) / 2;
  const ty = (h - contentH) / 2;
  const scale = contentW / 60.6472;

  const bgRect = bg ? `<rect width='${w}' height='${h}' fill='${bg}'/>` : '';
  return `<svg width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' xmlns='http://www.w3.org/2000/svg'>
  ${bgRect}
  <g transform='translate(${tx}, ${ty}) scale(${scale})'>
    ${getEmblemPaths(fillColor)}
  </g>
</svg>`;
}

async function generate() {
  const root = path.resolve(__dirname, '..');
  const targetTenantArg = process.argv[2];

  const tenant = targetTenantArg ? resolveTenantConfig(targetTenantArg) : getCurrentTenant();
  const emblemColor = tenant.exchange.chartColor || '#00FF7F';

  console.log(`\n🎨 [PWA Icon Generator]`);
  console.log(`---------------------------------------------------------`);
  console.log(`Tenant:        ${tenant.id} (${tenant.brand.name})`);
  console.log(`Exchange:      ${tenant.exchange.name}`);
  console.log(`Emblem Color:  ${emblemColor}`);
  console.log(`---------------------------------------------------------`);

  const configs = [
    {
      file: path.join(root, 'public/assets/icons/icon-512x512.png'),
      w: 512,
      h: 512,
      contentW: 380,
      bg: '#09090b'
    },
    {
      file: path.join(root, 'public/assets/icons/icon-512x512-maskable.png'),
      w: 512,
      h: 512,
      contentW: 320,
      bg: '#09090b'
    },
    {
      file: path.join(root, 'public/assets/icons/icon-192x192.png'),
      w: 192,
      h: 192,
      contentW: 142,
      bg: '#09090b'
    },
    {
      file: path.join(root, 'public/assets/icons/apple-touch-icon.png'),
      w: 180,
      h: 180,
      contentW: 134,
      bg: '#09090b'
    },
    {
      file: path.join(root, 'public/assets/icon.png'),
      w: 150,
      h: 151,
      contentW: 114,
      bg: null
    }
  ];

  for (const c of configs) {
    const svg = createSvg(c.w, c.h, c.contentW, c.bg, emblemColor);
    const buf = await sharp(Buffer.from(svg)).png().toBuffer();
    fs.writeFileSync(c.file, buf);
    console.log('✓ Generated:', path.relative(root, c.file));
  }

  console.log(`\n✨ PWA icons successfully updated for tenant "${tenant.id}"!\n`);
}

generate().catch(console.error);
