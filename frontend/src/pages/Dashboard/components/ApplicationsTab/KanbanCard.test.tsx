import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { makeApplication } from "@/test/factories";
import { APPLICATION_STATUSES } from "@/types/application.types";

import { KanbanCardView } from "./KanbanCard";

const app = makeApplication();
const deleteLabel = "Dashboard.ApplicationsTab.delete";
const moveLabel = "Dashboard.ApplicationsTab.kanbanMoveTo";

describe("KanbanCardView", () => {
  it("asks to delete the application without opening the edit form", () => {
    const onDelete = vi.fn();
    const onEdit = vi.fn();

    render(
      <KanbanCardView
        app={app}
        onEdit={onEdit}
        onMove={vi.fn()}
        onDelete={onDelete}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: deleteLabel }));

    expect(onDelete).toHaveBeenCalledWith(app);
    expect(onEdit).not.toHaveBeenCalled();
  });

  it("hides the delete button when no delete handler is given", () => {
    render(<KanbanCardView app={app} />);

    expect(
      screen.queryByRole("button", { name: deleteLabel }),
    ).not.toBeInTheDocument();
  });

  it("still opens the move menu with the other statuses", async () => {
    render(
      <KanbanCardView app={app} onEdit={vi.fn()} onMove={vi.fn()} onDelete={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole("button", { name: moveLabel }));

    expect(await screen.findAllByRole("menuitem")).toHaveLength(
      APPLICATION_STATUSES.length - 1,
    );
  });
});
