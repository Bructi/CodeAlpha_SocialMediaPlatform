'use strict';
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE_URL = process.env.QA_BASE_URL || 'http://localhost:3000';
const DEMO_DIR = path.join(__dirname, 'demo-output');
if (!fs.existsSync(DEMO_DIR)) {
  fs.mkdirSync(DEMO_DIR, { recursive: true });
}
const OUTPUT_NAME = 'Social-App-Showcase.webm';
const REHEARSAL = process.argv.includes('--rehearse');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function injectCursor(page) {
  await page.evaluate(() => {
    if (document.getElementById('demo-cursor')) return;
    const cursor = document.createElement('div');
    cursor.id = 'demo-cursor';
    cursor.innerHTML = `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 3L19 12L12 13L9 20L5 3Z" fill="#4f46e5" stroke="white" stroke-width="1.8" stroke-linejoin="round"/>
    </svg>`;
    cursor.style.cssText = `
      position: fixed; z-index: 999999; pointer-events: none;
      width: 28px; height: 28px;
      transition: left 0.12s cubic-bezier(0.2, 0.8, 0.2, 1), top 0.12s cubic-bezier(0.2, 0.8, 0.2, 1);
      filter: drop-shadow(0 2px 6px rgba(0,0,0,0.35));
    `;
    cursor.style.left = '40px';
    cursor.style.top = '40px';
    document.body.appendChild(cursor);
    document.addEventListener('mousemove', (e) => {
      cursor.style.left = e.clientX + 'px';
      cursor.style.top = e.clientY + 'px';
    });
  });
}

async function injectSubtitleBar(page) {
  await page.evaluate(() => {
    if (document.getElementById('demo-subtitle')) return;
    const bar = document.createElement('div');
    bar.id = 'demo-subtitle';
    bar.style.cssText = `
      position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
      z-index: 999998; text-align: center; padding: 10px 22px;
      background: rgba(15, 23, 42, 0.92); backdrop-filter: blur(8px);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 9999px;
      color: #ffffff; font-family: 'Inter', -apple-system, sans-serif;
      font-size: 15px; font-weight: 600; letter-spacing: 0.2px;
      transition: all 0.35s ease;
      pointer-events: none; opacity: 0;
    `;
    bar.textContent = '';
    document.body.appendChild(bar);
  });
}

async function showSubtitle(page, text) {
  await page.evaluate((t) => {
    const bar = document.getElementById('demo-subtitle');
    if (!bar) return;
    if (t) {
      bar.textContent = t;
      bar.style.opacity = '1';
      bar.style.transform = 'translateX(-50%) translateY(0)';
    } else {
      bar.style.opacity = '0';
      bar.style.transform = 'translateX(-50%) translateY(10px)';
    }
  }, text);
  if (text) await page.waitForTimeout(1000);
}

async function moveAndClick(page, locator, label, opts = {}) {
  const { postClickDelay = 1000, ...clickOpts } = opts;
  const el = typeof locator === 'string' ? page.locator(locator).first() : locator;
  const visible = await el.isVisible().catch(() => false);
  if (!visible) {
    console.error(`WARNING: moveAndClick skipped - "${label}" not visible`);
    return false;
  }
  try {
    await el.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const box = await el.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 });
      await page.waitForTimeout(400);
    }
    await el.click(clickOpts);
  } catch (e) {
    console.error(`WARNING: moveAndClick failed on "${label}": ${e.message}`);
    return false;
  }
  await page.waitForTimeout(postClickDelay);
  return true;
}

async function typeSlowly(page, locator, text, label, charDelay = 35) {
  const el = typeof locator === 'string' ? page.locator(locator).first() : locator;
  const visible = await el.isVisible().catch(() => false);
  if (!visible) {
    console.error(`WARNING: typeSlowly skipped - "${label}" not visible`);
    return false;
  }
  await moveAndClick(page, el, label, { postClickDelay: 300 });
  await el.fill('');
  await el.pressSequentially(text, { delay: charDelay });
  await page.waitForTimeout(600);
  return true;
}

(async () => {
  const launchOptions = {
    headless: true,
    executablePath: fs.existsSync(CHROME_PATH) ? CHROME_PATH : undefined
  };

  console.log('Launching browser with config:', launchOptions);
  const browser = await chromium.launch(launchOptions);

  if (REHEARSAL) {
    console.log('--- RUNNING REHEARSAL CHECK ---');
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    await page.goto(`${BASE_URL}/login.html`);
    console.log('Login page loaded:', await page.title());
    await page.goto(`${BASE_URL}/index.html`);
    console.log('Feed page loaded:', await page.title());
    await page.goto(`${BASE_URL}/profile.html`);
    console.log('Profile page loaded:', await page.title());
    await browser.close();
    console.log('--- REHEARSAL PASSED ---');
    return;
  }

  const context = await browser.newContext({
    recordVideo: { dir: DEMO_DIR, size: { width: 1280, height: 720 } },
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1
  });
  const page = await context.newPage();

  try {
    console.log('Starting Recording Flow...');

    // 1. Visit Login Page & Authenticate
    await page.goto(`${BASE_URL}/login.html`, { waitUntil: 'networkidle' });
    await injectCursor(page);
    await injectSubtitleBar(page);

    await showSubtitle(page, '⚡ Welcome to Social. — The Developer Platform');
    await page.waitForTimeout(1400);

    await showSubtitle(page, 'Step 1: Secure Developer Authentication');
    await typeSlowly(page, '#login-email', 'alex@example.com', 'Login Email', 30);
    await typeSlowly(page, '#login-password', 'password123', 'Login Password', 30);
    await moveAndClick(page, 'button[type="submit"]', 'Authenticate Button', { postClickDelay: 2000 });

    // 2. Feed Overview
    await injectCursor(page);
    await injectSubtitleBar(page);
    await showSubtitle(page, 'Step 2: Clean Light-Mode Developer Feed');
    await page.waitForTimeout(1500);

    // Pan Feed
    await page.evaluate(() => window.scrollTo({ top: 350, behavior: 'smooth' }));
    await page.waitForTimeout(1800);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await page.waitForTimeout(1200);

    // 3. Command Palette (Ctrl+K or Search Pill)
    await showSubtitle(page, 'Step 3: Raycast-Style Command Palette (Ctrl+K)');
    await page.keyboard.press('Control+k');
    await page.waitForTimeout(1200);
    await page.keyboard.type('alex', { delay: 60 });
    await page.waitForTimeout(1200);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(1000);

    // 4. Interactive Poll Composer
    await showSubtitle(page, 'Step 4: Real-time Developer Polls & Code Sharing');
    await moveAndClick(page, '#toggle-poll-btn', 'Toggle Poll Button', { postClickDelay: 800 });
    await typeSlowly(page, '#composer-content', 'Which runtime do you deploy to edge lambdas in 2026? 🚀', 'Post Content', 25);
    await typeSlowly(page, '#poll-question', 'Primary Production Runtime', 'Poll Question', 25);
    await typeSlowly(page, '#poll-opt-1', 'Node.js 22+ LTS', 'Option 1', 25);
    await typeSlowly(page, '#poll-opt-2', 'Bun / Deno Edge', 'Option 2', 25);
    await typeSlowly(page, '#poll-opt-3', 'Rust / WebAssembly', 'Option 3', 25);
    await moveAndClick(page, 'button[type="submit"]', 'Deploy Post Button', { postClickDelay: 2500 });

    // 5. Multi-Emoji Reactions & Interactive Vote
    await showSubtitle(page, 'Step 5: Multi-Emoji Tech Reactions & Instant Voting');
    const firstPollBtn = page.locator('.poll-option-btn').first();
    if (await firstPollBtn.isVisible().catch(() => false)) {
      await moveAndClick(page, firstPollBtn, 'Vote on First Option', { postClickDelay: 1500 });
    }
    const reactionBtn = page.locator('.reaction-btn').first();
    if (await reactionBtn.isVisible().catch(() => false)) {
      await moveAndClick(page, reactionBtn, 'React with Emoji', { postClickDelay: 1200 });
    }

    // 6. Navigate to Developer Profile
    await showSubtitle(page, 'Step 6: Rich Developer Profile & GitHub-Style Heatmap');
    await moveAndClick(page, '#nav-user', 'Profile Navigation', { postClickDelay: 2000 });
    await injectCursor(page);
    await injectSubtitleBar(page);

    await page.evaluate(() => window.scrollTo({ top: 400, behavior: 'smooth' }));
    await page.waitForTimeout(2000);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await page.waitForTimeout(1400);

    // 7. Conclusion / Wrap up
    await showSubtitle(page, '✨ Built with Node.js, Express, SQLite & Modern UI');
    await page.waitForTimeout(2500);
    await showSubtitle(page, '');

    console.log('Recording sequence completed successfully!');
  } catch (err) {
    console.error('DEMO ERROR:', err);
  } finally {
    await context.close();
    const video = page.video();
    if (video) {
      const src = await video.path();
      const dest = path.join(DEMO_DIR, OUTPUT_NAME);
      try {
        fs.copyFileSync(src, dest);
        console.log('Demo video successfully saved to:', dest);
      } catch (e) {
        console.error('Failed to copy video to output name:', e.message);
      }
    }
    await browser.close();
  }
})();
