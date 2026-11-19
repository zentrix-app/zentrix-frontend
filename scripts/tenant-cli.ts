import { getCurrentTenant, DEFAULT_TENANT_CONFIG } from '../src/config/current-tenant';
import { isTenantConfig } from '../src/types/tenant';

const command = process.argv[2];
const argTenant = process.argv[3];

function listTenants() {
  const current = getCurrentTenant();
  console.log('\n📦 Dynamic Tenant & Exchange Status:');
  console.log('---------------------------------------------------------');
  console.log('| Mode       | Brand Name           | Exchange  | Primary Color |');
  console.log('---------------------------------------------------------');
  console.log(
    `| ${current.id.padEnd(10)} | ${current.brand.name.padEnd(20)} | ${current.exchange.name.padEnd(9)} | ${(current.theme?.primaryColor || 'default').padEnd(13)} |`
  );
  console.log('---------------------------------------------------------');
  console.log('💡 Note: Tenants now dynamically follow a single source.');
  console.log('Set NEXT_PUBLIC_APP_TENANT or NEXT_PUBLIC_EXCHANGE_NAME in your environment.\n');
}

function showConfigHelp(tenantId?: string) {
  const id = (tenantId || 'bybit').toLowerCase().trim();
  console.log(`\n✨ How to configure a dynamic exchange (${id}):`);
  console.log('---------------------------------------------------------');
  console.log('In your .env.local or deployment environment:');
  console.log(`  NEXT_PUBLIC_APP_TENANT="${id}"`);
  console.log(`  NEXT_PUBLIC_EXCHANGE_NAME="${id.charAt(0).toUpperCase() + id.slice(1)}"`);
  console.log(`  NEXT_PUBLIC_PRIMARY_COLOR="oklch(0.65 0.15 150)"`);
  console.log('---------------------------------------------------------\n');
}

function validateTenants() {
  console.log('\n🔍 Validating dynamic tenant configurations...');
  let errors = 0;

  if (!isTenantConfig(DEFAULT_TENANT_CONFIG)) {
    console.error('❌ DEFAULT_TENANT_CONFIG has an invalid configuration schema.');
    errors++;
  } else {
    console.log('✓ DEFAULT_TENANT_CONFIG is valid.');
  }

  const current = getCurrentTenant();
  if (!isTenantConfig(current)) {
    console.error('❌ Current resolved tenant has an invalid configuration schema.');
    errors++;
  } else {
    console.log(`✓ Active resolved tenant (${current.id}) is valid.`);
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
    showConfigHelp(argTenant);
    break;
  case 'validate':
    validateTenants();
    break;
  default:
    console.log(`
Available commands:
  bun run tenant:list          - Show active tenant and dynamic exchange status
  bun run tenant:create <id>   - Show how to configure a new dynamic exchange
  bun run tenant:validate      - Validate tenant schemas
`);
}
