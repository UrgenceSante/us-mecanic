import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ReactivateButton from "./ReactivateButton";
import ReactivateDialog from "./ReactivateDialog";

describe("ReactivateDialog", () => {
  it("demande confirmation sans bouton rouge ni mention définitive, accordée au féminin", () => {
    const onConfirm = vi.fn();
    render(<ReactivateDialog definite="la société" name="Nord" feminine submitting={false} onConfirm={onConfirm} onClose={vi.fn()} />);

    expect(screen.getByText(/Elle sera de nouveau proposée/)).toBeInTheDocument();
    expect(screen.queryByText("Cette action est définitive.")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Réactiver" }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("s'accorde au masculin et se ferme sur Annuler", () => {
    const onClose = vi.fn();
    render(<ReactivateDialog definite="le garage" name="Martin" submitting={false} onConfirm={vi.fn()} onClose={onClose} />);

    expect(screen.getByText(/Il sera de nouveau proposé/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe("ReactivateDialog (erreur et typographie)", () => {
  it("affiche l'erreur dans le dialogue et lie guillemets et point d'interrogation par des espaces insécables", () => {
    render(<ReactivateDialog definite="le garage" name="Martin" submitting={false} error="Ce garage n'existe plus." onConfirm={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Ce garage n'existe plus.");
    expect(screen.getByText(/Martin/).textContent).toContain("garage\u00a0«\u00a0Martin\u00a0»\u00a0?");
  });
});

describe("ReactivateButton", () => {
  it("expose « Réactiver X » comme nom accessible et déclenche l'action", () => {
    const onClick = vi.fn();
    render(<ReactivateButton name="Nord" onClick={onClick} />);

    fireEvent.click(screen.getByRole("button", { name: "Réactiver Nord" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
