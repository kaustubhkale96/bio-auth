import type { RiskFactorRecord } from '@behave-bio/shared-types';

export function checkWebdriver(flags: {
  webdriver: boolean;
  headlessUA?: boolean;
}): RiskFactorRecord | null {
  if (!flags.webdriver && !flags.headlessUA) return null;

  return {
    name: 'webdriver_detected',
    weight: 40,
    reason: flags.webdriver
      ? 'navigator.webdriver is true — browser is automation-controlled'
      : 'Headless browser user-agent detected',
    evidence: { webdriver: flags.webdriver, headlessUA: flags.headlessUA ?? false },
  };
}
