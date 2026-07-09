import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#1f2326",
        paper: "#f4f6f3",
        panel: "#ffffff",
        line: "#d7dee0",
        accent: "#2f6f73",
        rust: "#a24d35",
        plum: "#6d5a8d",
        mist: "#e9eef0"
      }
    }
  },
  plugins: []
};

export default config;
