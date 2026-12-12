import { TablePagination, ThemeProvider } from "@mui/material";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { theme } from "./theme";

describe("theme", () => {
  it("affiche la pagination en français (« 1–8 sur 8 »)", () => {
    render(
      <ThemeProvider theme={theme}>
        <table>
          <tfoot>
            <tr>
              <TablePagination count={8} page={0} rowsPerPage={25} onPageChange={() => undefined} />
            </tr>
          </tfoot>
        </table>
      </ThemeProvider>,
    );
    expect(screen.getByText("1–8 sur 8")).toBeInTheDocument();
  });
});
