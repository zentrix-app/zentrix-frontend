import { describe, expect, it } from 'bun:test';
import packageJson from '../../package.json';
import { resolveTarget } from '../../scripts/cloudflare';
import wranglerConfig from '../../wrangler.jsonc';

interface Release {
  vars: { APP_ORIGIN: string; TENANT_APP_ORIGIN: string };
  routes: { pattern: string; custom_domain?: boolean }[];
}
const RELEASES = Object.values(wranglerConfig.env) as Release[];

const REFUSED: string[][] = [
  ['deploy'],
  ['upload'],
  ['deploy', '--env'],
  ['deploy', '--env', ''],
  ['deploy', '--env', 'prod'],
  ['deploy', '--env', 'toString'],
  ['deploy', '--env', 'staging', '--env', 'production'],
  ['deploy', '--dry-run'],
  ['preview', '--env', 'staging']
];

describe('Cloudflare release scripts', () => {
  it('refuse a missing, unknown or repeated environment', () => {
    for (const args of REFUSED) expect(() => resolveTarget(args, wranglerConfig)).toThrow();
    expect(() => resolveTarget(['deploy'], wranglerConfig)).toThrow('--env staging | production');
  });

  it.each(['staging', 'production'])('%s has an origin and is accepted', (environment) => {
    for (const command of ['deploy', 'upload']) {
      const target = { command, environment };
      expect(resolveTarget([command, '--env', environment], wranglerConfig)).toEqual(target);
      expect(resolveTarget([command, `--env=${environment}`], wranglerConfig)).toEqual(target);
    }
  });

  it('a route for brokers reaches only the addresses made from a broker code', () => {
    for (const { vars, routes } of RELEASES) {
      const suffix = vars.TENANT_APP_ORIGIN.replace('https://{code}', '');
      const patterns = routes.filter((r) => !r.custom_domain).map((r) => r.pattern);
      expect(patterns).toEqual([`*${suffix}/*`]);
      // A route runs before the custom domains, tunnels and Workers of the same zone
      expect(suffix.startsWith('-')).toBe(true);
      for (const { vars: other } of RELEASES) {
        expect(other.APP_ORIGIN.endsWith(suffix)).toBe(false);
      }
    }
  });

  it('refuse an environment without a proper https origin', () => {
    const origins = [
      undefined,
      '',
      'app.example.com',
      'http://app.example.com',
      'https://app.example.com/x'
    ];
    for (const APP_ORIGIN of origins) {
      const config = { env: { x: { vars: { APP_ORIGIN } } } };
      expect(() => resolveTarget(['deploy', '--env', 'x'], config)).toThrow('APP_ORIGIN');
    }
  });

  it('all go through the check', () => {
    const releases = Object.entries(packageJson.scripts).filter(([name]) =>
      /^(deploy|upload)/.test(name)
    );
    expect(releases.length).toBe(4);
    for (const [, script] of releases) expect(script).toStartWith('bun run scripts/cloudflare.ts ');
  });
});
