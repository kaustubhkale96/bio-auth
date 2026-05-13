import type { BehaviorEvent } from '@behave-bio/shared-types';

// Hard allowlist of fields permitted per event type.
// Any field not in this list is dropped — no exceptions.
const ALLOWED_FIELDS: Record<string, Set<string>> = {
  mousemove: new Set(['sessionId', 'type', 'ts', 'x', 'y', 'dx', 'dy', 'velocity']),
  click: new Set(['sessionId', 'type', 'ts', 'x', 'y', 'button', 'target']),
  mousedown: new Set(['sessionId', 'type', 'ts', 'x', 'y', 'button']),
  mouseup: new Set(['sessionId', 'type', 'ts', 'x', 'y', 'button']),
  keydown: new Set(['sessionId', 'type', 'ts', 'keyCategory']),
  keyup: new Set(['sessionId', 'type', 'ts', 'keyCategory', 'flightTime']),
  scroll: new Set(['sessionId', 'type', 'ts', 'deltaY', 'scrollY']),
  focus: new Set(['sessionId', 'type', 'ts', 'targetTag']),
  blur: new Set(['sessionId', 'type', 'ts', 'targetTag']),
  visibilitychange: new Set(['sessionId', 'type', 'ts', 'hidden']),
  resize: new Set(['sessionId', 'type', 'ts', 'width', 'height']),
};

// Input elements whose target should be masked (contain user values)
const SENSITIVE_TAG_NAMES = new Set(['INPUT', 'TEXTAREA', 'SELECT', 'DATALIST']);

export function filterEvent(event: BehaviorEvent): BehaviorEvent {
  const allowed = ALLOWED_FIELDS[event.type];
  if (!allowed) return event;

  const filtered: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in event) {
      filtered[key] = (event as Record<string, unknown>)[key];
    }
  }

  // Scrub target: keep only tagName + id, never value/text content
  if ('target' in filtered && typeof filtered['target'] === 'string') {
    filtered['target'] = sanitizeTarget(filtered['target'] as string);
  }

  return filtered as BehaviorEvent;
}

function sanitizeTarget(raw: string): string {
  // raw is tagName#id.class — strip anything that could be value
  const parts = raw.split(/[#.]/)[0].toUpperCase();
  if (SENSITIVE_TAG_NAMES.has(parts)) {
    return parts.toLowerCase(); // drop id/class from sensitive elements
  }
  return raw.slice(0, 80); // hard length cap
}

export function buildTarget(el: Element): string {
  const tag = el.tagName.toLowerCase();
  if (SENSITIVE_TAG_NAMES.has(el.tagName)) {
    return tag; // never include id/class for sensitive inputs
  }
  const id = el.id ? `#${el.id.slice(0, 30)}` : '';
  const cls = el.className
    ? `.${String(el.className).split(' ').slice(0, 2).join('.')}`
    : '';
  return `${tag}${id}${cls}`.slice(0, 80);
}
