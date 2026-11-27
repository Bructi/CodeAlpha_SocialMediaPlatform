/**
 * Tech Avatar Engine
 * Generates deterministic, theme-matched SVG avatars and handles image fallback.
 */

export function getFallbackAvatar(name = 'User') {
  const cleanName = (name || 'User').trim();
  const initials = cleanName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'U';

  const palettes = [
    ['#4f46e5', '#7c3aed'], // Indigo -> Violet (Linear)
    ['#2563eb', '#06b6d4'], // Electric Blue -> Cyan
    ['#059669', '#10b981'], // Emerald
    ['#d97706', '#f59e0b'], // Amber
    ['#e11d48', '#f43f5e'], // Crimson -> Rose
    ['#6366f1', '#a855f7'], // Lavender Tech
  ];

  let hash = 0;
  for (let i = 0; i < cleanName.length; i++) {
    hash = cleanName.charCodeAt(i) + ((hash << 5) - hash);
  }
  const [c1, c2] = palettes[Math.abs(hash) % palettes.length];

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <defs>
      <linearGradient id="g_${Math.abs(hash)}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}" />
        <stop offset="100%" stop-color="${c2}" />
      </linearGradient>
    </defs>
    <rect width="100" height="100" rx="50" fill="url(#g_${Math.abs(hash)})" />
    <circle cx="50" cy="50" r="48" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2" />
    <text x="50" y="55" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, sans-serif" font-size="36" font-weight="700" fill="#ffffff" text-anchor="middle" dominant-baseline="central">${initials}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function resolveAvatar(url, name = 'User') {
  if (url && url.trim().length > 0 && !url.includes('pravatar.cc')) {
    return url.trim();
  }
  return getFallbackAvatar(name);
}

// Bind to window for inline onerror handlers
if (typeof window !== 'undefined') {
  window.getFallbackAvatar = getFallbackAvatar;
  window.resolveAvatar = resolveAvatar;
}
