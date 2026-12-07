import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 匯出成純靜態網站：npm run build 後會產生 out/ 資料夾，可直接拖到 Netlify Drop
  // （靜態匯出不支援 cacheComponents / partialPrefetching，所以這兩項關閉）
  output: "export",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
