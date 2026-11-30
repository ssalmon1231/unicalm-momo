import type { NextConfig } from "next";

// Lưu ý: tắt cacheComponents/partialPrefetching (mặc định của create-next-app 16.4)
// để cả nhóm làm theo mô hình App Router quen thuộc; app này chủ yếu là client component + API route.
const nextConfig: NextConfig = {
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
