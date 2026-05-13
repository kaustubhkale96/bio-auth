export interface BaseEvent {
  sessionId: string;
  ts: number; // Unix ms timestamp
}

export interface MouseMoveEvent extends BaseEvent {
  type: 'mousemove';
  x: number;
  y: number;
  dx: number;
  dy: number;
  velocity: number;
}

export interface ClickEvent extends BaseEvent {
  type: 'click';
  x: number;
  y: number;
  button: number;
  target: string; // tagName#id.class (no values)
}

export interface MouseDownEvent extends BaseEvent {
  type: 'mousedown';
  x: number;
  y: number;
  button: number;
}

export interface MouseUpEvent extends BaseEvent {
  type: 'mouseup';
  x: number;
  y: number;
  button: number;
}

export interface KeyTimingEvent extends BaseEvent {
  type: 'keydown' | 'keyup';
  keyCategory: 'alpha' | 'digit' | 'special' | 'control' | 'arrow' | 'other';
  flightTime?: number; // ms since last keydown (keyup only)
}

export interface ScrollEvent extends BaseEvent {
  type: 'scroll';
  deltaY: number;
  scrollY: number;
}

export interface FocusEvent extends BaseEvent {
  type: 'focus' | 'blur';
  targetTag: string; // tagName only
}

export interface VisibilityEvent extends BaseEvent {
  type: 'visibilitychange';
  hidden: boolean;
}

export interface ResizeEvent extends BaseEvent {
  type: 'resize';
  width: number;
  height: number;
}

export type BehaviorEvent =
  | MouseMoveEvent
  | ClickEvent
  | MouseDownEvent
  | MouseUpEvent
  | KeyTimingEvent
  | ScrollEvent
  | FocusEvent
  | VisibilityEvent
  | ResizeEvent;

export interface EventBatch {
  sessionId: string;
  apiKey: string;
  events: BehaviorEvent[];
  sessionMeta?: {
    webdriver: boolean;
    userAgent: string;
    userId?: string;
    hostname?: string;
    viewport: { width: number; height: number };
    startedAt: number;
    headlessUA?: boolean;
  };
}
