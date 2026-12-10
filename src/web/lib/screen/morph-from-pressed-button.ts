/**
 * A dialog is its button, expanded: it opens where the button sits, stretching up and down as far
 * as the screen allows, and folds back into it.
 */

// Past this, the last press is not what opened the dialog (it was opened by a request's answer).
const PRESS_MAX_AGE_MS = 1000;
// How close to the screen edge a panel may go when its button sits there (the header's bell).
const EDGE_PX = 8;

type Press = { rect: DOMRect; radius: number; color: string; at: number };

let lastPress: Press | null = null;

if (typeof document !== "undefined") {
  // Captured at the click: a menu item is gone by the time its dialog mounts, and iOS does not
  // focus tapped buttons, so `document.activeElement` cannot tell.
  document.addEventListener(
    "click",
    (event) => {
      const pressed =
        // oxlint-disable-next-line @nkzw/no-instanceof -- a DOM event target, never from another realm, and the only typed way to reach closest()
        event.target instanceof Element
          ? event.target.closest("button, a, [role^='menuitem']")
          : null;

      if (!pressed) {
        return;
      }

      const rect = pressed.getBoundingClientRect();
      const style = getComputedStyle(pressed);

      lastPress = {
        rect,
        radius: Math.min(Number.parseFloat(style.borderTopLeftRadius) || 0, rect.height / 2),
        color: style.backgroundColor,
        at: performance.now(),
      };
    },
    { capture: true },
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/** Centres the panel on the button, pushed back inside the screen where it would overflow. */
function placeOverButton(popup: HTMLElement, button: DOMRect) {
  popup.style.position = "";
  popup.style.top = "";
  popup.style.bottom = "";
  popup.style.left = "";
  popup.style.width = "";
  popup.style.maxHeight = "";

  const { width, height } = popup.getBoundingClientRect();
  const screen = popup.parentElement ? getComputedStyle(popup.parentElement) : null;
  const padding = (side: string) => Number.parseFloat(screen?.getPropertyValue(side) ?? "") || 0;
  // The screen's own margins, narrowed when the button is closer to an edge than they are.
  const minTop = clamp(button.top, EDGE_PX, padding("padding-top"));
  const minBottom = clamp(window.innerHeight - button.bottom, EDGE_PX, padding("padding-bottom"));
  const minLeft = clamp(button.left, EDGE_PX, padding("padding-left"));
  const minRight = clamp(window.innerWidth - button.right, EDGE_PX, padding("padding-right"));
  const fittedWidth = Math.min(width, window.innerWidth - minLeft - minRight);
  const fittedHeight = Math.min(height, window.innerHeight - minTop - minBottom);

  const top = clamp(
    button.top + button.height / 2 - fittedHeight / 2,
    minTop,
    window.innerHeight - minBottom - fittedHeight,
  );

  const left = clamp(
    button.left + button.width / 2 - fittedWidth / 2,
    minLeft,
    window.innerWidth - minRight - fittedWidth,
  );

  popup.style.position = "fixed";
  popup.style.left = `${left}px`;
  popup.style.width = `${fittedWidth}px`;

  // Content that grows later (a second step) pushes away from the nearer edge, into free space.
  if (button.top + button.height / 2 > window.innerHeight / 2) {
    const bottom = window.innerHeight - top - fittedHeight;

    popup.style.bottom = `${bottom}px`;
    popup.style.maxHeight = `${window.innerHeight - bottom - minTop}px`;
  } else {
    popup.style.top = `${top}px`;
    popup.style.maxHeight = `${window.innerHeight - top - minBottom}px`;
  }
}

/** Tells the surface where the button is inside the panel: its shape at both ends. */
function setButtonShape(popup: HTMLElement, { rect, radius }: Press) {
  const panel = popup.getBoundingClientRect();

  popup.style.setProperty("--morph-top", `${rect.top - panel.top}px`);

  popup.style.setProperty("--morph-right", `${panel.right - rect.right}px`);

  popup.style.setProperty("--morph-bottom", `${panel.bottom - rect.bottom}px`);

  popup.style.setProperty("--morph-left", `${rect.left - panel.left}px`);

  popup.style.setProperty("--morph-radius", `${radius}px`);
}

/** Puts a popup over the button that opened it. Returns the cleanup, if there is anything to undo. */
export function morphFromPressedButton(popup: HTMLElement | null) {
  const press = lastPress;

  if (!popup || !press || performance.now() - press.at > PRESS_MAX_AGE_MS) {
    return undefined;
  }

  const surface = popup.querySelector<HTMLElement>("[data-morph-surface]");
  const animated = surface ? [popup, surface] : [popup];

  // Without this, the starting shape itself would be animated to.
  for (const element of animated) {
    element.style.transition = "none";
  }

  placeOverButton(popup, press.rect);

  setButtonShape(popup, press);

  // A see-through button (ghost, menu item) has no color to start from.
  if (press.color !== "rgba(0, 0, 0, 0)") {
    popup.style.setProperty("--morph-color", press.color);
  }

  // Reading a layout value applies the styles above before transitions come back.
  void popup.offsetHeight;

  for (const element of animated) {
    element.style.transition = "";
  }

  // The way back must match the panel as it is when it closes, not as it opened.
  const resize = new ResizeObserver(() => setButtonShape(popup, press));
  const replace = () => placeOverButton(popup, press.rect);

  resize.observe(popup);

  window.addEventListener("resize", replace);

  return () => {
    resize.disconnect();

    window.removeEventListener("resize", replace);
  };
}
