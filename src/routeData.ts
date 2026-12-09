import { defineRouteMiddleware } from "@astrojs/starlight/route-data";
import type { StarlightRouteData } from "@astrojs/starlight/route-data";

type SidebarEntry = StarlightRouteData["sidebar"][number];

/** Whether a sidebar entry is the current page or contains it. */
function containsCurrentPage(entry: SidebarEntry): boolean {
  if (entry.type === "link") return entry.isCurrent;
  return entry.entries.some(containsCurrentPage);
}

/**
 * Keeps only the top-level section that contains the current page, so the
 * sidebar switches with the visited section instead of listing every
 * product at once. Pages outside the sidebar (the overview, 404) keep the
 * full sidebar.
 */
export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;

  const currentSection = route.sidebar.find(containsCurrentPage);
  if (currentSection?.type === "group") {
    // Show the section's entries directly so there is no redundant
    // collapsible root node above them.
    route.sidebar = currentSection.entries;
  }
});
