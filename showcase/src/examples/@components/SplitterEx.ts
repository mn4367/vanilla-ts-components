import { Code, Div, Option, Text } from "@vanilla-ts/dom";
import { SplitterActiveArea, SplitterCollapsedState, SplitterState } from "../../../../src/Splitter.js";
import { $ } from "../../App.js";
import { BaseExample } from "../BaseExample.js";


const intro = `
A container component that divides the available space into two resizable areas separated by a
handle. The areas can be arranged side by side or stacked vertically. Nesting splitters works by
simply inserting another splitter into one of the areas (or into both). Dragging the handle resizes
the two areas. In this example, the start area initially takes up 40% of the available space. Each
area keeps at least 20% while dragging.

**Class:** \`@vanilla-ts/components/Splitter\`
`;

const configurationHints = `
- Drag the lower outer corner to resize the whole splitter. Initially, the size of \`START\` is 40%
  of the splitter's total size. Select 'Fixed size' and resize again. The size now does not change
  when the splitter is resized (if the minimum size of an area exceeds its fixed size, the area
  temporarily grows to accommodate the minimum size). 'Fixed' applies to the active area.

- When switching the orientation ('Horizontal'), the splitter tries to preserve the relative sizes
  of its areas as far as possible. When resizing the splitter itself, this also applies if the
  active area has a percentage-based size. With nested splitters enabled, this may cause scroll bars
  to appear if the available space becomes insufficient for the fixed sizes and minimum sizes of the
  nested areas.

- Select 'Use nested splitters' to divide \`START\` into three rows. 'Editors' and 'Scripts' each
  start at a fixed height of \`4rem\`. 'Files' takes up the remaining space.

- An \`ACTIVE\` handle can be dragged. An \`INACTIVE\` handle remains visible but cannot be dragged.
  \`OFF\` hides the handle. The layout can always be changed programmatically in all three states.

- Both areas can be collapsed to leave only one visible. The animation duration is set by the CSS
  variable \`--splitter-collapse-duration\`. Setting the variable to \`0s\` disables the animation.

- Double-clicking the handle gives both areas the same size.

- 'Mirror' switches the active area between \`START\` and \`END\`.
`;

const example = `
### Code example

\`\`\`
import { Splitter } from "@vanilla-ts/components";
import { VTS_App } from "@vanilla-ts/core";
import { Div } from "@vanilla-ts/dom";

const start = new Div("Start");
const end = new Div("End");
for (const area of [start, end]) {
    area.style({ display: "grid", placeItems: "center", blockSize: "100%" });
}

const splitter = new Splitter({
    ActiveAreaSize: "40%",
    StartMinSize: "20%",
    EndMinSize: "20%"
}, [start], [end])
    .addClass("splitter")
    .style({
        inlineSize: "35rem",
        blockSize: "28rem",
        border: "1px solid hsl(0 0% 89.8%)",
        overflow: "auto",
        // 'Fix' WebKit bug: CSS 'resize' otherwise doesn't work.
        zIndex: "0"
    })
    .resizable("both");

const style = { overflow: "hidden", opacity: "0.7" };
splitter.Start.style({ ...style, background: "#e1efff" });
splitter.End.style({ ...style, background: "#eef5ed" });

// Read the initial geometry and subsequent changes, including while dragging.
splitter.on("splitter-geometry-changed", event => {
    if (event.$.Sender === splitter) {
        const { StartPercentage, EndPercentage } = splitter.Geometry;
        console.log(StartPercentage, EndPercentage);
    }
});

new VTS_App(document.body).append(splitter);
\`\`\`

Use \`options()\` to change individual settings at runtime. A *percentage* for \`ActiveAreaSize\`
keeps the split proportional when the container resizes. Use a fixed length such as \`12rem\` for a
sidebar that should retain its width.

\`\`\`
import { SplitterCollapsedState, SplitterState } from "@vanilla-ts/components";

// Keep the current width of START when the horizontal splitter resizes.
splitter.options({ ActiveAreaSize: splitter.Start.DOM.clientWidth + "px" });
// Switch back to a proportional width.
splitter.options({ ActiveAreaSize: "40%" });

splitter.options({ Horizontal: false, State: SplitterState.INACTIVE });
// Collapse the start area, leaving only the end area visible.
splitter.options({ Collapsed: SplitterCollapsedState.START });
// Show both areas again.
splitter.options({ Collapsed: SplitterCollapsedState.NONE });
// Reverse the proportions without moving the content.
splitter.mirror();
// Give both areas the same size.
// This can also be achieved with a double click on the handle.
splitter.setEven();
\`\`\`
`;


export class SplitterEx extends BaseExample {
    constructor() {
        super("Splitter");
    }

    /** @inheritdoc */
    protected override buildExample(): void {
        const area = (label: string) => new Div(label)
            .style({ display: "grid", placeItems: "center", blockSize: "100%" });

        const splitter = $.splitter({
            ActiveAreaSize: "40%",
            StartMinSize: "20%",
            EndMinSize: "20%"
        }, [area("Start")], [area("End")])
            .style({
                inlineSize: "35rem",
                blockSize: "28rem",
                border: "1px solid hsl(0 0% 89.8%)",
                overflow: "auto",
                // 'Fix' WebKit bug: CSS 'resize' otherwise doesn't work.
                zIndex: "0"
            })
            .resizable("both");

        const style = { overflow: "hidden", opacity: "0.7" };
        splitter.Start.style({ ...style, background: "#e1efff" });
        splitter.End.style({ ...style, background: "#eef5ed" });

        const nested = $.labeledCheckbox("Use nested splitters")
            .on("checked", event => {
                splitter.Start.clear().style("overflow", event.$.Checked ? "auto" : "hidden");
                if (!event.$.Checked) {
                    splitter.Start.append(area("Start"));
                    return;
                }
                const filesAndScripts = $.splitter({
                    Horizontal: false,
                    ActiveArea: SplitterActiveArea.END,
                    ActiveAreaSize: "4rem",
                    StartMinSize: "2rem",
                    EndMinSize: "2rem"
                }, [area("Files")], [area("Scripts")])
                    .style({ position: "absolute", inset: "0" });
                const editorsAndRest = $.splitter({
                    Horizontal: false,
                    ActiveArea: SplitterActiveArea.START,
                    ActiveAreaSize: "4rem",
                    StartMinSize: "2rem",
                    EndMinSize: "4rem"
                }, [area("Editors")], [filesAndScripts])
                    .style({ position: "absolute", inset: "0" });
                editorsAndRest.End.style("overflow", "auto");
                splitter.Start.append(editorsAndRest);
            });

        const sizes = new Code().style("marginBlockStart", "0.5rem");
        const measure = () => {
            const geometry = splitter.Geometry;
            const start = splitter.Options.ActiveArea === SplitterActiveArea.START;
            const rect = start ? geometry.Start : geometry.End;
            const pixels = geometry.Horizontal ? rect.width : rect.height;
            const percent = start ? geometry.StartPercentage : geometry.EndPercentage;
            return { pixels, percent };
        };
        const showSize = () => {
            const { ActiveArea, Collapsed } = splitter.Options;
            const { pixels, percent } = measure();
            const name = ActiveArea === SplitterActiveArea.START ? "START" : "END";
            sizes.text(Collapsed === SplitterCollapsedState.NONE
                ? `${name}  ·  ${pixels.toFixed(1)} px  ·  ${percent.toFixed(1)}%`
                : "Expand both areas to compare sizes.");
        };
        splitter.on("splitter-geometry-changed", event => {
            // Ignore events bubbling up from nested splitters.
            if (event.$.Sender === splitter) {
                showSize();
            }
        });

        const fixed = $.labeledCheckbox("Fixed size")
            .on("checked", event => {
                const { pixels, percent } = measure();
                splitter.options({ ActiveAreaSize: event.$.Checked ? pixels + "px" : percent + "%" });
            });
        const state = $.labeledSelect("State", [
            new Option("ACTIVE").value(String(SplitterState.ACTIVE)),
            new Option("INACTIVE").value(String(SplitterState.INACTIVE)),
            new Option("OFF").value(String(SplitterState.OFF))
        ]);
        const even = $.buttonRegular("Equal sizes").on("click", () => splitter.setEven());
        const mirror = $.buttonRegular("Mirror").on("click", () => {
            splitter.mirror();
            showSize();
        });
        const collapsed = $.labeledSelect("Collapsed", [
            new Option("NONE").value(String(SplitterCollapsedState.NONE)),
            new Option("START").value(String(SplitterCollapsedState.START)),
            new Option("END").value(String(SplitterCollapsedState.END))
        ]);

        this.append(
            this.markdown(intro),
            this.example([splitter, sizes], [splitter]),
            this.markdown("### Configuration"),
            this.properties(
                fixed,
                $.labeledCheckbox("Horizontal")
                    .checked(true)
                    .on("checked", event => splitter.options({ Horizontal: event.$.Checked })),
                nested,
                state.on("change", () => splitter.options({ State: Number(state.Value) })),
                collapsed
                    .on("change", () => {
                        const area: SplitterCollapsedState = Number(collapsed.Value);
                        splitter.options({ Collapsed: area });
                        fixed.disabled(area !== SplitterCollapsedState.NONE);
                        even.disabled(area !== SplitterCollapsedState.NONE);
                        mirror.disabled(area !== SplitterCollapsedState.NONE);
                    })
                    .style("marginBlockEnd", "0.5rem"),
                even,
                new Text("\u2003"),
                mirror
            ),
            this.markdown(configurationHints),
            this.markdown(example)
        );
    }
}
