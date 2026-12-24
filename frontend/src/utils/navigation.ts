export interface NavResolveItem {
  id: string;
  path: string;
}

/**
 * Deterministic single-active-item resolver across all portals.
 * Uses location.pathname + location.search so sibling items sharing a base
 * pathname with different query parameters never highlight simultaneously.
 */
export function resolveActiveNavId(
  currentPathname: string,
  currentSearch: string,
  items: NavResolveItem[]
): string | null {
  const normPath = currentPathname.replace(/\/+$/, '') || '/';
  const currentParams = new URLSearchParams(currentSearch);

  let bestId: string | null = null;
  let bestScore = -1;

  for (const item of items) {
    const [rawItemPath, rawItemQuery = ''] = item.path.split('?');
    const itemPath = rawItemPath.replace(/\/+$/, '') || '/';
    const itemParams = new URLSearchParams(rawItemQuery);
    const itemParamEntries = Array.from(itemParams.entries());

    // Check if query params on the item match the current URL
    let queryMatches = true;
    for (const [k, v] of itemParamEntries) {
      if (currentParams.get(k) !== v) {
        queryMatches = false;
        break;
      }
    }
    if (!queryMatches) continue;

    if (normPath === itemPath) {
      // Exact pathname match: prefer items whose query params specifically match
      const score = 1000 + itemParamEntries.length * 100;
      if (score > bestScore) {
        bestScore = score;
        bestId = item.id;
      }
    } else if (itemPath !== '/' && normPath.startsWith(`${itemPath}/`) && itemParamEntries.length === 0) {
      // Nested detail route (e.g. /app/subscription/checkout -> /app/subscription)
      const score = 100 + itemPath.length;
      if (score > bestScore) {
        bestScore = score;
        bestId = item.id;
      }
    }
  }

  return bestId;
}
