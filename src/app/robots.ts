import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** The demo screens stay crawlable so their `noindex` can be read. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE_URL}/sitemap.xml` };
}
