/**
 * Keeps a Durable Object namespace in the EU jurisdiction, like the D1 database and the R2 bucket:
 * the school's data must not run or be stored outside the EU.
 */
export function inEu<T extends Rpc.DurableObjectBranded | undefined>(
  namespace: DurableObjectNamespace<T>,
) {
  return namespace.jurisdiction("eu");
}
