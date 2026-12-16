/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // Ant Design ships its own reset; disabling preflight avoids style conflicts.
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        canvas: '#0b1622',
        sidebar: '#08111b',
        navy: '#123147',
        surface: '#ffffff',
        surfaceAlt: '#f3f7f9',
        line: '#dbe4ec',
        ink: '#16283a',
        muted: '#5d7286',
        accent: {
          DEFAULT: '#0f8f8f',
          dark: '#0a6b6b',
          light: '#e4f4f3',
        },
        evidence: {
          a: '#1f7a4d',
          b: '#1f5f9e',
          c: '#6b4fa1',
          d: '#b06f00',
          e: '#a44a1d',
          f: '#0f7a8a',
          g: '#7a8591',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 32, 48, 0.06), 0 8px 24px rgba(15, 32, 48, 0.06)',
        panel: '0 12px 32px rgba(5, 15, 25, 0.18)',
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', '"Noto Sans SC"', '"PingFang SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', '"SFMono-Regular"', 'ui-monospace', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
};
