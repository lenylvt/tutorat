import { z } from "zod";

// Sent by public/sw.js when a tapped notification finds the app already open.
const openLinkMessageSchema = z.object({
  type: z.literal("open-link"),
  link: z.string().regex(/^\/(?![/\\])/u),
});

/** Moves the open app to a tapped notification's page without reloading it. */
export function listenForOpenLink(open: (href: string) => void) {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  navigator.serviceWorker.addEventListener("message", (event) => {
    const message = openLinkMessageSchema.safeParse(event.data);

    if (message.success) {
      open(message.data.link);
    }
  });
}
