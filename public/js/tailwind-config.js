/* Tailwind CDN Theme Configuration — Baithak Golden-Hour & Twilight */
if (typeof tailwind !== 'undefined') {
  tailwind.config = {
    corePlugins: {
      preflight: false,
    },
    theme: {
      extend: {
        colors: {
          canvas: '#fdf7ee',
          linen: '#fffcf7',
          sand: '#f6ead9',
          twilight: '#131b2e',
          espresso: '#261912',
          kesar: '#e05a1b',
          gold: '#f59e0b',
        },
        fontFamily: {
          display: ['Fraunces', 'Georgia', 'serif'],
          sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
          mono: ['JetBrains Mono', 'monospace'],
        },
      },
    },
  };
}
