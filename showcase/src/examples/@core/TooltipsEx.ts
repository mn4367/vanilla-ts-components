import { IElementWithChildrenComponent, TooltipPosition } from "@vanilla-ts/core";
import { lines, Option, P, Ul } from "@vanilla-ts/dom";
import { LabeledSelect } from "../../../../src/LabeledSelect.js";
import { $ } from "../../App.js";
import { BaseExample } from "../BaseExample.js";


const intro = `
Every component that is inherited from \`AElementComponent\` can display a custom tooltip. Tooltips
are intended as an alternative to the \`title\` attribute to address its shortcomings (no styling
options, limited text length). Otherwise the look and feel is very similar to that of the standard
DOM \`title\` attribute.

Tooltips support tethering. A tether is a visual link between a tooltip and its owner, such as a
small arrow. Setting a globale CSS variable named \`--tooltip-tether-enabled\` to \`1\` enables the
tether for all tooltips by default. Setting the variable to \`0\` disables tethering globally or
within a section (a missing variable has the same effect). The nearest \`tt-tether\` or
\`tt-no-tether\` class on the owner or an ancestor of it always overrides the variable setting. A
nested \`tt-tether\` can enable tethers again. If both classes are on the same element,
\`tt-no-tether\` wins.

If desired, change the default tooltip position with, for example:

\`\`\`
import { AElementComponent, TooltipPosition } from "@vanilla-ts/core";

AElementComponent.DefaultTooltipPosition = TooltipPosition.BOTTOM_CENTER;
\`\`\`

The initial default is \`TooltipPosition.DEFAULT\` which is optically equivalent
to \`TooltipPosition.BOTTOM_START\`. Alternatively set the global CSS variable
\`--tooltip-default-position\` to one of the valid values (see file \`Common.css\`).


__Notes:__

- Tooltips __must not__ be used for displaying large, complex component trees.
- Their styling should be sparse.
- They also __must not__ provide any interactivity, custom focus or event handling.

None of this is actively prevented by technical measures, but no steps are taken to address the
problems that arise from such 'abuses'.
`;

const example = `
### Code example

\`\`\`
import {
    IElementWithChildrenComponent,
    TooltipPosition,
    VTS_App
} from "@vanilla-ts/core";
import { lines, P, Ul } from "@vanilla-ts/dom";

let ttc: IElementWithChildrenComponent<HTMLElement> | undefined;

const example = new P(...lines("Hover over this element&#x5c;nto see the tooltip."))
    // Forcibly enable the tooltip tether element here on \´example\´.
    .addClass("tt-tether")
    .style({
        padding: "1rem",
        border: "1px solid lightgrey",
        borderRadius: "1rem",
        overflow: "auto"
    })
    .resizable("both")
    .tooltip(
        "Supported tooltips features:",
        new Ul(
            "Placement at any side of its owner component (top, end, bottom, start).",
            "Alignment to the start, center or end of the selected side.",
            "'Tethering', a visual connection to its owner component.",
            "Automatic, sensible fallback positions, if the desired placement isn't " +
            "possible due to the position of its owner with regard to the viewport."
        ),
        "For special cases, the tooltip show and hide delays can be customized, " +
        "and the internal tooltip container can be accessed."
    )
    // If needed, permanently override the tooltip position for this component instance:
    // .tooltipPosition(TooltipPosition.BOTTOM_CENTER)
    // Get access to the internal tooltip container to add a CSS class later.
    // Must be called _after_ (re-)setting a tooltip with \`tooltip()\` or \`Tooltip\`!
    // Equivalent to:
    // \`ttc = example.TooltipContainer;\`
    .tooltipContainer((container) => {
        ttc = container;
    });

// Always check \`ttc.Disposed\`!
ttc && !ttc.Disposed && ttc.addClass("my-ttc");

new VTS_App(document.body).append(example);
\`\`\`
`;

const css = `
### CSS example

\`\`\`
.my-ttc {
    ul {
        padding-inline-start: 2rem;
    }
}
\`\`\`
`;

export class TooltipsEx extends BaseExample {
    constructor() {
        super("Tooltips");
    }

    /** @inheritdoc */
    protected override buildExample(): void {
        let ttc: IElementWithChildrenComponent<HTMLElement> | undefined;
        const p = new P(...lines("Hover over this element\nto see the tooltip."))
            .addClass("tt-tether")
            .style({
                padding: "1rem",
                border: "var(--1px) solid lightgrey",
                borderRadius: "1rem",
                overflow: "auto"
            })
            .resizable("both")
            .tooltip(
                "Supported tooltips features:",
                new Ul(
                    "Placement at any side of its owner component (top, end, bottom, start).",
                    "Alignment to the start, center or end of the selected side.",
                    "'Tethering', a visual connection to its owner component.",
                    "Automatic, sensible fallback positions, if the desired placement isn't " +
                    "possible due to the position of its owner with regard to the viewport."
                ),
                "For special use cases, the tooltip show and hide delays can be customized, " +
                "and the internal tooltip container can be accessed."
            )
            // .tooltipPosition(TooltipPosition.BOTTOM_CENTER)
            .tooltipContainer((container) => {
                ttc = container;
            });
        ttc && !ttc.Disposed && ttc.addClass("my-ttc");
        let ls_side: LabeledSelect;
        let ls_alignment: LabeledSelect;
        const setTooltipPosition = () => {
            const position = Object.values(TooltipPosition).find(
                value => value === `tt-${ls_side.Value}-${ls_alignment.Value}`
            );
            position && (p.TooltipPosition = position);
        };
        this
            .append(
                this.markdown(intro),
                this.example([
                    // new Div(p)
                    p
                ], [p]),
                this.markdown("### Configuration"),
                this.properties(
                    ls_side = $.labeledSelect("Tooltip side", [
                        new Option("TOP").value("top"),
                        new Option("END").value("end"),
                        new Option("BOTTOM").value("bottom"),
                        new Option("START").value("start")
                    ])
                        .value("bottom")
                        .on("change", setTooltipPosition),
                    ls_alignment = $.labeledSelect("Tooltip alignment", [
                        new Option("START").value("start"),
                        new Option("CENTER").value("center"),
                        new Option("END").value("end")
                    ])
                        .value("start")
                        .on("change", setTooltipPosition),
                    $.labeledCheckbox("Display tether")
                        .checked(true)
                        .on("checked", (ev) => {
                            p
                                .removeClass("tt-no-tether", "tt-tether")
                                .addClass(ev.$.Checked ? "tt-tether" : "tt-no-tether");
                        })
                ),
                this.markdown(example),
                this.markdown(css)
            );
    }
}
