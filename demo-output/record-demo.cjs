'use strict';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const BASE_URL = process.env.QA_BASE_URL || 'http://localhost:3000';
const DEMO_DIR = __dirname;
if (!fs.existsSync(DEMO_DIR)) {
  fs.mkdirSync(DEMO_DIR, { recursive: true });
}
const OUTPUT_WEBM = 'Social-App-Showcase.webm';
const OUTPUT_MP4 = 'Social-App-Showcase.mp4';
const REHEARSAL = process.argv.includes('--rehearse');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function launchBrowser() {
  if (fs.existsSync(CHROME_PATH)) {
    console.log('Launching system Chrome:', CHROME_PATH);
    return chromium.launch({ headless: true, executablePath: CHROME_PATH });
  }
  for (const channel of ['chrome', 'msedge']) {
    try {
      console.log(`CHROME_PATH missing, trying channel: ${channel}`);
      return await chromium.launch({ headless: true, channel });
    } catch (err) {
      console.warn(`Channel ${channel} unavailable: ${err.message}`);
    }
  }
  console.log('Falling back to bundled Playwright Chromium');
  return chromium.launch({ headless: true });
}

async function injectCursor(page) {
  await page.evaluate(() => {
    if (document.getElementById('demo-cursor')) return;
    const cursor = document.createElement('div');
    cursor.id = 'demo-cursor';
    cursor.innerHTML = `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M5 3L19 12L12 13L9 20L5 3Z" fill="#e05a1b" stroke="white" stroke-width="1.8" stroke-linejoin="round"/>
    </svg>`;
    cursor.style.cssText = `
      position: fixed; z-index: 999999; pointer-events: none;
      width: 28px; height: 28px;
      transition: left 0.14s cubic-bezier(0.2, 0.8, 0.2, 1), top 0.14s cubic-bezier(0.2, 0.8, 0.2, 1);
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
      z-index: 999998; text-align: center; padding: 11px 24px;
      background: #131b2e; backdrop-filter: blur(8px);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35);
      border: 1.5px solid #f59e0b;
      border-radius: 9999px;
      color: #fff8ee; font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
      font-size: 15px; font-weight: 600; letter-spacing: 0.2px;
      transition: all 0.35s ease;
      pointer-events: none; opacity: 0;
    `;
    bar.textContent = '';
    document.body.appendChild(bar);
  });
}

async function showSubtitle(page, text, pauseMs = 2400) {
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
  if (text && pauseMs > 0) await page.waitForTimeout(pauseMs);
}

async function moveCursorTo(page, locator, label, pauseMs = 1500) {
  const el = typeof locator === 'string' ? page.locator(locator).first() : locator;
  const visible = await el.isVisible().catch(() => false);
  if (!visible) return false;
  try {
    await el.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const box = await el.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 18 });
      await page.waitForTimeout(pauseMs);
    }
    return true;
  } catch (e) {
    console.error(`WARNING: moveCursorTo failed on "${label}": ${e.message}`);
    return false;
  }
}

async function moveAndClick(page, locator, label, opts = {}) {
  const { postClickDelay = 1600, ...clickOpts } = opts;
  const el = typeof locator === 'string' ? page.locator(locator).first() : locator;
  const visible = await el.isVisible().catch(() => false);
  if (!visible) {
    console.error(`WARNING: moveAndClick skipped - "${label}" not visible`);
    return false;
  }
  try {
    await el.scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    const box = await el.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 18 });
      await page.waitForTimeout(450);
    }
    await el.click(clickOpts);
  } catch (e) {
    console.error(`WARNING: moveAndClick failed on "${label}": ${e.message}`);
    return false;
  }
  await page.waitForTimeout(postClickDelay);
  return true;
}

async function typeSlowly(page, locator, text, label, charDelay = 55) {
  const el = typeof locator === 'string' ? page.locator(locator).first() : locator;
  const visible = await el.isVisible().catch(() => false);
  if (!visible) {
    console.error(`WARNING: typeSlowly skipped - "${label}" not visible`);
    return false;
  }
  await moveAndClick(page, el, label, { postClickDelay: 400 });
  await el.fill('');
  await el.pressSequentially(text, { delay: charDelay });
  await page.waitForTimeout(800);
  return true;
}

(async () => {
  const browser = await launchBrowser();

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
    console.log('Starting Baithak 3-4 Minute Showcase Recording...');

    // =========================================================================
    // SCENE 1: Login & Register Tour
    // =========================================================================
    await page.goto(`${BASE_URL}/login.html`, { waitUntil: 'networkidle' });
    await injectCursor(page);
    await injectSubtitleBar(page);

    await showSubtitle(page, '☕ Welcome to Baithak (बैठक) — Golden-Hour Indian Community', 3000);
    await moveCursorTo(page, '.auth-showcase', 'Sunset Artwork Showcase', 2500);

    await showSubtitle(page, 'Scene 1: New Creator Registration & 1-Click Demo Login', 2500);
    await moveAndClick(page, 'a[href="register.html"]', 'Visit Register Page', { postClickDelay: 1200 });
    await page.waitForLoadState('networkidle');
    await injectCursor(page);
    await injectSubtitleBar(page);
    await showSubtitle(page, 'Join Baithak — Clean, Warm Onboarding for Indian Builders', 3000);

    await moveAndClick(page, 'a[href="login.html"]', 'Return to Login Page', { postClickDelay: 1200 });
    await page.waitForLoadState('networkidle');
    await injectCursor(page);
    await injectSubtitleBar(page);
    await showSubtitle(page, 'Signing in with 1-Click Demo Login as Aarav Sharma', 2200);

    const aaravBtn = page.locator('.demo-login-btn[data-email="aarav@baithak.in"]');
    await moveAndClick(page, aaravBtn, '1-Click Demo Login (Aarav Sharma)', { postClickDelay: 1000 });
    await page.waitForURL('**/index.html', { timeout: 10000 }).catch(() => {});
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);

    // =========================================================================
    // SCENE 2: Golden-Hour 3-Column Feed Tour
    // =========================================================================
    await injectCursor(page);
    await injectSubtitleBar(page);
    await showSubtitle(page, 'Scene 2: Golden-Hour 3-Column Sabka Feed', 3000);

    await moveCursorTo(page, '.sunset-banner', 'Sunset Banner', 2400);
    await moveCursorTo(page, '.left-rail', 'Left Spaces & Topics Rail', 2400);
    await moveCursorTo(page, '.right-rail', 'Right Creators & Spotlight Rail', 2400);

    for (const y of [450, 950, 1500, 2100]) {
      await page.evaluate((scrollY) => window.scrollTo({ top: scrollY, behavior: 'smooth' }), y);
      await page.waitForTimeout(3000);
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await page.waitForTimeout(2500);

    // =========================================================================
    // SCENE 3: Live Post Search & Topic Filter
    // =========================================================================
    await showSubtitle(page, 'Scene 3: Live Post Search & Chai-Time Topic Filters', 2800);
    await typeSlowly(page, '#feed-search-input', 'Jaipur', 'Live Post Search Input', 75);
    await page.waitForTimeout(3200);

    await moveAndClick(page, '#feed-search-clear', 'Clear Search Filter', { postClickDelay: 2500 });

    const chaiChip = page.locator('.topic-chip[data-topic="Chai"]');
    await moveAndClick(page, chaiChip, 'Filter by Chai Topic', { postClickDelay: 2800 });
    await moveAndClick(page, chaiChip, 'Reset Chai Topic Filter', { postClickDelay: 2500 });

    // =========================================================================
    // SCENE 4: Start a Charcha + Poll + Inline Edit
    // =========================================================================
    await showSubtitle(page, 'Scene 4: Start a Charcha, Chai-Time Poll & Inline Edit', 2800);
    await typeSlowly(
      page,
      '#composer-content',
      'Shaam ki chai ke saath ek quick poll — what fuels your evening code sprint? ☕',
      'Composer Content',
      45
    );
    await page.waitForTimeout(1200);

    await moveAndClick(page, '#toggle-poll-btn', 'Add Poll Button', { postClickDelay: 1400 });
    await typeSlowly(page, '#poll-question', 'Chai ya Filter Kaapi?', 'Poll Question', 50);
    await typeSlowly(page, '#poll-opt-1', 'Masala Chai ☕', 'Poll Option 1', 50);
    await typeSlowly(page, '#poll-opt-2', 'Filter Kaapi 🌅', 'Poll Option 2', 50);
    await typeSlowly(page, '#poll-opt-3', 'Nimbu Paani ✨', 'Poll Option 3', 50);
    await page.waitForTimeout(1200);

    await moveAndClick(page, '#composer-form button[type="submit"]', 'Post to Baithak', { postClickDelay: 3000 });

    await showSubtitle(page, 'Inline Editing Our Newly Published Post', 2400);
    const editBtn = page.locator('.edit-post').first();
    if (await editBtn.isVisible().catch(() => false)) {
      await moveAndClick(page, editBtn, 'Inline Edit Button', { postClickDelay: 1400 });
      await typeSlowly(
        page,
        '.inline-edit-textarea',
        'Shaam ki chai ke saath ek quick poll — what fuels your evening code sprint? ☕✨ (Edited live!)',
        'Inline Edit Textarea',
        35
      );
      const saveEditBtn = page.locator('.inline-post-editor button', { hasText: 'Save' }).first();
      await moveAndClick(page, saveEditBtn, 'Save Inline Edit', { postClickDelay: 2600 });
    }

    // =========================================================================
    // SCENE 5: Indian Reactions, Poll Vote, Comment & Bookmarks
    // =========================================================================
    await showSubtitle(page, 'Scene 5: Poll Voting, Indian Reactions, Comments & Bookmarks', 2800);

    const firstPollBtn = page.locator('.poll-option-btn').first();
    if (await firstPollBtn.isVisible().catch(() => false)) {
      await moveAndClick(page, firstPollBtn, 'Vote on First Poll Option', { postClickDelay: 2400 });
    }

    const reactionPill = page.locator('.reaction-pill').first();
    if (await reactionPill.isVisible().catch(() => false)) {
      await moveAndClick(page, reactionPill, 'Click Reaction Pill', { postClickDelay: 2000 });
    }

    const reactionTrigger = page.locator('.btn-reaction-trigger').first();
    if (await reactionTrigger.isVisible().catch(() => false)) {
      await moveAndClick(page, reactionTrigger, 'Open Reaction Picker', { postClickDelay: 1600 });
      const choiceBtn = page.locator('.reaction-picker-popover .reaction-choice-btn').nth(2);
      if (await choiceBtn.isVisible().catch(() => false)) {
        await moveAndClick(page, choiceBtn, 'Select Indian Reaction', { postClickDelay: 2200 });
      }
    }

    const commentInput = page.locator('.comment-form input').first();
    if (await commentInput.isVisible().catch(() => false)) {
      await typeSlowly(
        page,
        commentInput,
        'Masala Chai with ginger every single evening! 🔥',
        'Comment Input',
        45
      );
      const commentSubmit = page.locator('.comment-form button[type="submit"]').first();
      await moveAndClick(page, commentSubmit, 'Submit Comment', { postClickDelay: 2500 });
    }

    const bookmarkBtn = page.locator('.btn-utility', { hasText: 'Save' }).first();
    if (await bookmarkBtn.isVisible().catch(() => false)) {
      await moveAndClick(page, bookmarkBtn, 'Bookmark Post', { postClickDelay: 2400 });
    }

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await page.waitForTimeout(1200);
    await moveAndClick(page, '#tab-saved', 'Saved Tab', { postClickDelay: 3000 });
    await moveAndClick(page, '#tab-feed', 'Following Tab', { postClickDelay: 3000 });
    await moveAndClick(page, '#tab-explore', 'Sabka Feed Tab', { postClickDelay: 2500 });

    // =========================================================================
    // SCENE 6: Follow Creator, Notifications & Ctrl+K
    // =========================================================================
    await showSubtitle(page, 'Scene 6: Following Creators, Notifications & Ctrl+K Spotlight', 2800);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await page.waitForTimeout(1000);

    const followCreatorBtn = page.locator('#suggestions-list .suggestion-item button', { hasText: 'Follow' }).first();
    if (await followCreatorBtn.isVisible().catch(() => false)) {
      await moveAndClick(page, followCreatorBtn, 'Follow Creator in Right Rail', { postClickDelay: 2400 });
    }

    await moveAndClick(page, '#nav-notifications', 'Open Notifications Dropdown', { postClickDelay: 3200 });
    await moveAndClick(page, '#nav-notifications', 'Close Notifications Dropdown', { postClickDelay: 1400 });

    await page.keyboard.press('Control+k');
    await page.waitForTimeout(1400);
    const paletteInput = page.locator('.palette-input');
    if (await paletteInput.isVisible().catch(() => false)) {
      await paletteInput.pressSequentially('Priya', { delay: 80 });
      await page.waitForTimeout(2800);
    }
    await page.keyboard.press('Escape');
    await page.waitForTimeout(1800);

    // =========================================================================
    // SCENE 7: Profile, Chai Score & 30-Day Heatmap
    // =========================================================================
    await showSubtitle(page, "Scene 7: Aarav's Profile, Chai Score & 30-Day Heatmap", 2800);
    const navMyProfile = page.locator('#nav-my-profile');
    if (await navMyProfile.isVisible().catch(() => false)) {
      await moveAndClick(page, navMyProfile, 'My Profile (Header)', { postClickDelay: 1000 });
    } else {
      await moveAndClick(page, '#rail-profile', 'My Profile (Left Rail)', { postClickDelay: 1000 });
    }
    await page.waitForURL('**/profile.html*', { timeout: 10000 }).catch(() => {});
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);

    await injectCursor(page);
    await injectSubtitleBar(page);
    await showSubtitle(page, "Aarav Sharma's Profile — Chai Score & 30-Day Activity Heatmap", 2800);

    const chaiScore = page.locator('#chai-score');
    if (await chaiScore.isVisible().catch(() => false)) {
      await moveCursorTo(page, chaiScore, 'Chai Score Badge', 2200);
    }

    const heatmapGrid = page.locator('#heatmap-grid');
    if (await heatmapGrid.isVisible().catch(() => false)) {
      await heatmapGrid.scrollIntoViewIfNeeded();
      await page.waitForTimeout(3200);
    } else {
      await page.evaluate(() => window.scrollTo({ top: 420, behavior: 'smooth' }));
      await page.waitForTimeout(3200);
    }

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await page.waitForTimeout(2200);

    await showSubtitle(page, '☕ Baithak (बैठक) — Chai, Charcha & Code • Made in India', 3500);
    await showSubtitle(page, '', 0);
    await page.waitForTimeout(1000);

    console.log('Baithak recording sequence completed successfully!');
  } catch (err) {
    console.error('DEMO ERROR:', err);
  } finally {
    await context.close();
    const video = page.video();
    if (video) {
      const src = await video.path();
      const webmDest = path.join(DEMO_DIR, OUTPUT_WEBM);
      const mp4Dest = path.join(DEMO_DIR, OUTPUT_MP4);
      try {
        fs.copyFileSync(src, webmDest);
        console.log('Demo video saved to:', webmDest);
        if (path.resolve(src) !== path.resolve(webmDest)) {
          fs.unlinkSync(src);
        }
        try {
          execFileSync(
            'ffmpeg',
            ['-y', '-i', webmDest, '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4Dest],
            { stdio: 'inherit' }
          );
          console.log('Demo MP4 converted and saved to:', mp4Dest);
        } catch (ffErr) {
          console.warn('ffmpeg conversion skipped or failed:', ffErr.message);
        }
      } catch (e) {
        console.error('Failed to save video output:', e.message);
      }
    }
    await browser.close();
  }
})();
