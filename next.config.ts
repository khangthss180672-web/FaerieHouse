import type { NextConfig } from "next";

const isGitHubPages = process.env.GITHUB_PAGES_EXPORT === "true";
const isRenderStatic = process.env.RENDER_STATIC_EXPORT === "true";
const repositoryName = process.env.GITHUB_REPOSITORY?.split("/")[1] ?? "FaerieHouse";
const assetPrefix = isGitHubPages ? `/${repositoryName}` : "";

const nextConfig: NextConfig = {
  ...(isGitHubPages || isRenderStatic
    ? {
        output: "export",
        trailingSlash: true,
      }
    : {}),
  ...(isGitHubPages ? { assetPrefix } : {}),
};

export default nextConfig;
