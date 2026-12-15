import { bootCampusFloor } from "./engine.js";

bootCampusFloor();

// A11Y-01: the immersive layout keeps GroundHeader, GroundFooter and the DOM
// intro clipped to 1x1 px by campus-cinema.css. While the WebGL stage runs they
// stay in the document, but they must not act as dormant tab stops.
// - The clipped header and footer duplicate controls that are visible in the
//   chrome (brand, section nav, theme), so they leave the accessibility tree.
// - The clipped intro is the only screen-reader route to the article list, so it
//   stays in the tree and only leaves the sequential tab order.
// The body.no-webgl path reveals the fallback for everybody: restore everything.
function dormantKey() {
  const classes = document.body.classList;
  return `${classes.contains("campus-cinema-home")}:${classes.contains("no-webgl")}`;
}

let dormantKeyLast = "";

function syncDormantLayers() {
  // N3: only these two classes change dormancy. The body also toggles
  // `is-focus-reading` on every reader scroll threshold crossing; re-running
  // the DOM sweep for that is wasted work, so compare the relevant state first.
  const key = dormantKey();
  if (key === dormantKeyLast) return;
  dormantKeyLast = key;

  const body = document.body;
  if (!body.classList.contains("campus-cinema-home")) return;
  const stageActive = !body.classList.contains("no-webgl");

  document.querySelectorAll<HTMLElement>(".ground-nav, .ground-footer").forEach((el) => {
    if (stageActive) {
      el.setAttribute("inert", "");
      el.setAttribute("aria-hidden", "true");
    } else {
      el.removeAttribute("inert");
      el.removeAttribute("aria-hidden");
    }
  });

  document.querySelectorAll<HTMLAnchorElement>(".campus-sr-only a").forEach((link) => {
    if (stageActive) link.setAttribute("tabindex", "-1");
    else link.removeAttribute("tabindex");
  });
}

syncDormantLayers();
new MutationObserver(syncDormantLayers).observe(document.body, {
  attributes: true,
  attributeFilter: ["class"]
});
