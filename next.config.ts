import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {};

export default nextConfig;

// Disponibiliza os bindings (DB, ARQUIVOS) também no `npm run dev`.
initOpenNextCloudflareForDev();
