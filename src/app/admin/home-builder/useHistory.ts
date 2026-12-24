import { useCallback, useEffect, useRef, useState } from "react";
import type { PageDocument } from "@/lib/page-builder/types";

type History = { past: PageDocument[]; doc: PageDocument; future: PageDocument[] };
type Change = (doc: PageDocument) => PageDocument;
const LIMIT = 50;
/** Typing pauses longer than this start a new undo step. */
const BURST_MS = 700;

/** Document state with undo / redo. Rapid edits of one field share a step. */
export function useHistory(initial: PageDocument) {
  const [state, setState] = useState<History>({ past: [], doc: initial, future: [] });
  const docRef = useRef(state.doc);
  const burst = useRef({ key: "", at: 0 });
  useEffect(() => { docRef.current = state.doc; }, [state.doc]);

  const commit = useCallback((change: Change, burstKey = "") => {
    const now = Date.now();
    const merge = burstKey !== "" && burst.current.key === burstKey && now - burst.current.at < BURST_MS;
    burst.current = { key: burstKey, at: now };
    setState((h) => {
      const doc = change(h.doc);
      if (doc === h.doc) return h;
      return { doc, past: merge ? h.past : [...h.past.slice(1 - LIMIT), h.doc], future: [] };
    });
  }, []);

  const undo = useCallback(() => {
    burst.current = { key: "", at: 0 };
    setState((h) => (h.past.length ? { past: h.past.slice(0, -1), doc: h.past[h.past.length - 1], future: [h.doc, ...h.future] } : h));
  }, []);
  const redo = useCallback(() => {
    burst.current = { key: "", at: 0 };
    setState((h) => (h.future.length ? { past: [...h.past, h.doc], doc: h.future[0], future: h.future.slice(1) } : h));
  }, []);

  return { doc: state.doc, docRef, commit, undo, redo, canUndo: state.past.length > 0, canRedo: state.future.length > 0 };
}
