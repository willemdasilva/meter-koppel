import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "#1e3a5f", foreground: "#ffffff" },
        success: { DEFAULT: "#16a34a", foreground: "#ffffff" },
        warning: { DEFAULT: "#ca8a04", foreground: "#1a1a1a" },
        destructive: { DEFAULT: "#dc2626", foreground: "#ffffff" },
      },
    },
  },
  plugins: [],
};

export default config;
