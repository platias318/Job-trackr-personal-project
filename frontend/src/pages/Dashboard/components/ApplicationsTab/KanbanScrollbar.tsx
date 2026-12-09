import { Box } from "@mui/material";
import {
  type ChangeEvent,
  type RefObject,
  useEffect,
  useState,
} from "react";
import { useTranslation } from "react-i18next";

import { kanbanScrollbarStyles } from "./KanbanScrollbar.styles";

interface IProps {
  targetRef: RefObject<HTMLDivElement | null>;
}

interface IMetrics {
  max: number;
  value: number;
  thumbWidth: number;
}

const MIN_THUMB_WIDTH = 40;

// Horizontal scrollbar rendered above the board, because the native one is
// pinned to the bottom. Backed by a range input so dragging, clicking the
// track and keyboard scrolling all work without custom pointer handling.
export const KanbanScrollbar = ({ targetRef }: IProps) => {
  const { t } = useTranslation();
  const [metrics, setMetrics] = useState<IMetrics | null>(null);

  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;

    const sync = () => {
      const { scrollWidth, clientWidth, scrollLeft } = el;
      const max = scrollWidth - clientWidth;

      if (max <= 1 || clientWidth === 0) {
        setMetrics(null);
        return;
      }

      const thumbWidth = Math.min(
        clientWidth,
        Math.max((clientWidth / scrollWidth) * clientWidth, MIN_THUMB_WIDTH),
      );

      setMetrics((prev) =>
        prev &&
        prev.max === max &&
        prev.value === scrollLeft &&
        prev.thumbWidth === thumbWidth
          ? prev
          : { max, value: scrollLeft, thumbWidth },
      );
    };

    // Deferred so the first measure happens after layout, and so the effect
    // itself never sets state synchronously.
    const frame = requestAnimationFrame(sync);

    el.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);

    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(sync);
    observer?.observe(el);

    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      observer?.disconnect();
    };
  }, [targetRef]);

  if (!metrics) return null;

  const percent = Math.round((metrics.value / metrics.max) * 100);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const el = targetRef.current;
    if (!el) return;

    el.scrollLeft = Number(event.target.value);
  };

  return (
    <Box
      component="input"
      type="range"
      min={0}
      max={metrics.max}
      step={1}
      value={metrics.value}
      onChange={handleChange}
      aria-label={t("Dashboard.ApplicationsTab.boardScroll")}
      aria-valuetext={`${percent}%`}
      sx={{
        ...kanbanScrollbarStyles.root,
        "&::-webkit-slider-thumb": {
          ...kanbanScrollbarStyles.thumb,
          width: metrics.thumbWidth,
        },
        "&::-moz-range-thumb": {
          ...kanbanScrollbarStyles.thumb,
          width: metrics.thumbWidth,
        },
      }}
    />
  );
};
