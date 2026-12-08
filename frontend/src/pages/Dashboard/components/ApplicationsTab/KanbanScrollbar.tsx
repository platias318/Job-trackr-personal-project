import { Box } from "@mui/material";
import {
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { kanbanScrollbarStyles } from "./KanbanScrollbar.styles";

interface IProps {
  targetRef: RefObject<HTMLDivElement | null>;
}

interface IThumb {
  width: number;
  left: number;
}

const MIN_THUMB_WIDTH = 32;

// Custom horizontal scrollbar rendered above the board, so the native (ugly,
// bottom-anchored) one can stay hidden.
export const KanbanScrollbar = ({ targetRef }: IProps) => {
  const [thumb, setThumb] = useState<IThumb | null>(null);
  const frameRef = useRef(0);
  const dragRef = useRef<{
    startX: number;
    startScroll: number;
    maxScroll: number;
    maxThumb: number;
  } | null>(null);

  // The track spans the same width as the board, so the board's client width
  // doubles as the track width.
  const sync = useCallback(() => {
    const el = targetRef.current;
    if (!el) return;

    const { scrollWidth, clientWidth, scrollLeft } = el;
    const maxScroll = scrollWidth - clientWidth;

    if (maxScroll <= 1 || clientWidth === 0) {
      setThumb(null);
      return;
    }

    const width = Math.max(
      (clientWidth / scrollWidth) * clientWidth,
      MIN_THUMB_WIDTH,
    );
    const maxThumb = clientWidth - width;
    const left = maxThumb > 0 ? (scrollLeft / maxScroll) * maxThumb : 0;

    setThumb({ width, left });
  }, [targetRef]);

  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;

    const schedule = () => {
      if (frameRef.current) return;
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = 0;
        sync();
      });
    };

    schedule();

    el.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(schedule);
    observer?.observe(el);

    return () => {
      el.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer?.disconnect();
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
        // StrictMode mounts, cleans up and mounts again. Leaving the handle
        // set would make every later schedule() a no-op, so the bar would
        // never appear again.
        frameRef.current = 0;
      }
    };
  }, [targetRef, sync]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const el = targetRef.current;
    if (!el || !thumb) return;

    const maxScroll = el.scrollWidth - el.clientWidth;
    const maxThumb = el.clientWidth - thumb.width;
    if (maxScroll <= 0 || maxThumb <= 0) return;

    dragRef.current = {
      startX: event.clientX,
      startScroll: el.scrollLeft,
      maxScroll,
      maxThumb,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const el = targetRef.current;
    const drag = dragRef.current;
    if (!el || !drag) return;

    const delta = event.clientX - drag.startX;
    el.scrollLeft = drag.startScroll + (delta / drag.maxThumb) * drag.maxScroll;
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleTrackClick = (event: MouseEvent<HTMLDivElement>) => {
    const el = targetRef.current;
    if (!el || !thumb || event.target !== event.currentTarget) return;

    const maxScroll = el.scrollWidth - el.clientWidth;
    const maxThumb = el.clientWidth - thumb.width;
    if (maxScroll <= 0 || maxThumb <= 0) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left - thumb.width / 2) / maxThumb;
    const clamped = Math.min(Math.max(ratio, 0), 1);

    el.scrollTo({ left: clamped * maxScroll, behavior: "smooth" });
  };

  if (!thumb) return null;

  return (
    <Box onClick={handleTrackClick} sx={kanbanScrollbarStyles.track}>
      <Box
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        sx={{
          ...kanbanScrollbarStyles.thumb,
          width: thumb.width,
          left: thumb.left,
        }}
      />
    </Box>
  );
};
