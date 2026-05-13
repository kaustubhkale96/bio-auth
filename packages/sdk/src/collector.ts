import type { BehaviorEvent } from '@behave-bio/shared-types';
import { filterEvent, buildTarget } from './privacy';

type EnqueueFn = (event: BehaviorEvent) => void;

const THROTTLE_MS = 50;
const THROTTLE_PX = 3;

export class EventCollector {
  private sessionId: string;
  private enqueue: EnqueueFn;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private lastMouseTs = 0;
  private lastKeydownTs = 0;
  private handlers: Array<[string, EventListener]> = [];

  constructor(sessionId: string, enqueue: EnqueueFn) {
    this.sessionId = sessionId;
    this.enqueue = enqueue;
  }

  start(): void {
    this.on('mousemove', this.handleMouseMove.bind(this));
    this.on('click', this.handleClick.bind(this));
    this.on('mousedown', this.handleMouseDown.bind(this));
    this.on('mouseup', this.handleMouseUp.bind(this));
    this.on('scroll', this.handleScroll.bind(this), { passive: true });
    this.on('keydown', this.handleKeydown.bind(this));
    this.on('keyup', this.handleKeyup.bind(this));
    this.on('focus', this.handleFocusBlur.bind(this), true);
    this.on('blur', this.handleFocusBlur.bind(this), true);
    this.on('visibilitychange', this.handleVisibility.bind(this));
    this.on('resize', this.handleResize.bind(this));
  }

  stop(): void {
    for (const [type, handler] of this.handlers) {
      window.removeEventListener(type, handler, true);
      document.removeEventListener(type, handler, true);
    }
    this.handlers = [];
  }

  private on(
    type: string,
    handler: EventListener,
    captureOrOptions?: boolean | AddEventListenerOptions
  ): void {
    const target = type === 'visibilitychange' ? document : window;
    target.addEventListener(type, handler, captureOrOptions);
    this.handlers.push([type, handler]);
  }

  private emit(event: BehaviorEvent): void {
    this.enqueue(filterEvent(event));
  }

  private handleMouseMove(e: Event): void {
    const me = e as MouseEvent;
    const now = Date.now();

    const dx = me.clientX - this.lastMouseX;
    const dy = me.clientY - this.lastMouseY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const elapsed = now - this.lastMouseTs;

    if (elapsed < THROTTLE_MS && distance < THROTTLE_PX) return;

    const velocity = elapsed > 0 ? distance / elapsed : 0;

    this.emit({
      sessionId: this.sessionId,
      type: 'mousemove',
      ts: now,
      x: me.clientX,
      y: me.clientY,
      dx,
      dy,
      velocity,
    });

    this.lastMouseX = me.clientX;
    this.lastMouseY = me.clientY;
    this.lastMouseTs = now;
  }

  private handleClick(e: Event): void {
    const me = e as MouseEvent;
    this.emit({
      sessionId: this.sessionId,
      type: 'click',
      ts: Date.now(),
      x: me.clientX,
      y: me.clientY,
      button: me.button,
      target: me.target ? buildTarget(me.target as Element) : 'unknown',
    });
  }

  private handleMouseDown(e: Event): void {
    const me = e as MouseEvent;
    this.emit({
      sessionId: this.sessionId,
      type: 'mousedown',
      ts: Date.now(),
      x: me.clientX,
      y: me.clientY,
      button: me.button,
    });
  }

  private handleMouseUp(e: Event): void {
    const me = e as MouseEvent;
    this.emit({
      sessionId: this.sessionId,
      type: 'mouseup',
      ts: Date.now(),
      x: me.clientX,
      y: me.clientY,
      button: me.button,
    });
  }

  private handleScroll(_e: Event): void {
    this.emit({
      sessionId: this.sessionId,
      type: 'scroll',
      ts: Date.now(),
      deltaY: window.scrollY - (this._lastScrollY ?? window.scrollY),
      scrollY: window.scrollY,
    });
    this._lastScrollY = window.scrollY;
  }
  private _lastScrollY = 0;

  private handleKeydown(e: Event): void {
    const ke = e as KeyboardEvent;
    this.lastKeydownTs = Date.now();
    this.emit({
      sessionId: this.sessionId,
      type: 'keydown',
      ts: this.lastKeydownTs,
      keyCategory: categorizeKey(ke.code),
    });
  }

  private handleKeyup(e: Event): void {
    const ke = e as KeyboardEvent;
    const now = Date.now();
    this.emit({
      sessionId: this.sessionId,
      type: 'keyup',
      ts: now,
      keyCategory: categorizeKey(ke.code),
      flightTime: this.lastKeydownTs > 0 ? now - this.lastKeydownTs : undefined,
    });
  }

  private handleFocusBlur(e: Event): void {
    const fe = e as globalThis.FocusEvent;
    const targetTag = fe.target instanceof Element ? fe.target.tagName.toLowerCase() : 'unknown';
    this.emit({
      sessionId: this.sessionId,
      type: e.type as 'focus' | 'blur',
      ts: Date.now(),
      targetTag,
    });
  }

  private handleVisibility(): void {
    this.emit({
      sessionId: this.sessionId,
      type: 'visibilitychange',
      ts: Date.now(),
      hidden: document.hidden,
    });
  }

  private handleResize(): void {
    this.emit({
      sessionId: this.sessionId,
      type: 'resize',
      ts: Date.now(),
      width: window.innerWidth,
      height: window.innerHeight,
    });
  }
}

function categorizeKey(code: string): 'alpha' | 'digit' | 'special' | 'control' | 'arrow' | 'other' {
  if (/^Key[A-Z]$/.test(code)) return 'alpha';
  if (/^Digit\d$/.test(code) || /^Numpad\d$/.test(code)) return 'digit';
  if (/^Arrow/.test(code)) return 'arrow';
  if (['Backspace', 'Delete', 'Enter', 'Tab', 'Escape', 'Space'].includes(code)) return 'control';
  if (/^(Shift|Control|Alt|Meta|CapsLock)/.test(code)) return 'special';
  return 'other';
}
