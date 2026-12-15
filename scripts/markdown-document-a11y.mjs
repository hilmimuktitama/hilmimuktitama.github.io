/**
 * Document-page accessibility applied during markdown rendering.
 *
 * - Wide tables become keyboard-scrollable regions (`role="region"`,
 *   `tabindex="0"`, label from the caption, header row or a preceding heading).
 *   The wrapper owns the horizontal scroll, so the rendered table does not move.
 * - An empty `th` corner cell (GFM `| | head | head |`) becomes a `td`, and every
 *   remaining header cell gets `scope="col"`. No visible change: the corner cell
 *   has no text.
 * - Footnote reference links get a descriptive accessible name ("Footnote 1");
 *   their visible text stays the number.
 */

const HEADING_TAGS = new Set(["h1", "h2", "h3", "h4", "h5", "h6"]);
const CELL_TAGS = new Set(["th", "td"]);
const SECTION_TAGS = new Set(["thead", "tbody", "tfoot"]);

const normalize = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

function cellText(cell, ctx) {
  return normalize(ctx.textContent(cell));
}

function rowsOf(table) {
  const rows = [];
  for (const child of table.children ?? []) {
    if (child.type !== "element") continue;
    if (child.tagName === "tr") rows.push(child);
    else if (SECTION_TAGS.has(child.tagName)) {
      for (const row of child.children ?? []) {
        if (row.type === "element" && row.tagName === "tr") rows.push(row);
      }
    }
  }
  return rows;
}

function cellsOf(row) {
  return (row.children ?? []).filter(
    (child) => child.type === "element" && CELL_TAGS.has(child.tagName)
  );
}

function headerLabel(table, ctx) {
  for (const row of rowsOf(table)) {
    const headers = cellsOf(row).filter((cell) => cell.tagName === "th");
    if (!headers.length) continue;
    const parts = headers.map((cell) => cellText(cell, ctx)).filter(Boolean);
    if (parts.length) return parts.join(" · ");
  }
  return "";
}

function precedingHeadingLabel(node, ctx) {
  const parent = ctx.parent(node);
  if (!parent || !Array.isArray(parent.children)) return "";
  const index = ctx.indexOf(node);
  if (typeof index !== "number" || index <= 0) return "";
  for (let i = index - 1; i >= 0; i -= 1) {
    const sibling = parent.children[i];
    if (sibling?.type !== "element") continue;
    if (HEADING_TAGS.has(sibling.tagName)) return normalize(ctx.textContent(sibling));
  }
  return "";
}

function tableLabel(table, ctx) {
  const existing = table.properties?.["aria-label"];
  if (typeof existing === "string" && existing.trim()) return existing.trim();

  const caption = (table.children ?? []).find(
    (child) => child.type === "element" && child.tagName === "caption"
  );
  const captionText = caption ? normalize(ctx.textContent(caption)) : "";
  if (captionText) return captionText;

  return headerLabel(table, ctx) || precedingHeadingLabel(table, ctx) || "Data table";
}

function fixHeaderCells(table, ctx) {
  for (const row of rowsOf(table)) {
    for (const cell of cellsOf(row)) {
      if (cell.tagName === "th") ctx.setProperty(cell, "scope", "col");
    }
  }
}

/**
 * Replace an empty leading header cell (the corner of a matrix table) with a
 * `td` so the header row is not announced with an unnamed column. Runs in its own
 * pass: a structural replacement drops the sibling patches of the same pass.
 */
export function tableCornerCells() {
  return {
    name: "table-corner-cells",
    element: {
      filter: ["tr"],
      visit(node, ctx) {
        const cells = cellsOf(node);
        if (cells.length < 2) return;
        const corner = cells[0];
        if (corner.tagName !== "th") return;
        if (cellText(corner, ctx) !== "") return;
        ctx.replaceNode(corner, {
          type: "element",
          tagName: "td",
          properties: {},
          children: []
        });
      }
    }
  };
}

/** Wide tables become labelled, keyboard-scrollable regions. */
export function tableScrollRegions() {
  return {
    name: "table-scroll-regions",
    element: {
      filter: ["table"],
      visit(node, ctx) {
        const label = tableLabel(node, ctx);
        ctx.wrapNode(node, {
          type: "element",
          tagName: "div",
          properties: {
            class: "table-scroll",
            role: "region",
            tabindex: "0",
            "aria-label": label
          },
          children: []
        });
        fixHeaderCells(node, ctx);
      }
    }
  };
}

/** Descriptive accessible names for footnote reference links. */
export function footnoteReferenceNames() {
  return {
    name: "footnote-reference-names",
    element: {
      filter: ["a"],
      visit(node, ctx) {
        const properties = node.properties ?? {};
        if (!("dataFootnoteRef" in properties || "data-footnote-ref" in properties)) return;
        const number = normalize(ctx.textContent(node));
        ctx.setProperty(node, "aria-label", number ? `Footnote ${number}` : "Footnote");
      }
    }
  };
}
