/**
 * Normalizes keyboard + multi-touch pointer gestures into gameplay intents.
 *
 * Keyboard: Space / ArrowUp / W = jump (hold for full height), ArrowDown / S = duck.
 * Touch canvas: press fires an immediate jump on pointerdown (or touchstart fallback)
 * with preventDefault — never click — and holding gives a higher jump. Dragging down
 * converts that gesture to duck until release; a slow swipe that already started a
 * jump sets swipeCancelJump so the engine can snap into a grounded duck. Early taps
 * are buffered by GAME.JUMP_BUFFER in the engine so they fire the moment the player lands.
 */

const JUMP_CODES = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK_CODES = new Set(['ArrowDown', 'KeyS']);
const MIN_JUMP_HOLD_MS = 95;
// Browsers fire pointerdown + touchstart for the same finger; handle once, immediately.
const TOUCH_DEDUP_MS = 80;

const nowMs = () =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

function isEditableTarget(target) {
  if (!target || typeof target !== 'object') return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return Boolean(target.isContentEditable);
}

export class InputController {
  constructor() {
    this.enabled = false;
    this.canvas = null;

    this.jumpKeys = new Set();
    this.duckKeys = new Set();
    this.virtualDuck = new Set();
    this.virtualJump = new Set();

    /** @type {Map<number, {id:number,startX:number,startY:number,mode:'jump'|'duck',pointerType:string}>} */
    this.pointers = new Map();
    this.jumpPointers = new Set();
    this.duckPointers = new Set();

    /** Touch-event fallback (used when touchstart arrives without a pointerdown). */
    this.touches = new Map();
    this.jumpTouches = new Set();
    this.duckTouches = new Set();

    this.jumpPressed = false;
    this.jumpHoldUntil = 0;
    this.swipeCancelJump = false;
    this.lastTouchPointerAt = -Infinity;
    this.lastTouchStartAt = -Infinity;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onPointerCancel = this._onPointerCancel.bind(this);
    this._onLostCapture = this._onLostCapture.bind(this);
    this._onTouchStart = this._onTouchStart.bind(this);
    this._onTouchMove = this._onTouchMove.bind(this);
    this._onTouchEnd = this._onTouchEnd.bind(this);
    this._onTouchCancel = this._onTouchCancel.bind(this);
    this._onContextMenu = this._onContextMenu.bind(this);
    this._onWindowBlur = this._onWindowBlur.bind(this);
  }

  attach(canvas) {
    if (this.canvas) this.detach();
    this.canvas = canvas;
    if (!canvas || typeof window === 'undefined') return;

    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp, { passive: false });
    window.addEventListener('pointermove', this._onPointerMove, { passive: false });
    window.addEventListener('pointerup', this._onPointerUp, { passive: false });
    window.addEventListener('pointercancel', this._onPointerCancel, { passive: false });
    window.addEventListener('blur', this._onWindowBlur);

    canvas.addEventListener('pointerdown', this._onPointerDown, { passive: false });
    canvas.addEventListener('lostpointercapture', this._onLostCapture);
    canvas.addEventListener('contextmenu', this._onContextMenu);
    canvas.addEventListener('touchstart', this._onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', this._onTouchMove, { passive: false });
    canvas.addEventListener('touchend', this._onTouchEnd, { passive: false });
    canvas.addEventListener('touchcancel', this._onTouchCancel, { passive: false });

    // Belt-and-suspenders for mobile browsers: CSS already sets touch-action:none.
    canvas.style.touchAction = 'none';
  }

  detach() {
    const canvas = this.canvas;
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('pointermove', this._onPointerMove);
      window.removeEventListener('pointerup', this._onPointerUp);
      window.removeEventListener('pointercancel', this._onPointerCancel);
      window.removeEventListener('blur', this._onWindowBlur);
    }
    if (canvas) {
      canvas.removeEventListener('pointerdown', this._onPointerDown);
      canvas.removeEventListener('lostpointercapture', this._onLostCapture);
      canvas.removeEventListener('contextmenu', this._onContextMenu);
      canvas.removeEventListener('touchstart', this._onTouchStart);
      canvas.removeEventListener('touchmove', this._onTouchMove);
      canvas.removeEventListener('touchend', this._onTouchEnd);
      canvas.removeEventListener('touchcancel', this._onTouchCancel);
    }
    this.reset();
    this.canvas = null;
  }

  setEnabled(enabled) {
    const next = Boolean(enabled);
    if (next === this.enabled) return;
    this.enabled = next;
    if (!next) this.reset();
  }

  /** Clears all held keys/pointers and pending edge events. */
  reset() {
    this.jumpKeys.clear();
    this.duckKeys.clear();
    this.virtualDuck.clear();
    this.virtualJump.clear();

    this.pointers.clear();
    this.jumpPointers.clear();
    this.duckPointers.clear();
    this.touches.clear();
    this.jumpTouches.clear();
    this.duckTouches.clear();

    this.jumpPressed = false;
    this.jumpHoldUntil = 0;
    this.swipeCancelJump = false;
    this.lastTouchPointerAt = -Infinity;
    this.lastTouchStartAt = -Infinity;
  }

  /* --------------------------- intents --------------------------- */

  consumeJumpPressed() {
    const pressed = this.jumpPressed;
    this.jumpPressed = false;
    return pressed;
  }

  consumeSwipeCancelJump() {
    const cancelled = this.swipeCancelJump;
    this.swipeCancelJump = false;
    return cancelled;
  }

  isJumpHeld() {
    return (
      this.jumpPointers.size > 0 ||
      this.jumpTouches.size > 0 ||
      this.jumpKeys.size > 0 ||
      this.virtualJump.size > 0 ||
      nowMs() < this.jumpHoldUntil
    );
  }

  isDuckHeld() {
    return (
      this.duckKeys.size > 0 ||
      this.duckPointers.size > 0 ||
      this.duckTouches.size > 0 ||
      this.virtualDuck.size > 0
    );
  }

  /** HUD [DUCK ↓] thumb button holds a virtual duck source (set on pointerdown). */
  setVirtualDuck(sourceId, held) {
    if (held) this.virtualDuck.add(sourceId);
    else this.virtualDuck.delete(sourceId);
  }

  /** Optional virtual jump source for future UI buttons. */
  setVirtualJump(sourceId, pressed, held) {
    if (!this.enabled) return;
    if (pressed) {
      this.jumpPressed = true;
      this.jumpHoldUntil = Math.max(this.jumpHoldUntil, nowMs() + MIN_JUMP_HOLD_MS);
    }
    if (held) {
      this.virtualJump.add(sourceId);
    } else {
      this.virtualJump.delete(sourceId);
    }
  }

  /* --------------------------- internals --------------------------- */

  _triggerJumpPress() {
    this.jumpPressed = true;
    // A quick tap still gets a minimum hold so it produces a useful arc, not a twitch.
    this.jumpHoldUntil = Math.max(this.jumpHoldUntil, nowMs() + MIN_JUMP_HOLD_MS);
  }

  _swipeThreshold() {
    const height = this.canvas?.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 600);
    return Math.max(14, 0.025 * height);
  }

  _isDownSwipe(x, y, startX, startY) {
    const dy = y - startY;
    const dx = x - startX;
    return dy > this._swipeThreshold() && dy > Math.abs(dx) * 1.2;
  }

  _convertToDuck(record, jumpSet) {
    if (record.mode === 'jump') {
      jumpSet.delete(record.id);
      this.swipeCancelJump = true;
    }
    record.mode = 'duck';
  }

  _onKeyDown(event) {
    if (!this.enabled) return;
    const isJump = JUMP_CODES.has(event.code);
    const isDuck = DUCK_CODES.has(event.code);
    if (!isJump && !isDuck) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (isEditableTarget(event.target)) return;

    event.preventDefault();
    if (event.repeat) return;

    if (isJump) {
      if (!this.jumpKeys.has(event.code)) {
        this.jumpKeys.add(event.code);
        this._triggerJumpPress();
      }
    } else if (isDuck) {
      this.duckKeys.add(event.code);
    }
  }

  _onKeyUp(event) {
    const isJump = JUMP_CODES.has(event.code);
    const isDuck = DUCK_CODES.has(event.code);
    if (!isJump && !isDuck) return;
    if (this.enabled) event.preventDefault();
    this.jumpKeys.delete(event.code);
    this.duckKeys.delete(event.code);
  }

  _onPointerDown(event) {
    if (!this.enabled || !this.canvas) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (this.pointers.has(event.pointerId)) return;

    event.preventDefault();

    const isTouch = event.pointerType === 'touch';
    if (isTouch) {
      const t = nowMs();
      // Touchstart fallback already handled this press.
      if (t - this.lastTouchStartAt < TOUCH_DEDUP_MS) return;
      this.lastTouchPointerAt = t;
    }

    try {
      this.canvas.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is best-effort (older Safari); window listeners still catch release.
    }

    const pointer = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      mode: 'jump',
      pointerType: event.pointerType || 'mouse',
    };
    this.pointers.set(event.pointerId, pointer);
    this.jumpPointers.add(event.pointerId);
    // Fire immediately on press — no click, no disambiguation delay.
    this._triggerJumpPress();
  }

  _onPointerMove(event) {
    if (!this.enabled) return;
    const pointer = this.pointers.get(event.pointerId);
    if (!pointer || pointer.mode === 'duck') return;

    if (this._isDownSwipe(event.clientX, event.clientY, pointer.startX, pointer.startY)) {
      this._convertToDuck(pointer, this.jumpPointers);
      this.duckPointers.add(pointer.id);
      event.preventDefault();
    }
  }

  _endPointer(event) {
    const pointer = this.pointers.get(event.pointerId);
    if (!pointer) return;
    this.jumpPointers.delete(pointer.id);
    this.duckPointers.delete(pointer.id);
    this.pointers.delete(pointer.id);
  }

  _onPointerUp(event) {
    if (!this.enabled) return;
    this._endPointer(event);
  }

  _onPointerCancel(event) {
    this._endPointer(event);
  }

  _onLostCapture(event) {
    if (this.pointers.has(event.pointerId)) {
      this._endPointer(event);
    }
  }

  /* -------------------- touch-event fallback -------------------- */

  _onTouchStart(event) {
    if (!this.enabled || !this.canvas) return;
    event.preventDefault();

    const t = nowMs();
    // A pointerdown already created the gesture record for this finger.
    if (t - this.lastTouchPointerAt < TOUCH_DEDUP_MS) return;
    this.lastTouchStartAt = t;

    const changed = event.changedTouches || [];
    for (let i = 0; i < changed.length; i += 1) {
      const touch = changed[i];
      if (this.touches.has(touch.identifier)) continue;
      const record = {
        id: touch.identifier,
        startX: touch.clientX,
        startY: touch.clientY,
        mode: 'jump',
      };
      this.touches.set(touch.identifier, record);
      this.jumpTouches.add(touch.identifier);
      this._triggerJumpPress();
    }
  }

  _onTouchMove(event) {
    if (!this.enabled) return;
    const changed = event.changedTouches || [];
    for (let i = 0; i < changed.length; i += 1) {
      const touch = changed[i];
      const record = this.touches.get(touch.identifier);
      if (!record || record.mode === 'duck') continue;
      if (this._isDownSwipe(touch.clientX, touch.clientY, record.startX, record.startY)) {
        this._convertToDuck(record, this.jumpTouches);
        this.duckTouches.add(touch.identifier);
      }
    }
    event.preventDefault();
  }

  _endTouches(event) {
    const changed = event.changedTouches || [];
    for (let i = 0; i < changed.length; i += 1) {
      const id = changed[i].identifier;
      this.jumpTouches.delete(id);
      this.duckTouches.delete(id);
      this.touches.delete(id);
    }
  }

  _onTouchEnd(event) {
    event.preventDefault();
    this._endTouches(event);
  }

  _onTouchCancel(event) {
    this._endTouches(event);
  }

  _onContextMenu(event) {
    event.preventDefault();
  }

  _onWindowBlur() {
    this.reset();
  }
}

export default InputController;
