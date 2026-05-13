export interface ClientHeuristics {
  webdriver: boolean;
  headlessUA: boolean;
}

export function detectClientHeuristics(): ClientHeuristics {
  const nav = navigator as unknown as Record<string, unknown>;
  const ua = navigator.userAgent.toLowerCase();

  return {
    webdriver: Boolean(nav['webdriver']),
    headlessUA:
      ua.includes('headless') ||
      ua.includes('phantomjs') ||
      ua.includes('slimerjs'),
  };
}
