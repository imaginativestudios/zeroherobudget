import { PUBLIC_ROUTE_META, type PublicRoutePath } from "./publicRouteMeta";

const SITE_URL = "https://zeroherobudget.com";

const isPublicPath = (path: string): path is PublicRoutePath => path in PUBLIC_ROUTE_META;

/**
 * Title, description and URL for the page at `pathname`, sent with the page's
 * HTML so link-preview crawlers (which do not run JavaScript) describe the
 * page that was shared. Paths outside PUBLIC_ROUTE_META get the home page's.
 */
export function publicRouteHead(pathname: string) {
  const trimmed = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const path: PublicRoutePath = isPublicPath(trimmed) ? trimmed : "/";
  const { title, description } = PUBLIC_ROUTE_META[path];
  const url = path === "/" ? SITE_URL : `${SITE_URL}${path}`;
  return { title, description, url };
}
