import type { APIRoute } from "astro";
import { getSiteUrl } from "../lib/sitemap";

export const GET: APIRoute = ({ site }) => {
  return new Response(
    [
      "User-agent: *",
      "Allow: /",
      "",
      `Sitemap: ${getSiteUrl("/sitemap.xml", site)}`,
      `Sitemap: ${getSiteUrl("/sitemap-google.xml", site)}`,
      `Sitemap: ${getSiteUrl("/sitemap.txt", site)}`
    ].join("\n"),
    {
      headers: {
        "Content-Type": "text/plain; charset=utf-8"
      }
    }
  );
};
