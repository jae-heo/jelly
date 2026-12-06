import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { inputDelta, inputTarget } from './inputText';
import type { TerminalHandle } from './TerminalView';
import type { TerminalKey } from './terminalKeys';

export interface TerminalInputHandle { focus: () => void; run: (action: () => void) => void; reset: () => void }
// enabled: Input can be typed in. live: the terminal is connected. While it
// reconnects, Input keeps focus and text, and sends the text once it is back.
interface Props { actions?: React.ReactNode; enabled: boolean; live: boolean; terminal: React.RefObject<TerminalHandle | null> }

export const TerminalInput = forwardRef<TerminalInputHandle, Props>(function TerminalInput(props, ref) {
  const field = useRef<HTMLTextAreaElement>(null);
  const current = useRef(props);
  current.current = props;
  const actions = useRef<Omit<TerminalInputHandle, 'reset'> & { resume: () => void }>({ focus: () => {}, run: () => {}, resume: () => {} });
  const reset = useRef(() => {});
  useImperativeHandle(ref, () => ({ focus: () => actions.current.focus(), run: action => actions.current.run(action), reset: () => reset.current() }), []);

  useLayoutEffect(() => {
    const input = field.current!;
    let alive = true;
    let sent = '';
    let composing = false;
    let compositionStart = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let finishing: (() => void)[] | null = null;
    const available = () => alive && current.current.enabled;
    const live = () => available() && current.current.live;
    const focus = () => { if (available()) input.focus({ preventScroll: true }); };
    const clear = () => {
      clearTimeout(timer); timer = undefined; finishing = null;
      sent = ''; composing = false; compositionStart = 0; input.value = '';
    };
    reset.current = clear;
    const mirror = (commit: boolean) => {
      if (!live()) return;
      const target = inputTarget(input.value, composing, compositionStart, commit);
      const delta = inputDelta(sent, target);
      if (delta) current.current.terminal.current?.send(delta);
      sent = target;
    };
    const settle = (delay: number) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        timer = undefined;
        if (!available() || composing || finishing) return;
        mirror(true);
      }, delay);
    };
    const finish = (action: () => void) => {
      if (!live()) return;
      if (finishing) { finishing.push(action); return; }
      clearTimeout(timer);
      if (!composing) { mirror(true); clear(); action(); return; }
      // Blur commits the native IME. Refocus in this tap's user activation so
      // iOS keeps its keyboard, then wait for the final input event before keys.
      finishing = [action];
      const wasFocused = document.activeElement === input;
      input.blur();
      if (wasFocused) focus();
      timer = setTimeout(() => {
        if (!live()) { finishing = null; return; }
        const pending = finishing ?? [];
        mirror(true); clear();
        for (const next of pending) { if (live()) next(); }
      }, 0);
    };
    // Text typed while reconnecting goes out once the terminal is back.
    const resume = () => { if (live() && !composing && !finishing) mirror(true); };
    actions.current = { focus, run: finish, resume };
    const onStart = () => {
      if (!available() || finishing) return;
      clearTimeout(timer);
      composing = true; compositionStart = input.selectionStart;
    };
    const onEnd = () => {
      composing = false;
      if (!finishing) settle(0);
    };
    const onInput = (event: Event) => {
      if (!available() || finishing) return;
      const native = event as InputEvent;
      const isComposing = composing || native.isComposing;
      if (native.inputType === 'insertLineBreak' || native.inputType === 'insertParagraph') {
        input.value = input.value.replace(/\r?\n$/, '');
        finish(() => current.current.terminal.current?.pressKey('Enter'));
        return;
      }
      if (!live()) return;
      const target = inputTarget(input.value, isComposing, compositionStart, false);
      const delta = inputDelta(sent, target);
      if (delta) current.current.terminal.current?.send(delta);
      sent = target;
      if (!isComposing) settle(300);
    };
    const onBeforeInput = (event: InputEvent) => {
      if (!available() || composing || event.isComposing) return;
      // Keys wait for the connection; typed text stays in Input meanwhile.
      if (!live()) {
        if (['insertLineBreak', 'insertParagraph'].includes(event.inputType) && event.cancelable) event.preventDefault();
        return;
      }
      if (event.inputType === 'insertLineBreak' || event.inputType === 'insertParagraph') {
        if (!event.cancelable) return; // The input fallback handles this path.
        event.preventDefault(); finish(() => current.current.terminal.current?.pressKey('Enter'));
      } else if (event.inputType === 'deleteContentBackward' && !input.value && event.cancelable) {
        event.preventDefault(); finish(() => current.current.terminal.current?.pressKey('Backspace'));
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!available() || composing || event.isComposing || event.keyCode === 229) return;
      if (event.metaKey || (event.ctrlKey && ['v', 'V'].includes(event.key))) return;
      if (event.ctrlKey && /^[a-z]$/i.test(event.key)) {
        event.preventDefault();
        if (!live()) return;
        finish(() => current.current.terminal.current?.send(String.fromCharCode(event.key.toUpperCase().charCodeAt(0) - 64)));
        return;
      }
      // Backspace edits the native capture while it contains text. Otherwise
      // it belongs to the terminal, including after history/navigation keys.
      if (event.key === 'Backspace' && input.value) return;
      const key: TerminalKey | undefined = event.key === 'Enter' && event.shiftKey ? 'ShiftEnter'
        : event.key === 'Tab' ? (event.shiftKey ? 'ShiftTab' : 'Tab')
        : ['Enter', 'Escape', 'Backspace', 'Delete', 'Insert', 'Home', 'End', 'PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ...Array.from({ length: 12 }, (_, i) => `F${i + 1}`)].includes(event.key) ? event.key as TerminalKey : undefined;
      if (key && !live() && ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return;
      if (key) { event.preventDefault(); finish(() => current.current.terminal.current?.pressKey(key)); }
    };
    const onPaste = (event: ClipboardEvent) => {
      // While reconnecting, the paste lands in Input and is sent with its text.
      if (!live() || !event.clipboardData) return;
      event.preventDefault();
      const value = event.clipboardData.getData('text/plain');
      finish(() => current.current.terminal.current?.paste(value));
    };
    // Leaving Input keeps its text, which is still typed in the terminal.
    // Only commit what the blur ended; later edits continue from it.
    const onBlur = () => {
      if (finishing || !available()) return;
      composing = false;
      settle(0);
    };
    input.addEventListener('compositionstart', onStart);
    input.addEventListener('compositionend', onEnd);
    input.addEventListener('input', onInput);
    input.addEventListener('beforeinput', onBeforeInput);
    input.addEventListener('keydown', onKeyDown);
    input.addEventListener('paste', onPaste);
    input.addEventListener('blur', onBlur);
    return () => {
      alive = false; clear();
      input.removeEventListener('compositionstart', onStart);
      input.removeEventListener('compositionend', onEnd);
      input.removeEventListener('input', onInput);
      input.removeEventListener('beforeinput', onBeforeInput);
      input.removeEventListener('keydown', onKeyDown);
      input.removeEventListener('paste', onPaste);
      input.removeEventListener('blur', onBlur);
    };
  }, []);

  useLayoutEffect(() => { if (!props.enabled) reset.current(); }, [props.enabled]);
  useLayoutEffect(() => { if (props.live) actions.current.resume(); }, [props.live]);

  return <div className="terminal-input">
    <span className="input-indicator" aria-hidden="true" />
    <textarea ref={field} aria-label="Input" placeholder="Input" rows={1} maxLength={16384} disabled={!props.enabled}
      autoCorrect="off" autoCapitalize="off" autoComplete="off" spellCheck={false} enterKeyHint="enter" />
    {props.actions}
    <button type="button" className="dock-toggle dock-dismiss" aria-label="Hide keyboard" title="Hide keyboard" onClick={() => field.current?.blur()}><ChevronDown size={20} aria-hidden="true" /></button>
  </div>;
});
