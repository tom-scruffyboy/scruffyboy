/** @type {import('next').NextConfig} */
const nextConfig = {
  // Product/upload images are rendered with plain <img> in Phase 1 (plumbing,
  // not design), so no next/image remote config is needed yet. Add it in P2.
  reactStrictMode: true,
};

export default nextConfig;
