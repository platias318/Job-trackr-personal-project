import { fireEvent, render, screen } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { Tour } from "./Tour";

// jsdom has no layout, so scrolling the step into view has to be stubbed for
// the duration of this file and put back afterwards.
const originalScrollIntoView = Element.prototype.scrollIntoView;

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

afterAll(() => {
  Element.prototype.scrollIntoView = originalScrollIntoView;
});

const setup = (stepIndex = 0) => {
  const onStepChange = vi.fn();
  const onClose = vi.fn();
  const onDontShowAgainChange = vi.fn();

  render(
    <>
      <div data-tour="tour-tabs" />
      <Tour
        open
        stepIndex={stepIndex}
        onStepChange={onStepChange}
        dontShowAgain
        onDontShowAgainChange={onDontShowAgainChange}
        onClose={onClose}
        onAbort={vi.fn()}
      />
    </>,
  );

  return { onStepChange, onClose, onDontShowAgainChange };
};

describe("Tour", () => {
  it("opens on the first step and moves forward", () => {
    const { onStepChange } = setup();

    expect(screen.getByText("Tour.steps.tabs.title")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Tour.back" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Tour.next" }));

    expect(onStepChange).toHaveBeenCalledWith(1);
  });

  it("lets the user keep the tour for next time", () => {
    const { onDontShowAgainChange } = setup();

    fireEvent.click(screen.getByRole("checkbox"));

    expect(onDontShowAgainChange).toHaveBeenCalledWith(false);
  });
});
