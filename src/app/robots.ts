import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/upload", "/message"],
        disallow: ["/api/", "/file/", "/p2p/"],
      },
    ],
    sitemap: "https://desperatedrop.vercel.app/sitemap.xml",
  };
}
