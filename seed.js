const bcrypt = require('bcryptjs');
const db = require('./config/db');

async function seedDatabase() {
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;

  // Only seed when the database is empty
  if (userCount > 0) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash('password123', salt);

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, password_hash, bio, avatar_url, tech_stack, status_text) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );

  const users = [
    insertUser.run(
      'Alex Rivera',
      'alex@example.com',
      hash,
      'Design lead & systems architect. Obsessed with micro-interactions, type systems, and human-first software.',
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&h=256&q=80',
      'TypeScript, React, Next.js, Figma, TailwindCSS, WebGL',
      '🟢 Shipping v2.4 // Design Systems'
    ),
    insertUser.run(
      'Sam Chen',
      'sam@example.com',
      hash,
      'Distributed systems engineer. Writing Rust and Go. Keyboards, terminal dotfiles, and open protocols.',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&h=256&q=80',
      'Go, Rust, Docker, Kubernetes, PostgreSQL, SQLite, Redis',
      '⚡ Benchmarking async Rust runtime'
    ),
    insertUser.run(
      'Jordan Lee',
      'jordan@example.com',
      hash,
      'Creative technologist, shader enthusiast, and generative artist. Exploring AI-augmented workflows.',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=256&h=256&q=80',
      'Three.js, GLSL, WebGPU, Python, PyTorch, Canvas API',
      '🎨 Shaders & generative UI prototypes'
    ),
    insertUser.run(
      'Taylor Kim',
      'taylor@example.com',
      hash,
      'Product engineer & developer tooling advocate. Building high-leverage workflows for builders.',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&h=256&q=80',
      'Node.js, Express, Vitest, CI/CD, GraphQL, Electron',
      '🔍 Reviewing PRs & developer tooling'
    ),
  ];

  const userIds = users.map(u => u.lastInsertRowid);

  const insertPost = db.prepare(
    'INSERT INTO posts (user_id, content, image_url) VALUES (?, ?, ?)'
  );

  const posts = [
    insertPost.run(
      userIds[0],
      'Just shipped a new design system. Feels good to see it come together.',
      ''
    ),
    insertPost.run(
      userIds[1],
      'Late night debugging session. The bug was a missing semicolon. Of course it was.',
      ''
    ),
    insertPost.run(
      userIds[2],
      'New sketchbook page. Trying to draw with my non-dominant hand today.',
      ''
    ),
    insertPost.run(
      userIds[3],
      'Typography tip: line length matters. Keep it under 80 characters for readability.',
      ''
    ),
  ];

  const postIds = posts.map(p => p.lastInsertRowid);

  const insertComment = db.prepare(
    'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)'
  );

  insertComment.run(postIds[0], userIds[1], 'Looks great! Love the direction.');
  insertComment.run(postIds[1], userIds[0], 'We have all been there. ☕');
  insertComment.run(postIds[2], userIds[3], 'This is beautiful. Keep going.');
  insertComment.run(postIds[3], userIds[1], 'Such a simple rule, so often ignored.');

  // Follow relationships
  const insertFollow = db.prepare(
    'INSERT OR IGNORE INTO followers (follower_id, following_id) VALUES (?, ?)'
  );
  insertFollow.run(userIds[0], userIds[1]); // Alex follows Sam
  insertFollow.run(userIds[0], userIds[2]); // Alex follows Jordan
  insertFollow.run(userIds[1], userIds[3]); // Sam follows Taylor
  insertFollow.run(userIds[2], userIds[0]); // Jordan follows Alex
  insertFollow.run(userIds[3], userIds[0]); // Taylor follows Alex

  // Likes
  const insertLike = db.prepare(
    'INSERT OR IGNORE INTO post_likes (user_id, post_id) VALUES (?, ?)'
  );
  insertLike.run(userIds[1], postIds[0]); // Sam likes Alex's post
  insertLike.run(userIds[2], postIds[0]); // Jordan likes Alex's post
  insertLike.run(userIds[0], postIds[1]); // Alex likes Sam's post
  insertLike.run(userIds[3], postIds[3]); // Taylor likes Taylor's own post

  console.log('Database seeded successfully.');
}

module.exports = { seedDatabase };

// Run seed when executed directly
if (require.main === module) {
  seedDatabase().catch(err => {
    console.error('Seed error:', err.message);
    process.exit(1);
  });
}
