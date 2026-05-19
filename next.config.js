/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  typescript: {
    ignoreBuildErrors: false,
  },
  output: undefined, // Let Vercel handle output mode
};

module.exports = nextConfig;
