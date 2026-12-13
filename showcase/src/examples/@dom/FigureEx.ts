import { Code, FigCaption, Figure, Pre } from "@vanilla-ts/dom";
import { BaseExample } from "../BaseExample.js";


const intro = `
A component that encapsulates the DOM element
%\`<figure>\`|https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/figure%.
It groups self-contained content, such as an image or a code listing, with an optional §@dom/FigCaption§.
Pass the caption as the first argument to place it above the content or as the last argument to
place it below. The constructor throws a \`TypeError\` if a caption appears between other children
or if you pass more than one caption.

**Class:** \`@vanilla-ts/dom/Figure\`
`;

const example = `
### Code example

\`\`\`
import { VTS_App } from "@vanilla-ts/core";
import { Code, FigCaption, Figure, Pre } from "@vanilla-ts/dom";

const captionFirst = new Figure(
    new FigCaption("Listing 1. Double each number."),
    new Pre(new Code("[1, 2, 3].map(n => n * 2)"))
);
const captionLast = new Figure(
    new Pre(new Code("[1, 2, 3].filter(n => n % 2 === 0)")),
    new FigCaption("Listing 2. Keep only even numbers.")
);

new VTS_App(document.body).append(captionFirst, captionLast);
\`\`\`
`;


export class FigureEx extends BaseExample {
    constructor() {
        super("Figure");
    }

    /** @inheritdoc */
    protected override buildExample(): void {
        const captionFirst = new Figure(
            new FigCaption("Listing 1. Double each number."),
            new Pre(new Code("[1, 2, 3].map(n => n * 2)")).addClass("no-copy-btn")
        );
        const captionLast = new Figure(
            new Pre(new Code("[1, 2, 3].filter(n => n % 2 === 0)")).addClass("no-copy-btn"),
            new FigCaption("Listing 2. Keep only even numbers.")
        );

        this.append(
            this.markdown(intro),
            this.example([captionFirst, captionLast]),
            this.markdown(example)
        );
    }
}
