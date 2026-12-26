import { truncateToWidth, visibleWidth } from "../../src/tui-compat.ts";

export interface Renderable {
  render(width: number): string[];
}

/** Minimal viewport guard matching the host's row-width contract. */
export function assertTuiRowsFit(component: Renderable, width: number): void {
  for (const row of component.render(width)) {
    if (visibleWidth(row) > width) {
      throw new Error(`row width ${visibleWidth(row)} exceeds viewport width ${width}: ${JSON.stringify(row)}`);
    }
  }
}

function padToWidth(text: string, width: number): string {
  const clipped = truncateToWidth(text, width, "");
  return clipped + " ".repeat(Math.max(0, width - visibleWidth(clipped)));
}

/** Minimal padded container used to verify tool-card backgrounds and row widths. */
export class Box implements Renderable {
  private child: Renderable = { render: () => [] };

  constructor(
    private readonly paddingX: number,
    private readonly paddingY: number,
    private readonly decorate: (text: string) => string,
  ) {}

  addChild(child: Renderable): void {
    this.child = child;
  }

  render(width: number): string[] {
    const innerWidth = Math.max(1, width - this.paddingX * 2);
    const childRows = this.child.render(innerWidth).map((row) => padToWidth(row, innerWidth));
    const rows: string[] = [];
    const blank = " ".repeat(width);
    for (let index = 0; index < this.paddingY; index++) rows.push(blank);
    for (const row of childRows) {
      rows.push(padToWidth(" ".repeat(this.paddingX) + row + " ".repeat(this.paddingX), width));
    }
    for (let index = 0; index < this.paddingY; index++) rows.push(blank);
    return rows.map((row) => this.decorate(row));
  }
}
