import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const DIST_DIR = path.join(process.cwd(), 'dist');
const BROWSER_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe',
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      let filePath = path.join(DIST_DIR, cleanUrl === '/' ? 'index.html' : cleanUrl);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, 'index.html');
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function run() {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    console.error('dist/index.html missing. Run npm run build:web first.');
    process.exit(1);
  }
  const browserPath = BROWSER_CANDIDATES.find((p) => fs.existsSync(p));
  if (!browserPath) {
    console.error('No local Chromium/Edge binary found.');
    process.exit(1);
  }

  const { server, port } = await startStaticServer();
  const baseUrl = `http://127.0.0.1:${port}`;
  const debugPort = 9222 + Math.floor(Math.random() * 500);
  const userDataDir = path.join(process.cwd(), '.expo', 'e2e-profile');
  fs.mkdirSync(userDataDir, { recursive: true });

  const browser = spawn(
    browserPath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=390,844',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  let ws;
  const pageErrors = [];
  const consoleErrors = [];

  try {
    let targetWsUrl = null;
    for (let i = 0; i < 30; i++) {
      try {
        const res = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
        const targets = await res.json();
        const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) {
          targetWsUrl = page.webSocketDebuggerUrl;
          break;
        }
      } catch {
        // retry
      }
      await sleep(250);
    }
    if (!targetWsUrl) throw new Error('Failed to attach to headless browser CDP.');

    ws = new WebSocket(targetWsUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });

    let msgId = 0;
    const pending = new Map();
    ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(evt.data.toString());
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        pageErrors.push(msg.params?.exceptionDetails?.text || 'Uncaught exception');
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
        const txt = (msg.params.args || []).map((a) => a.value || a.description || '').join(' ');
        if (!txt.includes('favicon') && !txt.includes('unsplash')) {
          consoleErrors.push(txt);
        }
      }
    });

    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const id = ++msgId;
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });

    const ROUTE_CHECKS = [
      { route: '/onboarding', expect: 'Find the Right Vet for Your Pet' },
      { route: '/login', expect: 'Welcome Back' },
      { route: '/signup', expect: 'Create Account' },
      { route: '/home', expect: 'Dr. Ahmed Hassan' },
      { route: '/search', expect: 'Search' },
      { route: '/discovery/results', expect: '350 EGP' },
      { route: '/discovery/doctor/doc-1', expect: 'Syndicate Verified' },
      { route: '/discovery/clinic/cl-1', expect: 'PetCare Veterinary Clinic' },
      { route: '/booking/new?doctorId=doc-1', expect: 'Who is this appointment for?' },
      { route: '/bookings', expect: 'Upcoming (1)' },
      { route: '/booking/apt-1', expect: 'VTL-2026-8419' },
      { route: '/pets', expect: 'Max' },
      { route: '/pets/pet-1', expect: 'Golden Retriever' },
      { route: '/pets/ocr-scanner', expect: 'Vaccine Sticker' },
      { route: '/pets/ocr-review', expect: 'NB-88412' },
      { route: '/pets/vet-transfer', expect: 'https://vetly.app/handoff/max-9x4k' },
      { route: '/pets/reminders', expect: 'Africa/Cairo' },
      { route: '/pets/caregivers', expect: 'Free Family' },
      { route: '/pets/daily-care', expect: 'Is It Safe?' },
      { route: '/pets/qr-tag', expect: 'Finder Preview' },
      { route: '/ai/assistant', expect: 'Protected Pet Care Guide' },
      { route: '/account/localization', expect: 'العربية' },
      { route: '/account/help', expect: 'SLA' },
      { route: '/discovery/favorites', expect: 'Favorite' },
      { route: '/account/settings', expect: 'Free Forever' },
      { route: '/legal/privacy-policy', expect: 'Law No. 151 of 2020' },
      { route: '/legal/terms', expect: 'Arab Republic of Egypt' },
    ];

    const failures = [];
    for (const check of ROUTE_CHECKS) {
      await send('Page.navigate', { url: `${baseUrl}${check.route}` });
      await sleep(750);
      const evalRes = await send('Runtime.evaluate', {
        expression:
          '(document.body ? document.body.innerText : "") + " " + Array.from(document.querySelectorAll("input,textarea")).map(el => el.value || "").join(" ")',
        returnByValue: true,
      });
      const bodyText = String(evalRes?.result?.value || '');
      if (!bodyText.includes(check.expect)) {
        failures.push(`Route ${check.route} missing expected text "${check.expect}" (got ${bodyText.slice(0, 120).replace(/\s+/g, ' ')})`);
      }
    }

    // Interactive click-through checks (real DOM interactions at 390x844)
    const clickByText = async (needle) => {
      const res = await send('Runtime.evaluate', {
        expression: `(() => {
          const all = Array.from(document.querySelectorAll('[role="button"], button, [tabindex]'));
          const hit = all.find(el => (el.innerText || '').includes(${JSON.stringify(needle)}));
          if (!hit) return false;
          hit.click();
          return true;
        })()`,
        returnByValue: true,
      });
      return Boolean(res?.result?.value);
    };
    const getBody = async () => {
      const r = await send('Runtime.evaluate', { expression: 'document.body.innerText || ""', returnByValue: true });
      return String(r?.result?.value || '');
    };

    // 1. Reminders Double-Dose Guard modal triggers on already-given Apoquel 16mg
    await send('Page.navigate', { url: `${baseUrl}/pets/reminders` });
    await sleep(750);
    if (!(await clickByText('Log Again'))) failures.push('Interactive: could not click "Log Again" on /pets/reminders');
    await sleep(350);
    if (!(await getBody()).includes('Already given')) failures.push('Interactive: Double-Dose Guard modal did not appear');

    // 2. QR Tag Finder Preview mode reveals allergy alert
    await send('Page.navigate', { url: `${baseUrl}/pets/qr-tag` });
    await sleep(750);
    if (!(await clickByText('Finder Preview'))) failures.push('Interactive: could not click "Finder Preview" on /pets/qr-tag');
    await sleep(350);
    if (!(await getBody()).includes('Chicken')) failures.push('Interactive: Finder Preview allergy alert not visible');

    // 3. VETLY AI Assistant starter chip returns structured triage card
    await send('Page.navigate', { url: `${baseUrl}/ai/assistant` });
    await sleep(750);
    if (!(await clickByText('Is This Food Safe'))) failures.push('Interactive: could not click food-safety chip on /ai/assistant');
    await sleep(450);
    if (!(await getBody()).includes('Book Dr. Ahmed Hassan') && !(await getBody()).includes('Emergency Clinics Map')) {
      failures.push('Interactive: AI Assistant did not route to physical clinic booking/ER');
    }

    // 4. Multi-pet appointment booking allows selecting 2 pets simultaneously and totals clinic fee
    await send('Page.navigate', { url: `${baseUrl}/booking/new?doctorId=doc-1` });
    await sleep(750);
    const clickCheckboxByText = async (needle) => {
      const res = await send('Runtime.evaluate', {
        expression: `(() => {
          const all = Array.from(document.querySelectorAll('[role="checkbox"], [role="button"], button, [tabindex]'));
          const hit = all.find(el => (el.innerText || '').includes(${JSON.stringify(needle)}));
          if (!hit) return false;
          hit.click();
          return true;
        })()`,
        returnByValue: true,
      });
      return Boolean(res?.result?.value);
    };
    if (!(await clickCheckboxByText('Luna'))) failures.push('Interactive: could not select 2nd pet "Luna" on /booking/new');
    await sleep(300);
    const multiPetBody = await getBody();
    if (!multiPetBody.includes('2 pets selected') || !multiPetBody.includes('700 EGP')) {
      failures.push('Interactive: multi-pet selection did not update count ("2 pets selected") and clinic fee ("700 EGP")');
    }

    // 5. Localization switch to Arabic RTL flips direction
    await send('Page.navigate', { url: `${baseUrl}/account/localization` });
    await sleep(750);
    if (!(await clickByText('العربية'))) failures.push('Interactive: could not toggle Arabic RTL on /account/localization');
    await sleep(350);
    if (!(await getBody()).includes('اللغة والمنطقة')) failures.push('Interactive: Arabic RTL switch did not activate Cairo Arabic copy');

    if (pageErrors.length > 0 || consoleErrors.length > 0 || failures.length > 0) {
      console.error('VETLY 390x844 MOBILE E2E FAILED:');
      for (const f of failures) console.error(' - FAIL:', f);
      for (const e of pageErrors) console.error(' - PAGE ERROR:', e);
      for (const c of consoleErrors) console.error(' - CONSOLE ERROR:', c);
      process.exit(1);
    }

    console.log(`VETLY 390x844 MOBILE E2E PASSED: ${ROUTE_CHECKS.length}/${ROUTE_CHECKS.length} routes + 5 interactive click journeys verified, 0 page errors, 0 console errors.`);
  } finally {
    try {
      ws?.close();
    } catch {}
    try {
      browser.kill();
    } catch {}
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
