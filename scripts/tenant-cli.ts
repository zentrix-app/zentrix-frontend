import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { TENANTS_MAP } from '../src/config/current-tenant';
import { isTenantConfig } from '../src/types/tenant';

const command = process.argv[2];
const argTenant = process.argv[3];

const ROOT_DIR = resolve(__dirname, '..');
const TENANTS_DIR = join(ROOT_DIR, 'src', 'tenants');

function listTenants() {
  console.log('\n📦 Registered Tenants:');
  console.log('---------------------------------------------------------');
  console.log('| ID         | Name                 | Exchange  | Provider |');
  console.log('---------------------------------------------------------');

  for (const [id, config] of Object.entries(TENANTS_MAP)) {
    console.log(
      `| ${id.padEnd(10)} | ${config.brand.name.padEnd(20)} | ${config.exchange.name.padEnd(9)} | ${config.auth.provider.padEnd(8)} |`
    );
  }
  console.log('---------------------------------------------------------\n');
}

function createTenant(tenantId: string) {
  if (!tenantId) {
    console.error('❌ Please provide a tenant ID. Example: bun run tenant:create bybit');
    process.exit(1);
  }

  const id = tenantId.toLowerCase().trim();
  const targetDir = join(TENANTS_DIR, id);

  if (existsSync(targetDir)) {
    console.error(`❌ Tenant "${id}" already exists at ${targetDir}`);
    process.exit(1);
  }

  mkdirSync(join(targetDir, 'assets'), { recursive: true });

  // 1. Create config.ts
  const configTemplate = `import { TenantConfig } from '@/types/tenant';

export const ${id}Config: TenantConfig = {
  id: '${id}',
  brand: {
    name: 'Zentrix ${id.toUpperCase()}',
    tagline: '${id.toUpperCase()} Rebate & Commission System',
    logo: {
      light: '/tenants/${id}/logo.svg',
      dark: '/tenants/${id}/logo-dark.svg',
      alt: '${id.toUpperCase()} Logo',
      width: 120,
      height: 32
    },
    favicon: '/tenants/${id}/favicon.ico',
    meta: {
      title: 'Zentrix | ${id.toUpperCase()} Portal',
      description: 'Official ${id.toUpperCase()} Partner Portal'
    }
  },
  exchange: {
    id: '${id}',
    name: '${id.toUpperCase()}',
    defaultCurrency: 'USDT',
    authRequirement: 'uid_only'
  },
  auth: {
    provider: 'clerk'
  }
};
`;
  writeFileSync(join(targetDir, 'config.ts'), configTemplate, 'utf-8');

  // 2. Create theme.css
  const themeTemplate = `/* src/tenants/${id}/theme.css */
:root {
  --primary: oklch(0.623 0.214 259.815);
  --primary-foreground: oklch(0.985 0 0);
  --ring: oklch(0.623 0.214 259.815);
  --sidebar-primary: oklch(0.623 0.214 259.815);
  --sidebar-primary-foreground: oklch(0.985 0 0);
}

.dark {
  --primary: oklch(0.623 0.214 259.815);
  --primary-foreground: oklch(0.985 0 0);
  --ring: oklch(0.623 0.214 259.815);
  --sidebar-primary: oklch(0.623 0.214 259.815);
  --sidebar-primary-foreground: oklch(0.985 0 0);
}
`;
  writeFileSync(join(targetDir, 'theme.css'), themeTemplate, 'utf-8');

  console.log(`\n✅ Successfully created tenant template for "${id}"!`);
  console.log(`📁 Files generated at: src/tenants/${id}/`);
  console.log(`👉 Add "${id}" to TENANTS_MAP in src/config/current-tenant.ts\n`);
}

function validateTenants() {
  console.log('\n🔍 Validating tenant configurations...');
  let errors = 0;

  for (const [id, config] of Object.entries(TENANTS_MAP)) {
    if (!isTenantConfig(config)) {
      console.error(`❌ Tenant "${id}" has an invalid configuration schema.`);
      errors++;
    } else {
      console.log(`✓ Tenant "${id}" is valid.`);
    }
  }

  if (errors > 0) {
    console.error(`\n❌ Validation failed with ${errors} error(s).`);
    process.exit(1);
  } else {
    console.log('\n✨ All tenant configurations are valid!\n');
  }
}

switch (command) {
  case 'list':
    listTenants();
    break;
  case 'create':
    createTenant(argTenant);
    break;
  case 'validate':
    validateTenants();
    break;
  default:
    console.log(`
Available commands:
  bun run tenant:list          - List all configured tenants
  bun run tenant:create <id>   - Create a new tenant configuration folder
  bun run tenant:validate      - Validate all tenant schemas
`);
}
