// What local workerd (`vp dev`) throws: it has no jurisdictions. Cloudflare never throws it.
const LOCAL_WORKERD_REFUSAL = "Jurisdiction restrictions are not implemented in workerd.";

/**
 * Keeps a Durable Object namespace in the EU jurisdiction, like the D1 database and the R2 bucket:
 * the school's data must not run or be stored outside the EU.
 */
export function inEu<T extends Rpc.DurableObjectBranded | undefined>(
  namespace: DurableObjectNamespace<T>,
) {
  try {
    return namespace.jurisdiction("eu");
  } catch (error) {
    // Only that exact local refusal falls back, so a deployed namespace can never leave the EU.
    if (error instanceof Error && error.message === LOCAL_WORKERD_REFUSAL) {
      return namespace;
    }

    throw error;
  }
}
