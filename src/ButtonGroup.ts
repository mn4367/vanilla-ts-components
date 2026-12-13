import { AriaOrientationAttr, arrowKeyFocusCycle, ComponentFactory, DefaultEventMap, ElementComponentWithChildren, mixinDOMProperties, Orientation, OrientationAttr, ValueEvent } from "@vanilla-ts/core";
import { Button, PressedEvent } from "@vanilla-ts/dom";
import { IconButton } from "./IconButton.js";


/**
 * An event that is emitted when the selection in a button group changes. This event is only emitted
 * if a user interaction causes a change in the selection. Multiple interactions are reported
 * together as one final selection change.
 */
export class ButtonGroupValueEvent extends ValueEvent<ButtonGroup, string[]> { }

/** Additional event(s) for `ButtonGroup`. */
export interface ButtonGroupEventMap extends DefaultEventMap {
    /**
     * A button or an icon button inside the button group is pressed/unpressed. Event handlers can
     * prevent changing the `Pressed` state by calling `preventDefault()`.
     * @see {@link PressedEvent}
     */
    "pressed": PressedEvent<Button | IconButton>;
    /**
     * The selection in a button group has changed. This event is purely informative and can't be
     * cancelled.
     */
    "value": ButtonGroupValueEvent;
}

/**
 * The selection behavior of the button group, determining how buttons can be/must be pressed.
 * "First" refers to the order in `Children`. Empty groups are allowed in every mode.
 */
export enum SelectionMode {
    /**
     * Only one button can be pressed at a time. If multiple buttons are already pressed, only the
     * first one will remain pressed. This implies that when a button is pressed, all other buttons
     * will be unpressed.
     */
    SINGLE = "single",
    /**
     * Only one button can be pressed at a time, and at least one button must be pressed. If this
     * condition is not met, the first button will be automatically pressed if no other button is
     * pressed already. If multiple buttons are already pressed, only the first one of these pressed
     * buttons will remain pressed. The button group ensures that at least one button is always
     * pressed.
     */
    SINGLE_REQUIRED = "single-required",
    /**
     * Multiple buttons can be pressed at the same time. Setting this style on an existing button
     * group will leave the `Pressed` state of all buttons unchanged.
     */
    MULTIPLE = "multiple",
    /**
     * Multiple buttons can be pressed at the same time, and at least one button must be pressed. If
     * this condition is not met, the first button will be automatically pressed if no other button
     * is pressed already. If one or multiple buttons are already pressed setting this style won't
     * change the state `Pressed` of any button in the group. The button group ensures that at least
     * one button is always pressed.
     */
    MULTIPLE_REQUIRED = "multiple-required",
}

/**
 * The semantic role of a button group. This also determines the tab order and keyboard navigation
 * behavior of a button group.
 */
export enum GroupRole {
    /** A toolbar with one tab stop and local arrow-key navigation. */
    Toolbar = "toolbar",
    /** A group whose tab order and keyboard navigation may be managed by its parent. */
    Group = "group",
}

/**
 * A container for a group of buttons. A common use case for this component is the implementation of
 * toolbars or option groups.
 *
 * Features and usage notes:
 *
 * - Buttons added to this group that have a `Pressed` state which is unequal to `undefined` will
 *   form a 'managed group'. The behavior of these buttons is defined by the group's selection mode
 *   and is managed automatically by the component. Buttons that do not have a `Pressed` state can
 *   exist alongside managed buttons but they won't be affected by the group's selection mode and
 *   they also never contribute to the `Values` property. Except for being part of the
 *   role-dependent keyboard navigation they behave like regular buttons.
 *
 * - The `Pressed` state of each button can be changed to `undefined` or `true`/`false` at any time.
 *   The group will automatically update its internal state to reflect these changes.
 *
 * - The `tabindex` property of each button will be managed automatically based on the group's mode
 *   (either `GroupRole.Toolbar` or `GroupRole.Group`). The property isn't restored to its original
 *   value when removing buttons from the group! So it is quite possible that a button removed from
 *   the group has a `tabindex` of `-1` or not the index it had before being added to the group.
 *
 * - The group allows supports enforcing specific selection modes, such as single selection or
 *   multiple selection, depending on the configured `SelectionMode` property.
 *
 * - Changes made through `values()` and `selectionMode()` are checked and corrected with regard to
 *   the configured `SelectionMode` property, if necessary, to maintain a correct selection state.
 *
 * - Disabled child button components do not interfere with the selection state of the group, they
 *   are handled the same way as non-disabled buttons.
 *
 * - The correct behavior of the group is not guaranteed if it contains buttons with the same value.
 *   Using distinct values for each button must be ensured by the developer!
 *
 * - `GroupRole.Toolbar` (the default) provides one tab stop on an enabled button. Arrow keys move
 *   the focus without changing the current selection:
 *
 *   - Left/Right moves the focus in a horizontally aligned group,
 *   - Up/Down in a vertically aligned group.
 *
 *   Both Left/Right and Up/Down wrap at either end and skip disabled buttons and buttons hidden by
 *   `hidden` or CSS `display: none`. The last focused button remains the tab stop in
 *   `GroupRole.Toolbar` mode; initially this is the first enabled button.
 *
 * - `GroupRole.Group` disables local keyboard navigation and leaves tab stops unmanaged. Without a
 *   parent focus manager, buttons retain their natural tab order.
 *
 * - Switching from `GroupRole.Group` to `GroupRole.Toolbar` tries to restore the last focused
 *   button as the tab stop, if possible.
 *
 * - Both `GroupRole.Toolbar` and `GroupRole.Group` should have an accessible name supplied by the
 *   application via `aria-label` or `aria-labelledby`. Toolbar orientation is reflected in
 *   `aria-orientation`.
 *
 * - All `pressed` events triggered by the child buttons are propagated to the button group so that
 *   listeners can listen on the group directly rather than on the individual buttons.
 *
 * - Both emitted events (`pressed` and `value`) are only triggered by user interactions and not by
 *   programmatic changes to any of the child buttons or the group itself.
 *
 * - `pressed` is dispatched before the button changes state; its details contain the intended
 *   state and `preventDefault()` cancels the change. `values()` and `selectionMode()` normalize
 *   synchronously, while direct `Pressed` assignments and child list changes are normalized by a
 *   `MutationObserver`. Synchronous event handlers may therefore observe an intermediate selection.
 *
 * - `value` is emitted in a microtask after a user interaction and selection normalization.
 *   Interactions within the same batch are reported as one final change. Programmatic changes alone
 *   do not emit it, but changes made before a pending user interaction is processed may affect its
 *   payload or suppress the event. Use `Values` to read the normalized result of user interactions.
 */
export class ButtonGroup<EventMap extends ButtonGroupEventMap = ButtonGroupEventMap> extends ElementComponentWithChildren<HTMLDivElement, Button | IconButton, EventMap> { // eslint-disable-line @typescript-eslint/no-unsafe-declaration-merging
    #groupRole: GroupRole;
    #selectionMode: SelectionMode;
    #mutationObserver: MutationObserver;
    #onPressedFnc = this.#onPressed.bind(this) as EventListener;
    #onKeyDownFnc = this.#onKeyDown.bind(this);
    #onFocusInFnc = this.#onFocusIn.bind(this);
    #pendingUserChanges: { Button: Button | IconButton; Event: PressedEvent<Button | IconButton>; }[] = []; // eslint-disable-line jsdoc/require-jsdoc
    #lastTabStop?: Button | IconButton;

    /**
     * Create ButtonGroup component.
     * @param buttons The buttons to be added to the button group.
     * @param selectionMode The selection behavior of the button group, determining how buttons can
     * be/must be pressed. Default: `SelectionMode.SINGLE_REQUIRED`.
     * @param orientation The orientation of the button group. Default: `Orientation.HORIZONTAL`.
     * @param groupRole The semantic role and keyboard behavior. Default: `GroupRole.Toolbar`.
     */
    constructor(buttons: (Button | IconButton)[], selectionMode: SelectionMode = SelectionMode.SINGLE_REQUIRED, orientation: Orientation = Orientation.HORIZONTAL, groupRole: GroupRole = GroupRole.Toolbar) {
        super("div");
        this.DOM.addEventListener("pressed", this.#onPressedFnc);
        this.DOM.addEventListener("keydown", this.#onKeyDownFnc);
        this.DOM.addEventListener("focusin", this.#onFocusInFnc);
        this
            .orientation(orientation)
            .append(...buttons)
            .groupRole(groupRole)
            .selectionMode(selectionMode)
            .#setTabStops();
        this.#startMutationObserver();
    }

    /**
     * Get all managed buttons. Managed buttons are those that have a `Pressed` state which is not
     * `undefined` so they can be selected or deselected.
     */
    public get SelectableButtons(): (Button | IconButton)[] {
        return this.Children.filter(button => this.DOM.contains(button.DOM) && button.Pressed !== undefined);
    }

    /**
     * Get/set the semantic role. The role also determines the keyboard navigation behavior.
     * `GroupRole.Toolbar` manages focus locally in the form of a 'roving tab index';
     * `GroupRole.Group` leaves focus management to the application.
     */
    public get GroupRole(): GroupRole {
        return this.#groupRole;
    }
    /** @inheritdoc */
    public set GroupRole(v: GroupRole) {
        this.groupRole(v);
    }

    /**
     * Set the semantic role. The role also determines the keyboard navigation behavior.
     * @param v `GroupRole.Toolbar` manages focus locally in form of a 'roving tab index';
     * `GroupRole.Group` leaves focus management to the application.
     * @returns This instance.
     */
    public groupRole(v: GroupRole): this {
        this.#groupRole = v;
        this.role(v);
        /**
         * Re-apply the current orientation to ensure the correct type (ARIA based or not) and
         * update the tab stops accordingly.
         */
        this.orientation(this.Orientation);
        this.#setTabStops();
        return this;
    }

    /**
     * Get/set the values of all buttons in the group. This will set the `Pressed` state of a button
     * in the group to `true` only if the given array `v` contains the button's value. The resulting
     * selection is adjusted to the current group selection style:
     * - Moving from multiple-selection to single-selection will keep only the first of the
     *   previously pressed buttons. If none were pressed, the first button is selected.
     * - Setting multiple values in single-selection modes sets only the first matching button to
     *   `Pressed`.
     * - Setting an empty array will clear all selections except in required selection modes. In the
     *   latter case, the first of the previously pressed buttons is kept selected or the first
     *   button in the group is selected if none were previously pressed.
     */
    public get Values(): string[] {
        return this.SelectableButtons
            .filter(button => button.Pressed)
            .map(button => button.Value);
    }
    /** @inheritdoc */
    public set Values(v: string[]) {
        this.values(v);
    }

    /**
     * Set the values of all buttons in the group. This will set the `Pressed` state of a button in
     * the group to `true` only if the given array `v` contains the button's value. The resulting
     * selection is adjusted to the current group selection style:
     * - Moving from multiple-selection to single-selection will keep only the first of the
     *   previously pressed buttons. If none were pressed, the first button is selected.
     * - Setting multiple values in single-selection modes sets only the first matching button to
     *   `Pressed`.
     * - Setting an empty array will clear all selections except in required selection modes. In the
     *   latter case, the first of the previously pressed buttons is kept selected or the first
     *   button in the group is selected if none were previously pressed.
     * @param v The array of values to be set for the buttons in the group.
     * @returns This instance.
     */
    public values(v: string[]): this {
        const selectable = this.SelectableButtons;
        const previouslyPressed = selectable.find(button => button.Pressed === true);
        for (const button of selectable) {
            button.Pressed = v.includes(button.Value);
        }
        this.#normalizeSelection(selectable.some(button => button.Pressed === true) ? undefined : previouslyPressed);
        return this;
    }

    /**
     * Get/set the selection mode of the button group.
     */
    public get SelectionMode(): SelectionMode {
        return this.#selectionMode;
    }
    /** @inheritdoc */
    public set SelectionMode(v: SelectionMode) {
        this.selectionMode(v);
    }

    /**
     * Set the selection mode of the button group.
     * @param v The new selection mode.
     * @returns This instance.
     */
    public selectionMode(v: SelectionMode): this {
        this.#selectionMode = v;
        this.removeClass("select-single", "select-single-required", "select-multiple", "select-multiple-required");
        switch (this.#selectionMode) {
            case SelectionMode.SINGLE:
                this.addClass("select-single");
                break;
            case SelectionMode.SINGLE_REQUIRED:
                this.addClass("select-single-required");
                break;
            case SelectionMode.MULTIPLE:
                this.addClass("select-multiple");
                break;
            case SelectionMode.MULTIPLE_REQUIRED:
                this.addClass("select-multiple-required");
                break;
            default:
                break;
        }
        this.#normalizeSelection();
        return this;
    }

    /**
     * Get all buttons of this button group. Equivalent to `<buttongroup>Children` but with a more
     * descriptive name.
     */
    public get Buttons(): (Button | IconButton)[] {
        return this.Children;
    }

    /**
     * Normalize the selected button by applying the current selection rules.
     * @param preferred The button, which takes precedence when pressed in a single-selection mode,
     * or is restored if unpressing it would leave a required group without a selection.
     */
    #normalizeSelection(preferred?: Button | IconButton): void {
        try {
            const selectable = this.SelectableButtons;
            const isSingleMode = this.#selectionMode === SelectionMode.SINGLE || this.#selectionMode === SelectionMode.SINGLE_REQUIRED;
            if (preferred && !selectable.includes(preferred)) {
                preferred = undefined;
            }
            // The selected button is either the preferred one (if pressed) or the first pressed in the
            // current array of selectable buttons.
            const selected = preferred?.Pressed === true ? preferred : selectable.find(button => button.Pressed === true);
            if (isSingleMode && selected) {
                for (const button of selectable) {
                    // Unpress all except the preferred/first pressed.
                    button !== selected && button.Pressed === true && (button.Pressed = false);
                }
            }
            const required = this.#selectionMode === SelectionMode.SINGLE_REQUIRED || this.#selectionMode === SelectionMode.MULTIPLE_REQUIRED;
            // A selection is required but there is no button selected => use preferred or first button.
            if (required && !selected) {
                const fallback = preferred ?? selectable[0];
                fallback && (fallback.Pressed = true);
            }
        } finally {
            this.#setTabStops();
            // Discard mutations to avoid observer feedback loops.
            this.#mutationObserver?.takeRecords();
        }
    }

    /**
     * Start observing mutations on the button group's DOM. This includes removing/adding buttons
     * from/to the group.
     */
    #startMutationObserver() {
        this.#mutationObserver = new MutationObserver(records => {
            const buttons = this.SelectableButtons;
            const changed = records.findLast(record =>
                record.attributeName === "aria-pressed"
                && record.oldValue !== "true"
                && buttons.some(button => button.DOM === record.target && button.Pressed === true))
                ?? records.findLast(record =>
                    record.attributeName === "aria-pressed"
                    && buttons.some(button => button.DOM === record.target));
            this.#normalizeSelection(buttons.find(button => button.DOM === changed?.target));
        });
        this.#mutationObserver.observe(this.DOM, {
            /* eslint-disable jsdoc/require-jsdoc */
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["aria-pressed", "disabled", "aria-disabled", "tabindex", "hidden", "class", "style"],
            attributeOldValue: true
            /* eslint-enable */
        });
    }

    /**
     * Get the buttons currently available for keyboard navigation.
     * @returns Focusable buttons.
     */
    #navigableButtons(): (Button | IconButton)[] {
        return this.Children.filter(button =>
            !button.Disabled
            && !button.ParentDisabled
            && !button.DOM.matches(":disabled")
            && !button.DOM.hidden
            && button.DOM.ownerDocument.defaultView?.getComputedStyle(button.DOM).visibility !== "hidden"
            && button.DOM.ownerDocument.defaultView?.getComputedStyle(button.DOM).display !== "none"
            && this.DOM.contains(button.DOM)
        );
    }

    /**
     * Set the tab stops for the buttons within the group based on the group role and the last
     * stored tab stop.
     * @returns This instance.
     */
    #setTabStops(): this {
        const navigable = this.#navigableButtons();
        if (this.#lastTabStop && !navigable.includes(this.#lastTabStop)) {
            this.#lastTabStop = undefined;
        }
        if (this.#groupRole === GroupRole.Toolbar) {
            for (const button of navigable) {
                button.Tabbable && button.tabbable(false);
            }
            this.#lastTabStop === undefined && (this.#lastTabStop = navigable[0]);
            this.#lastTabStop?.tabbable(true);
        } else {
            for (const button of navigable) {
                !button.Tabbable && button.tabbable(true);
            }
        }
        return this;
    }

    /**
     * Remember the most recently focused button.
     * @param ev The focus event bubbling from a child button.
     */
    #onFocusIn(ev: FocusEvent): void {
        if (ev.target instanceof Node) {
            const target = ev.target;
            const button = this.Children.find(child => child.DOM.contains(target));
            if (button) {
                this.#lastTabStop = button;
                this.#setTabStops();
            }
        }
    }

    /**
     * Move focus along the group's orientation (without changing the selection).
     * @param ev The keyboard event bubbling from a child button.
     */
    #onKeyDown(ev: KeyboardEvent): void {
        if (this.#groupRole === GroupRole.Toolbar && ev.target instanceof Node) {
            const buttons = this.#navigableButtons();
            arrowKeyFocusCycle(
                ev,
                this,
                buttons.findIndex(button => button.DOM.contains(<Node>ev.target)),
                buttons
            );
        }
    }

    /**
     * Handle the pressed event for a button within the group. This code ensures that at least one
     * button remains pressed, if the selection mode is `SINGLE_REQUIRED` or `MULTIPLE_REQUIRED`.
     * @param ev The pressed event triggered by a button within the group.
     */
    #onPressed(ev: PressedEvent<Button | IconButton>) {
        const selectable = this.SelectableButtons;
        const button = selectable.find(child => child.DOM === ev.target);
        if (!button) {
            return;
        }
        if (ev.defaultPrevented) {
            return;
        }
        const required = this.#selectionMode === SelectionMode.SINGLE_REQUIRED || this.#selectionMode === SelectionMode.MULTIPLE_REQUIRED;
        if (
            button
            && required
            && ev.$.Pressed === false
            && !selectable.some(child => child !== button && child.Pressed === true)
        ) {
            ev.preventDefault();
            return;
        }
        const before = selectable.filter(child => child.Pressed === true);
        const awaitingEvents = this.#pendingUserChanges.length > 0;
        this.#pendingUserChanges.push({ Button: button, Event: ev }); // eslint-disable-line jsdoc/require-jsdoc
        if (!awaitingEvents) {
            queueMicrotask(() => {
                const changes = this.#pendingUserChanges;
                this.#pendingUserChanges = [];
                if (this.Disposed) {
                    return;
                }
                const buttons = this.Children;
                /**
                 * Dispatching events has finished, now find the last entry
                 * - with an event that was not prevented and
                 * - a button that is still part of the group's children and
                 * - a button whose pressed state matches the event's announced pressed state.
                 */
                const changed = changes.findLast(change => !change.Event.defaultPrevented
                    && buttons.includes(change.Button)
                    && change.Button.Pressed === change.Event.$.Pressed);
                if (!changed) {
                    return;
                }
                this.#normalizeSelection(changed.Button);
                const after = this.SelectableButtons.filter(child => child.Pressed === true);
                if (before.length !== after.length || before.some((child, index) => child !== after[index])) {
                    this.emit(new ButtonGroupValueEvent("value", this, { Value: this.Values })); // eslint-disable-line jsdoc/require-jsdoc
                }
            });
        }
    }

    /** @inheritdoc */
    public override dispose(): void {
        this.#pendingUserChanges = [];
        this.#mutationObserver.disconnect();
        this.DOM.removeEventListener("pressed", this.#onPressedFnc);
        this.DOM.removeEventListener("keydown", this.#onKeyDownFnc);
        this.DOM.removeEventListener("focusin", this.#onFocusInFnc);
        super.dispose();
    }

    static {
        /** Mixin additional DOM attributes/properties. */
        mixinDOMProperties(
            this,
            OrientationAttr<HTMLDivElement>,
            /** Overrides the `orientation()` function of the `OrientationAttr` mixin. */
            AriaOrientationAttr
        );
    }
}

// Augment the class with the orientation API supplied by mixinDOMProperties().
export interface ButtonGroup<EventMap extends ButtonGroupEventMap = ButtonGroupEventMap> extends ElementComponentWithChildren<HTMLDivElement, Button | IconButton, EventMap>, // eslint-disable-line jsdoc/require-jsdoc
    OrientationAttr<HTMLDivElement, EventMap> { }

/**
 * Factory for `ButtonGroup` components.
 */
export class ButtonGroupFactory<T> extends ComponentFactory<ButtonGroup> {
    /**
     * Create ButtonGroup component.
     * @param buttons The buttons to be added to the button group.
     * @param selectionMode The selection behavior of the button group, determining how buttons can
     * be/must be pressed. Default: `SelectionMode.SINGLE_REQUIRED`.
     * @param orientation The orientation of the button group. Default: `Orientation.HORIZONTAL`.
     * @param groupRole The semantic role and keyboard behavior. Default: `GroupRole.Toolbar`.
     * @param data Optional arbitrary data passed to the `setupComponent()` function of the factory.
     * @returns ButtonGroup component.
     */
    public buttonGroup(buttons: (Button | IconButton)[], selectionMode: SelectionMode = SelectionMode.SINGLE_REQUIRED, orientation: Orientation = Orientation.HORIZONTAL, groupRole: GroupRole = GroupRole.Toolbar, data?: T): ButtonGroup {
        return this.setupComponent(new ButtonGroup(buttons, selectionMode, orientation, groupRole), data);
    }
}
