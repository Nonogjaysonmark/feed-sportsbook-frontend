/** @jsxImportSource preact */
import { setBasePath } from "@shoelace-style/shoelace/dist/utilities/base-path.js";

// Register Shoelace components you use
import "@shoelace-style/shoelace/dist/components/alert/alert.js";
import "@shoelace-style/shoelace/dist/components/icon/icon.js";

type Variant = "primary" | "success" | "warning" | "error";

/** Escape text for safe HTML injection */
function escapeHtml(text: unknown) {
  const div = document.createElement("div");
  div.textContent = String(text ?? "");
  return div.innerHTML;
}

/**
 * Configure Shoelace asset path (icons, etc.)
 * Use a fixed version (avoid @2.*) to prevent CDN resolution issues.
 */
export function setupShoelaceBasePath(
  basePath = "https://cdn.jsdelivr.net/npm/@shoelace-style/shoelace@2.15.0/dist/"
) {
  setBasePath(basePath);
}

/**
 * Ensure Shoelace theme CSS is loaded in the *host document*.
 * This is critical for toasts because Shoelace renders the toast stack into document.body.
 */
function ensureShoelaceTheme(
  themeHref = "https://cdn.jsdelivr.net/npm/@shoelace-style/shoelace@2.15.0/dist/themes/light.css"
) {
  const id = "shoelace-theme-light";
  if (document.getElementById(id)) return;

  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = themeHref;
  document.head.appendChild(link);
}

/** Make sure the toast stack is above overlays */
function bumpToastStackZIndex(zIndex = "2147483647") {
  const stack = document.querySelector("sl-toast-stack") as HTMLElement | null;
  if (stack) stack.style.zIndex = zIndex;
}

/**
 * Shadow/embedded-safe notify (same signature as your current usage)
 *
 * @param message - Text to show
 * @param variant - "primary" | "success" | "warning" | "error"
 * @param icon - Shoelace icon name
 * @param duration - Auto-close duration in ms (0 = stay until closed)
 * @param container - Optional: where to temporarily append the alert before toast()
 */
export function notify(
  message: string,
  variant: Variant = "primary",
  icon = "info-circle",
  duration = 3000,
  container?: HTMLElement | ShadowRoot
) {
  // Ensure global CSS exists for the toast stack
  ensureShoelaceTheme();

  const alert = Object.assign(document.createElement("sl-alert"), {
    variant: variant === "error" ? "danger" : variant, // Shoelace uses "danger" not "error"
    closable: true,
    duration
  }) as HTMLElement & { toast: () => Promise<void> };

  alert.innerHTML = `
    <sl-icon name="${escapeHtml(icon)}" slot="icon"></sl-icon>
    ${escapeHtml(message)}
  `;

  // Helpful, but toast stack z-index is the real one
  alert.style.zIndex = "2147483647";

  // Append somewhere (not strictly required, but keeps behavior consistent)
  const target = container ?? document.body;
  if (target instanceof ShadowRoot) target.append(alert);
  else target.appendChild(alert);

  const result = alert.toast();

  // After toast() Shoelace creates/moves things into <sl-toast-stack> in document.body
  // Ensure that stack is above everything
  queueMicrotask(() => bumpToastStackZIndex("2147483647"));

  return result;
}

/* Example usage:
setupShoelaceBasePath(); // optional, but recommended if icons fail
notify("Please check your betslip and try again", "error", "x-circle", 2500);
*/
