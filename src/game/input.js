/**
 * Normalizes keyboard + multi-touch pointer gestures into gameplay intents.
 *
 * Keyboard: Space / ArrowUp / W = jump (hold for full height), ArrowDown / S = duck.
 * Touch canvas: quick tap = jump, press-and-hold = higher jump, swipe down = duck until release.
 * A short disambiguation window lets downward swipes become ducks without firing a jump first;
 * a slow swipe that started as a jump cancels that early jump and switches to ducking.
 */

const JUMP_CODES = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK_CODES = new Set(['ArrowDown', 'KeyS']);
const TAP_DISAMBIG_MS = 42;
const MIN_JUMP_HOLD_MS = 95;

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

    /** @type {Map<number, {id:number,startX:number,startY:number,mode:'pending'|'jump'|'duck',timer:number|null,pointerType:string}>} */
    this.pointers = new Map();
    this.jumpPointers = new Set();
    this.duckPointers = new Set();

    this.jumpPressed = false;
    this.jumpHoldUntil = 0;
    this.swipeCancelJump = false;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onPointerCancel = this._onPointerCancel.bind(this);
    this._onLostCapture = this._onLostCapture.bind(this);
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

    for (const pointer of this.pointers.values()) {
      if (pointer.timer !== null) clearTimeout(pointer.timer);
    }
    this.pointers.clear();
    this.jumpPointers.clear();
    this.duckPointers.clear();

    this.jumpPressed = false;
    this.jumpHoldUntil = 0;
    this.swipeCancelJump = false;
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
      this.jumpKeys.size > 0 ||
      this.virtualJump.size > 0 ||
      nowMs() < this.jumpHoldUntil
    );
  }

  isDuckHeld() {
    return (
      this.duckKeys.size > 0 ||
      this.duckPointers.size > 0 ||
      this.virtualDuck.size > 0
    );
  }

  /** Future HUD [DUCK ↓] thumb button can hold a virtual duck source. */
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

  _promoteToJump(pointer) {
    if (pointer.mode !== 'pending') return;
    pointer.mode = 'jump';
    this.jumpPointers.add(pointer.id);
    this._triggerJumpPress();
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

    try {
      this.canvas.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is best-effort (older Safari); window listeners still catch release.
    }

    const pointer = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      mode: 'pending',
      timer: null,
      pointerType: event.pointerType || 'mouse',
    };
    this.pointers.set(event.pointerId, pointer);

    if (pointer.pointerType === 'mouse') {
      // Mouse users click to jump; dragging down while held still converts to duck.
      this._promoteToJump(pointer);
    } else {
      pointer.timer = setTimeout(() => {
        pointer.timer = null;
        if (this.enabled && this.pointers.get(pointer.id) === pointer && pointer.mode === 'pending') {
          this._promoteToJump(pointer);
        }
      }, TAP_DISAMBIG_MS);
    }
  }

  _onPointerMove(event) {
    if (!this.enabled) return;
    const pointer = this.pointers.get(event.pointerId);
    if (!pointer || pointer.mode === 'duck') return;

    const dy = event.clientY - pointer.startY;
    const dx = event.clientX - pointer.startX;
    if (dy > this._swipeThreshold() && dy > Math.abs(dx) * 1.2) {
      if (pointer.timer !== null) {
        clearTimeout(pointer.timer);
        pointer.timer = null;
      }
      if (pointer.mode === 'jump') {
        this.jumpPointers.delete(pointer.id);
        this.swipeCancelJump = true;
      }
      pointer.mode = 'duck';
      this.duckPointers.add(pointer.id);
      event.preventDefault();
    }
  }

  _endPointer(event, allowTapJump) {
    const pointer = this.pointers.get(event.pointerId);
    if (!pointer) return;

    if (pointer.timer !== null) {
      clearTimeout(pointer.timer);
      pointer.timer = null;
    }

    if (allowTapJump && pointer.mode === 'pending') {
      // Fast tap released before the disambiguation timer: fire a jump with minimum hold.
      this._triggerJumpPress();
    }

    this.jumpPointers.delete(pointer.id);
    this.duckPointers.delete(pointer.id);
    this.pointers.delete(pointer.id);
  }

  _onPointerUp(event) {
    if (!this.enabled) return;
    this._endPointer(event, true);
  }

  _onPointerCancel(event) {
    this._endPointer(event, false);
  }

  _onLostCapture(event) {
    if (this.pointers.has(event.pointerId)) {
      this._endPointer(event, false);
    }
  }

  _onContextMenu(event) {
    event.preventDefault();
  }

  _onWindowBlur() {
    this.reset();
  }
}
