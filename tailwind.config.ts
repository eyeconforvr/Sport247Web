import type { Config } from 'tailwindcss';
import { tokens, tailwindColors } from './src/theme/tokens';
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: tailwindColors,
    fontFamily: tokens.fontFamily,
    fontSize: tokens.fontSize,
    spacing: tokens.spacing,
    borderRadius: tokens.borderRadius,
    boxShadow: tokens.boxShadow,
    extend: {
      gridTemplateColumns: { scoreboard: tokens.layout.scoreboard },
      transitionDuration: { fast: `${tokens.motion.fast}ms` },
      maxWidth: { content: tokens.layout.maxContent },
    },
  },
  plugins: [],
} satisfies Config;
