import { Em, FigCaption, Figure, Img, Strong } from "@vanilla-ts/dom";
import { BaseExample } from "../BaseExample.js";


const intro = `
A component that encapsulates the DOM element
%\`<figcaption>\`|https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/figcaption%.
It describes the content of its parent §@dom/Figure§ and gives the figure an accessible name.
A caption can combine plain text with other components, such as §@dom/Strong§.

**Class:** \`@vanilla-ts/dom/FigCaption\`
`;

const example = `
### Code example

\`\`\`
import { VTS_App } from "@vanilla-ts/core";
import { Em, FigCaption, Figure, Img, Strong } from "@vanilla-ts/dom";

const photo = new Img("./res/XPR15789.jpg", 3240, 2160, "A cat")
    .style({ display: "block", inlineSize: "100%", blockSize: "auto" });
const caption = new FigCaption(new Strong("Photo 1"), "&#x5c;u2003", new Em("Felis catus"))
    .style({ paddingBlock: "0.5rem" });
const portrait = new Figure(photo, caption)
    .style({ inlineSize: "min(25rem, 100%)", marginInline: "auto", textAlign: "center" });

new VTS_App(document.body).append(portrait);
\`\`\`
`;


export class FigCaptionEx extends BaseExample {
    constructor() {
        super("FigCaption");
    }

    /** @inheritdoc */
    protected override buildExample(): void {
        const photo = new Img("./res/XPR15789.jpg", 3240, 2160, "A cat")
            .style({ display: "block", inlineSize: "100%", blockSize: "auto" });
        const caption = new FigCaption(new Strong("Photo 1"), "\u2003", new Em("Felis catus"))
            .style({ paddingBlock: "0.5rem" });
        const portrait = new Figure(photo, caption)
            .style({ inlineSize: "min(25rem, 100%)", marginInline: "auto", textAlign: "center" });

        this.append(
            this.markdown(intro),
            this.example([portrait]),
            this.markdown(example)
        );
    }
}
