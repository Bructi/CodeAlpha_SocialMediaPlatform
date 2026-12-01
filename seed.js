const bcrypt = require('bcryptjs');
const db = require('./config/db');

async function seedDatabase(options = {}) {
  const { reset = false } = options;
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;

  if (userCount > 0 && !reset) {
    return;
  }

  if (reset) {
    db.exec(`
      DELETE FROM poll_votes;
      DELETE FROM bookmarks;
      DELETE FROM notifications;
      DELETE FROM post_likes;
      DELETE FROM followers;
      DELETE FROM comments;
      DELETE FROM posts;
      DELETE FROM users;
    `);
  }

  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash('password123', salt);

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, password_hash, bio, avatar_url, tech_stack, status_text) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );

  const users = [
    insertUser.run(
      'Aarav Sharma',
      'aarav@baithak.in',
      hash,
      'Full-stack builder from Bengaluru. Crafting fast web apps, sipping masala chai by the window, and mentoring indie devs.',
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=256&h=256&q=80',
      'TypeScript, Node.js, React, SQLite, Tailwind, UPI APIs',
      '☕ Adrak chai & shipping v2.0'
    ),
    insertUser.run(
      'Priya Nair',
      'priya@baithak.in',
      hash,
      'Product Designer in Kochi. Obsessed with warm Indian colour palettes, accessible typography, and Carnatic lo-fi beats.',
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&h=256&q=80',
      'Figma, Design Systems, CSS, Framer, Accessibility',
      '🌅 Designing golden-hour UI'
    ),
    insertUser.run(
      'Rohan Deshmukh',
      'rohan@baithak.in',
      hash,
      'Systems & backend engineer from Pune. Writing Rust & Go, tweaking Neovim dotfiles, and brewing strong South Indian filter coffee.',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&h=256&q=80',
      'Go, Rust, PostgreSQL, Redis, Docker, Linux',
      '⚡ Optimizing SQLite batch queries'
    ),
    insertUser.run(
      'Ananya Verma',
      'ananya@baithak.in',
      hash,
      'Creative technologist & writer in Jaipur. Mixing generative art, storytelling, and cozy evening journaling.',
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&h=256&q=80',
      'Three.js, Canvas API, Python, Markdown, WebGL',
      '✨ Sketching by the sunset window'
    ),
    insertUser.run(
      'Kabir Malhotra',
      'kabir@baithak.in',
      hash,
      'Indie founder from Gurugram. Building tools for Indian creators, open-source communities, and weekend hackathons.',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&h=256&q=80',
      'Next.js, Express, Playwright, Growth, Product',
      '🚀 Hosting Friday Baithak'
    ),
  ];

  const userIds = users.map(u => u.lastInsertRowid);

  const insertPost = db.prepare(
    'INSERT INTO posts (user_id, content, image_url, poll_data) VALUES (?, ?, ?, ?)'
  );

  const samplePoll = JSON.stringify({
    question: 'Evening coding session — what is in your cup right now?',
    options: ['Adrak Masala Chai ☕', 'South Indian Filter Kaapi 🤎', 'Nimbu Pani / Cold Brew 🍋'],
  });

  const posts = [
    insertPost.run(
      userIds[0],
      'Shaam ki chai, khuli khidki, aur clean code — nothing beats golden hour in Bengaluru! Just shipped our batched feed API so zero N+1 queries hit SQLite.\n\n```js\nconst feed = enrichPosts(posts, req.user.id);\n// 10x faster, bilkul makkhan!\n```',
      '',
      ''
    ),
    insertPost.run(
      userIds[1],
      'Replaced cold grey dashboards with warm parchment, kesar-saffron accents, and twilight indigo headers. Indian software deserves warmth and soul, not sterile templates. ✨',
      '/assets/sunset-window.jpg',
      ''
    ),
    insertPost.run(
      userIds[2],
      'Quick poll for the Baithak crew before tonight’s sprint 👇',
      '',
      samplePoll
    ),
    insertPost.run(
      userIds[3],
      'Jaipur rooftops at 6:15 PM feel like a painting. Wrote 3 pages in my notebook before opening the laptop — best way to clear mental cache.',
      '',
      ''
    ),
    insertPost.run(
      userIds[4],
      'Reminder for every student & indie builder: ship small, share openly, and help one junior dev this week. Swagat hai sabka Baithak pe! 🙏',
      '',
      ''
    ),
  ];

  const postIds = posts.map(p => p.lastInsertRowid);

  const insertComment = db.prepare(
    'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)'
  );

  insertComment.run(postIds[0], userIds[2], 'Bilkul makkhan! Batching IN-queries in SQLite is underrated.');
  insertComment.run(postIds[0], userIds[1], 'Chai + clean architecture = Sukoon ☕');
  insertComment.run(postIds[1], userIds[0], 'This golden-hour palette feels like home. Kamaal kar diya!');
  insertComment.run(postIds[3], userIds[4], 'Analog notebook before code is the real superpower.');

  // Follow relationships
  const insertFollow = db.prepare(
    'INSERT OR IGNORE INTO followers (follower_id, following_id) VALUES (?, ?)'
  );
  insertFollow.run(userIds[0], userIds[1]);
  insertFollow.run(userIds[0], userIds[2]);
  insertFollow.run(userIds[0], userIds[3]);
  insertFollow.run(userIds[1], userIds[0]);
  insertFollow.run(userIds[1], userIds[3]);
  insertFollow.run(userIds[2], userIds[0]);
  insertFollow.run(userIds[3], userIds[1]);
  insertFollow.run(userIds[4], userIds[0]);

  // Reactions
  const insertLike = db.prepare(
    'INSERT OR IGNORE INTO post_likes (user_id, post_id, reaction_type) VALUES (?, ?, ?)'
  );
  insertLike.run(userIds[1], postIds[0], 'fire');
  insertLike.run(userIds[2], postIds[0], 'rocket');
  insertLike.run(userIds[3], postIds[0], 'star');
  insertLike.run(userIds[0], postIds[1], 'star');
  insertLike.run(userIds[3], postIds[1], 'insight');
  insertLike.run(userIds[0], postIds[3], 'star');

  // Initial poll vote
  const insertVote = db.prepare(
    'INSERT OR IGNORE INTO poll_votes (post_id, user_id, option_index) VALUES (?, ?, ?)'
  );
  insertVote.run(postIds[2], userIds[0], 0);
  insertVote.run(postIds[2], userIds[2], 1);

  console.log('Baithak Indian seed data loaded successfully.');
}

module.exports = { seedDatabase };

if (require.main === module) {
  const reset = process.argv.includes('--reset');
  seedDatabase({ reset }).catch(err => {
    console.error('Seed error:', err.message);
    process.exit(1);
  });
}
