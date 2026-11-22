import {
  getCurrentTenant,
  resolveTenantConfig,
  DEFAULT_TENANT_CONFIG,
  TENANT_REGISTRY
} from '../src/config/current-tenant';
import { isTenantConfig } from '../src/types/tenant';

const command = process.argv[2];
const argTenant = process.argv[3];

function listTenants() {
  const current = getCurrentTenant();
  console.log('\n📦 Dynamic Active Tenant Status:');
  console.log('---------------------------------------------------------');
  console.log('| Mode       | Brand Name           | Exchange  | Primary Color |');
  console.log('---------------------------------------------------------');
  console.log(
    `| ${current.id.padEnd(10)} | ${current.brand.name.padEnd(20)} | ${current.exchange.name.padEnd(9)} | ${(current.theme?.primaryColor || 'default').padEnd(13)} |`
  );
  console.log('---------------------------------------------------------');

  console.log('\n📚 Pre-configured Tenants in Registry:');
  console.log('--------------------------------------------------------------------------');
  console.log('| ID         | Brand Name           | Exchange  | Currency | Chart Color |');
  console.log('--------------------------------------------------------------------------');
  for (const [id, config] of TENANT_REGISTRY.entries()) {
    console.log(
      `| ${id.padEnd(10)} | ${config.brand.name.padEnd(20)} | ${config.exchange.name.padEnd(9)} | ${config.exchange.defaultCurrency.padEnd(8)} | ${(config.exchange.chartColor || '-').padEnd(11)} |`
    );
  }
  console.log('--------------------------------------------------------------------------');
  console.log('💡 Note: Set NEXT_PUBLIC_APP_TENANT=<id> to activate any registered tenant.\n');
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

  for (const [id, config] of TENANT_REGISTRY.entries()) {
    if (!isTenantConfig(config)) {
      console.error(`❌ Tenant in registry (${id}) has an invalid configuration schema.`);
      errors++;
    } else {
      console.log(`✓ Registry tenant (${id}) is valid.`);
    }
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

function printEnvSnippet(tenantId?: string) {
  const current = tenantId ? resolveTenantConfig(tenantId) : getCurrentTenant();
  console.log(`\n📋 Environment variables snippet for "${current.id}" (${current.brand.name}):`);
  console.log('---------------------------------------------------------');
  console.log(`NEXT_PUBLIC_APP_TENANT="${current.id}"`);
  console.log(`NEXT_PUBLIC_APP_NAME="${current.brand.name}"`);
  console.log(`NEXT_PUBLIC_EXCHANGE_NAME="${current.exchange.name}"`);
  if (current.theme?.primaryColor) {
    console.log(`NEXT_PUBLIC_PRIMARY_COLOR="${current.theme.primaryColor}"`);
  }
  if (current.theme?.primaryForeground) {
    console.log(`NEXT_PUBLIC_PRIMARY_FOREGROUND="${current.theme.primaryForeground}"`);
  }
  console.log('---------------------------------------------------------\n');
}

switch (command) {
  case 'list':
    listTenants();
    break;
  case 'create':
    showConfigHelp(argTenant);
    break;
  case 'env':
    printEnvSnippet(argTenant);
    break;
  case 'validate':
    validateTenants();
    break;
  default:
    console.log(`
Available commands:
  bun run tenant:list          - Show active tenant and dynamic exchange status
  bun run tenant:create <id>   - Show how to configure a new dynamic exchange
  bun run tenant:env <id>      - Print copy-pasteable .env snippet for a tenant
  bun run tenant:validate      - Validate tenant schemas
`);
}
