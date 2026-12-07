/**
 * A temporary id for an item shown before the server answers. Not crypto.randomUUID: browsers
 * only offer it on HTTPS and localhost, and the app is also opened over plain HTTP on the LAN.
 */
export function pendingId() {
  const words = crypto.getRandomValues(new Uint32Array(3));

  return `pending-${Array.from(words, (word) => word.toString(36)).join("-")}`;
}
