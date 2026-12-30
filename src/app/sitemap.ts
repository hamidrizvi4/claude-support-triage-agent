import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Only the intro page: the queue and dashboard are demo screens, marked noindex. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/` }];
}
