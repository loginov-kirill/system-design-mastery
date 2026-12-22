// Page titles and descriptions. Shared by the SPA (src/App.jsx) and the build-time
// prerenderer (scripts/prerender-seo-meta.mjs) so both always emit the same strings.

export const SITE_ORIGIN = 'https://systemblocks.dev';

export const DEFAULT_TITLE =
  'SystemBlocks.dev: Interactive System Design & AI Architecture Simulator';
export const DEFAULT_DESC =
  'Master System Design and AI Engineering visually with 136+ live interactive simulations for distributed systems, databases, caching, consensus, and LLM architectures.';

export const WHITEBOARD_TITLE = 'System Design Whiteboard Sandbox | SystemBlocks.dev';
export const WHITEBOARD_DESC =
  'Design, simulate, and animate custom distributed system architectures with live packet flows in the SystemBlocks interactive whiteboard.';

export function labPageTitle(labTitle) {
  return `${labTitle}: Interactive Simulator | SystemBlocks.dev`;
}

export function canonicalUrl(path) {
  return `${SITE_ORIGIN}${path === '/' ? '/' : path}`;
}
