import fs from 'node:fs';
import path from 'node:path';
import { spawn, type ChildProcess } from 'node:child_process';
import { chromium, type Browser } from 'playwright';
import sharp from 'sharp';

const ROOT_DIR = path.resolve(__dirname, '..');
const DEFAULT_PORT = 3000;
const TARGET_ROUTE = '/dashboard/overview';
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
    labelTemplate: (brand) => `${brand} Desktop Analytics Dashboard`
  },
  {
    id: 'mobile',
    fileName: 'dashboard-mobile.png',
    manifestSrc: '/assets/screenshots/dashboard-mobile.png',
    width: 750,
    height: 1334,
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    formFactor: 'narrow',
    labelTemplate: (brand) => `${brand} Mobile Overview & Rebates`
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
  const baseUrl = process.env.BASE_URL || `http://localhost:${port}`;
  const targetUrl = new URL(TARGET_ROUTE, baseUrl).toString();

  let serverProcess: ChildProcess | null = null;
  const isUp = await isServerReady(baseUrl);

  if (!isUp) {
    console.log(`Starting local Next.js server on port ${port}...`);
    const hasNextBuild = fs.existsSync(path.join(ROOT_DIR, '.next'));
    const cmd = hasNextBuild ? 'start' : 'dev';
    serverProcess = spawn('bun', ['run', cmd, '--port', String(port)], {
      cwd: ROOT_DIR,
      stdio: 'pipe',
      env: { ...process.env, PORT: String(port) }
    });

    serverProcess.stderr?.on('data', (d) => {
      const msg = d.toString();
      if (msg.includes('Error')) console.error(`[Server Error] ${msg}`);
    });

    console.log(`Waiting for ${baseUrl} to become ready...`);
    await waitForServer(baseUrl);
    console.log(`✓ Next.js server is ready at ${baseUrl}`);
  } else {
    console.log(`✓ Reusing existing running server at ${baseUrl}`);
  }

  try {
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });

    console.log('Launching headless browser...');
    const browser = await launchBrowser();

    const actualSizes = new Map<string, string>();

    for (const config of SCREENSHOT_CONFIGS) {
      console.log(`Capturing ${config.id} screenshot (${config.width}x${config.height})...`);
      const context = await browser.newContext({
        viewport: { width: config.width, height: config.height },
        deviceScaleFactor: config.deviceScaleFactor || 1,
        colorScheme: 'dark',
        isMobile: config.isMobile || false,
        hasTouch: config.hasTouch || false
      });

      // Inject mock auth and locale cookies to bypass proxy auth guard
      await context.addCookies([
        {
          name: 'zentrix_access_token',
          value: 'mock-pwa-token-for-screenshot',
          url: baseUrl
        },
        {
          name: 'zentrix_refresh_token',
          value: 'mock-pwa-refresh-token',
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
    if (serverProcess) {
      console.log('Stopping spawned Next.js server...');
      serverProcess.kill('SIGTERM');
    }
  }
}

main().catch((err) => {
  console.error('Fatal error during screenshot capture:', err);
  process.exit(1);
});
