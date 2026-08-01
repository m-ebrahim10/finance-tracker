/** @type {import('next').NextConfig} */
const nextConfig = {
  // pdf-parse uses Node APIs; keep it out of the Next bundler
  serverExternalPackages: ["pdf-parse"],
};

export default nextConfig;
