import wranglerConfig from '../wrangler.jsonc';

const COMMANDS: ReadonlySet<string> = new Set(['deploy', 'upload']);
const TOOL = 'opennextjs-cloudflare';

interface WranglerEnvironments {
  env: Record<string, { vars?: { APP_ORIGIN?: string } } | undefined>;
}

interface CloudflareTarget {
  command: string;
  environment: string;
}

function isHttpsOrigin(value: string | undefined): boolean {
  try {
    return value !== undefined && value.startsWith('https://') && new URL(value).origin === value;
  } catch {
    return false;
  }
}

/** The top-level wrangler block has no APP_ORIGIN, so a release without --env would refuse every POST. */
export function resolveTarget(args: string[], { env }: WranglerEnvironments): CloudflareTarget {
  const [command = '', ...flags] = args;
  if (!COMMANDS.has(command)) throw new Error('Usage: cloudflare.ts deploy|upload --env <name>');

  const known = Object.keys(env).join(' | ');
  const [flag, environment, ...rest] = flags.flatMap((part) => part.split('='));
  if (flag !== '--env' || !environment || rest.length > 0) {
    throw new Error(`"${command}" needs exactly one environment: --env ${known}`);
  }
  if (!Object.hasOwn(env, environment)) {
    throw new Error(`Unknown environment "${environment}", expected: ${known}`);
  }
  if (!isHttpsOrigin(env[environment]?.vars?.APP_ORIGIN)) {
    throw new Error(`wrangler.jsonc: env.${environment}.vars.APP_ORIGIN must be an https origin`);
  }
  return { command, environment };
}

function run(...args: string[]): void {
  const { exitCode } = Bun.spawnSync(['bunx', TOOL, ...args], {
    stdin: 'inherit',
    stdout: 'inherit',
    stderr: 'inherit'
  });
  if (exitCode !== 0) process.exit(exitCode);
}

if (import.meta.main) {
  try {
    const { command, environment } = resolveTarget(process.argv.slice(2), wranglerConfig);
    run('build', '--env', environment);
    run(command, '--env', environment);
  } catch (err) {
    console.error(`Refused: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
