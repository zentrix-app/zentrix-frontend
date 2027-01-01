import fs from 'node:fs';
import path from 'node:path';
import { spawn, type ChildProcess } from 'node:child_process';
import { chromium, type Browser } from 'playwright';
import sharp from 'sharp';
import {
  createScreenshotToken,
  screenshotServerEnv,
  startScreenshotBackend
} from './screenshot-backend';

const ROOT_DIR = path.resolve(__dirname, '..');
// Own port: a developer's server on 3000 talks to a real backend that rejects the fixture session
const DEFAULT_PORT = 3199;
const TARGET_ROUTE = '/dashboard/trades';
const HIDE_DEV_TOOLS_CSS =
  'nextjs-portal, .tsqd-parent-container { display: none !important; }';
const SCREENSHOTS_DIR = path.join(ROOT_DIR, 'public/assets/screenshots');
const MANIFEST_PATH = path.join(ROOT_DIR, 'src/app/manifest.ts');

interface ScreenshotConfig {
  id: string;
  fileName: string;
  manifestSrc: string;
  width: number;
  height: number;
  deviceScaleFactor?: number;
  isMobile?: boolean;
  hasTouch?: boolean;
  formFactor: 'wide' | 'narrow';
  labelTemplate: (brandName: string) => string;
}

const SCREENSHOT_CONFIGS: ScreenshotConfig[] = [
  {
    id: 'desktop',
    fileName: 'dashboard-desktop.png',
    manifestSrc: '/assets/screenshots/dashboard-desktop.png',
    width: 1280,
    height: 720,
    deviceScaleFactor: 1,
    isMobile: false,
    hasTouch: false,
    formFactor: 'wide',
    labelTemplate: (brand) => `${brand} Desktop Trades Ledger`
  },
  {
    id: 'mobile',
    fileName: 'dashboard-mobile.png',
    manifestSrc: '/assets/screenshots/dashboard-mobile.png',
    width: 375,
    height: 667,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    formFactor: 'narrow',
    labelTemplate: (brand) => `${brand} Mobile Trades & Rebates`
  }
];

async function isServerReady(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(2000) });
    return res.status >= 200 && res.status < 400;
  } catch {
    return false;
  }
}

async function waitForServer(url: string, timeoutMs = 60000): Promise<void> {
  const startTime = Date.now();
  while (Date.now() - startTime < timeoutMs) {
    if (await isServerReady(url)) return;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`Timeout waiting for server at ${url} after ${timeoutMs}ms`);
}

async function launchBrowser(): Promise<Browser> {
  const launchArgs = [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu'
  ];

  try {
    return await chromium.launch({ headless: true, args: launchArgs });
  } catch (primaryErr) {
    const candidatePaths = [
      process.env.CHROME_PATH,
      '/usr/bin/google-chrome',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser'
    ].filter(Boolean) as string[];

    for (const exePath of candidatePaths) {
      if (fs.existsSync(exePath)) {
        try {
          return await chromium.launch({
            executablePath: exePath,
            headless: true,
            args: launchArgs
          });
        } catch {}
      }
    }
    throw primaryErr;
  }
}

async function hasMeaningfulVisualDifference(
  existingFilePath: string,
  newBuffer: Buffer,
  thresholdRatio = 0.001
): Promise<boolean> {
  if (!fs.existsSync(existingFilePath)) return true;

  try {
    const existingBuffer = fs.readFileSync(existingFilePath);
    if (existingBuffer.equals(newBuffer)) return false;

    const { data: rawOld, info: infoOld } = await sharp(existingBuffer)
      .raw()
      .toBuffer({ resolveWithObject: true });
    const { data: rawNew, info: infoNew } = await sharp(newBuffer)
      .raw()
      .toBuffer({ resolveWithObject: true });

    if (
      infoOld.width !== infoNew.width ||
      infoOld.height !== infoNew.height ||
      rawOld.length !== rawNew.length
    ) {
      return true;
    }

    let diffPixels = 0;
    const channels = infoNew.channels;
    for (let i = 0; i < rawNew.length; i += channels) {
      const dr = Math.abs(rawOld[i] - rawNew[i]);
      const dg = Math.abs(rawOld[i + 1] - rawNew[i + 1]);
      const db = Math.abs(rawOld[i + 2] - rawNew[i + 2]);
      if (dr > 10 || dg > 10 || db > 10) {
        diffPixels++;
      }
    }

    const totalPixels = infoNew.width * infoNew.height;
    const diffRatio = diffPixels / totalPixels;
    return diffRatio > thresholdRatio;
  } catch {
    return true;
  }
}

function updateManifestFile(results: Map<string, string>): void {
  if (!fs.existsSync(MANIFEST_PATH)) {
    console.warn(`[Warning] Manifest file not found at ${MANIFEST_PATH}`);
    return;
  }

  let content = fs.readFileSync(MANIFEST_PATH, 'utf-8');
  let updated = false;

  for (const [src, size] of results.entries()) {
    const regex = new RegExp(
      `(src:\\s*['"]${src}['"][\\s\\S]*?sizes:\\s*['"])([^'"]+)(['"])`,
      'g'
    );
    if (regex.test(content)) {
      const newContent = content.replace(regex, `$1${size}$3`);
      if (newContent !== content) {
        content = newContent;
        updated = true;
        console.log(`✓ Updated manifest size for ${src} -> ${size}`);
      }
    }
  }

  if (updated) {
    fs.writeFileSync(MANIFEST_PATH, content, 'utf-8');
    console.log(`✓ Saved updated sizes to ${path.relative(ROOT_DIR, MANIFEST_PATH)}`);
  } else {
    console.log(`ℹ Manifest sizes are already up to date.`);
  }
}

async function main() {
  const port = process.env.PORT ? parseInt(process.env.PORT, 10) : DEFAULT_PORT;
  const baseUrl = `http://localhost:${port}`;
  const targetUrl = new URL(TARGET_ROUTE, baseUrl).toString();

  if (await isServerReady(baseUrl)) {
    throw new Error(`Port ${port} is already in use; set PORT to a free port.`);
  }

  const backend = startScreenshotBackend();
  const hasNextBuild = fs.existsSync(path.join(ROOT_DIR, '.next/BUILD_ID'));
  const nextCommand = hasNextBuild ? 'start' : 'dev';
  console.log(`Starting Next.js (${nextCommand}) on port ${port}...`);
  const serverProcess: ChildProcess = spawn(
    path.join(ROOT_DIR, 'node_modules/.bin/next'),
    [nextCommand, '--port', String(port)],
    {
      cwd: ROOT_DIR,
      stdio: ['ignore', 'ignore', 'inherit'],
      env: { ...process.env, ...screenshotServerEnv(`http://localhost:${backend.port}`) }
    }
  );

  try {
    await waitForServer(baseUrl);
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });

    console.log('Launching headless browser...');
    const browser = await launchBrowser();

    const actualSizes = new Map<string, string>();

    for (const config of SCREENSHOT_CONFIGS) {
      console.log(`Capturing ${config.id} screenshot (${config.width}x${config.height})...`);
      const context = await browser.newContext({
        viewport: { width: config.width, height: config.height },
        deviceScaleFactor: config.deviceScaleFactor || 1,
        colorScheme: 'light',
        isMobile: config.isMobile || false,
        hasTouch: config.hasTouch || false
      });

      await context.addCookies([
        {
          name: 'zentrix_access_token',
          value: createScreenshotToken(),
          url: baseUrl
        },
        {
          name: 'NEXT_LOCALE',
          value: 'en',
          url: baseUrl
        }
      ]);

      const page = await context.newPage();
      await page.emulateMedia({ reducedMotion: 'reduce' });

      try {
        await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 45000 });
      } catch {
        console.warn(`[Warning] networkidle timed out for ${config.id}, continuing capture.`);
      }

      if (new URL(page.url()).pathname !== TARGET_ROUTE) {
        throw new Error(`Expected ${TARGET_ROUTE} but landed on ${page.url()}; images left as is.`);
      }

      await page.addStyleTag({ content: HIDE_DEV_TOOLS_CSS });
      await page.evaluate(() => document.fonts.ready).catch(() => {});
      await page.waitForTimeout(1200);

      const outputPath = path.join(SCREENSHOTS_DIR, config.fileName);
      const screenshotBuffer = await page.screenshot({ type: 'png' });

      await context.close();

      // Read real image metadata with sharp
      const meta = await sharp(screenshotBuffer).metadata();
      const measuredSize = `${meta.width}x${meta.height}`;
      actualSizes.set(config.manifestSrc, measuredSize);

      // Only write to disk if there is a meaningful visual difference
      const isChanged = await hasMeaningfulVisualDifference(outputPath, screenshotBuffer);
      if (isChanged) {
        fs.writeFileSync(outputPath, screenshotBuffer);
        console.log(
          `✓ Updated ${config.fileName} (${measuredSize}, ${(screenshotBuffer.length / 1024).toFixed(1)} KB)`
        );
      } else {
        console.log(`ℹ No visual change detected for ${config.fileName}. Keeping existing image.`);
      }
    }

    await browser.close();

    // Update src/app/manifest.ts with exact measured dimensions
    updateManifestFile(actualSizes);

    console.log('\n🎉 Screenshot check completed successfully!');
  } finally {
    serverProcess.kill('SIGTERM');
    await backend.stop(true);
  }
}

main().catch((err) => {
  console.error('Fatal error during screenshot capture:', err);
  process.exit(1);
});
