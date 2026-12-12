import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Paper,
  Typography,
} from "@mui/material";
import {
  type KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { MAX_APPLICATIONS } from "@/types/application.types";

import { type ITourCardBox, type ITourRect, tourStyles } from "./Tour.styles";
import { TOUR_STEPS } from "./tourSteps";

const CARD_WIDTH = 360;
const CARD_GAP = 12;
const CARD_EDGE = 12;
// Roughly the height of the card: below this there is no room to sit under the
// target, so the card flips above it.
const CARD_MIN_SPACE = 280;
const FOCUSABLE = 'button, input, [href], [tabindex]:not([tabindex="-1"])';

interface IProps {
  open: boolean;
  stepIndex: number;
  onStepChange: (index: number) => void;
  dontShowAgain: boolean;
  onDontShowAgainChange: (value: boolean) => void;
  onClose: () => void;
  /** The tour could not be shown; it must not count as a dismissal. */
  onAbort: () => void;
}

export const Tour = ({
  open,
  stepIndex,
  onStepChange,
  dontShowAgain,
  onDontShowAgainChange,
  onClose,
  onAbort,
}: IProps) => {
  const { t } = useTranslation();

  const [rect, setRect] = useState<ITourRect | null>(null);
  const [placement, setPlacement] = useState<"top" | "bottom">("bottom");

  const cardRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const hasFocused = useRef(false);

  // The measuring effect must not re-run when the checkbox changes, or ticking
  // it would scroll the page back to the step.
  const stepChangeRef = useRef(onStepChange);
  const abortRef = useRef(onAbort);

  useEffect(() => {
    stepChangeRef.current = onStepChange;
    abortRef.current = onAbort;
  });

  const step = open ? TOUR_STEPS[stepIndex] : undefined;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  // Keeps the ring on the target while the page scrolls or the window changes
  // size, instead of trusting a one-off pixel measurement.
  useEffect(() => {
    if (!open || !step) return;

    const findTarget = () =>
      document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);

    const target = findTarget();
    if (!target) {
      // A step whose anchor is gone would leave the user looking at a ring
      // around nothing, so step past it. If the last one is missing too, the
      // tour never really ran: abort, so it is not recorded as dismissed.
      if (stepIndex < TOUR_STEPS.length - 1) stepChangeRef.current(stepIndex + 1);
      else abortRef.current();

      return;
    }

    const measure = () => {
      const current = findTarget();
      if (!current) return;

      const box = current.getBoundingClientRect();

      setRect({
        top: box.top,
        left: box.left,
        width: box.width,
        height: box.height,
      });
      setPlacement(
        window.innerHeight - box.bottom > CARD_MIN_SPACE ? "bottom" : "top",
      );
    };

    target.scrollIntoView({ block: "center", inline: "nearest" });
    measure();

    let frame = 0;
    const handleMove = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };

    window.addEventListener("scroll", handleMove, true);
    window.addEventListener("resize", handleMove);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", handleMove, true);
      window.removeEventListener("resize", handleMove);
    };
  }, [open, step, stepIndex]);

  useEffect(() => {
    if (!open) return;

    previousFocus.current = document.activeElement as HTMLElement | null;
    hasFocused.current = false;

    return () => {
      previousFocus.current?.focus();
    };
  }, [open]);

  // The card only exists once the first measurement lands.
  useEffect(() => {
    if (!open || !rect || hasFocused.current) return;

    hasFocused.current = true;
    cardRef.current?.focus();
  }, [open, rect]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();

      return;
    }

    if (event.key !== "Tab") return;

    const focusable =
      cardRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);

    if (!focusable || focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    } else if (
      event.shiftKey &&
      (active === first || active === cardRef.current)
    ) {
      event.preventDefault();
      last.focus();
    }
  };

  const cardBox = useMemo<ITourCardBox | null>(() => {
    if (!rect) return null;

    const viewportWidth = window.innerWidth;

    // A phone has no room beside the target, so the card stops chasing the
    // anchor and becomes a sheet pinned to the bottom edge.
    if (viewportWidth < 600) {
      return { bottom: CARD_EDGE, left: CARD_EDGE, right: CARD_EDGE };
    }

    const width = Math.min(CARD_WIDTH, viewportWidth - CARD_EDGE * 2);

    return {
      ...(placement === "bottom"
        ? { top: rect.top + rect.height + CARD_GAP }
        : { bottom: window.innerHeight - rect.top + CARD_GAP }),
      left: Math.max(
        CARD_EDGE,
        Math.min(rect.left, viewportWidth - width - CARD_EDGE),
      ),
      width,
    };
  }, [rect, placement]);

  if (!open || !step || !rect || !cardBox) return null;

  return createPortal(
    <>
      {/* Invisible, but above the page: nothing behind the scrim is clickable
          while the tour runs, and a stray click counts as Skip. */}
      <Box aria-hidden="true" onClick={onClose} sx={tourStyles.blocker} />
      {/* The ring and the dimming are the same element: its oversized shadow
          paints everything except the target. */}
      <Box aria-hidden="true" sx={tourStyles.spotlight(rect)} />
      <Paper
        ref={cardRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t("Tour.label")}
        onKeyDown={handleKeyDown}
        sx={tourStyles.card(cardBox)}
      >
        <Box sx={tourStyles.header}>
          <Typography variant="caption" color="text.secondary">
            {t("Tour.counter", {
              current: stepIndex + 1,
              total: TOUR_STEPS.length,
            })}
          </Typography>
        </Box>

        <Typography
          variant="subtitle1"
          aria-live="polite"
          sx={tourStyles.title}
        >
          {t(`Tour.steps.${step.id}.title`)}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={tourStyles.body}>
          {t(`Tour.steps.${step.id}.body`, { limit: MAX_APPLICATIONS })}
        </Typography>

        <FormControlLabel
          sx={tourStyles.checkboxRow}
          control={
            <Checkbox
              size="small"
              checked={dontShowAgain}
              onChange={(_, checked) => onDontShowAgainChange(checked)}
            />
          }
          label={
            <Typography variant="caption">
              {t("Tour.dontShowAgain")}
            </Typography>
          }
        />

        <Box sx={tourStyles.actions}>
          <Button size="small" onClick={onClose}>
            {t("Tour.skip")}
          </Button>
          <Box sx={tourStyles.trailing}>
            {stepIndex > 0 && (
              <Button size="small" onClick={() => onStepChange(stepIndex - 1)}>
                {t("Tour.back")}
              </Button>
            )}
            <Button
              size="small"
              variant="contained"
              onClick={
                isLast ? onClose : () => onStepChange(stepIndex + 1)
              }
            >
              {isLast ? t("Tour.finish") : t("Tour.next")}
            </Button>
          </Box>
        </Box>
      </Paper>
    </>,
    document.body,
  );
};
