/** The line an empty list shows in a person's file. */
export function Nothing({ children }: { children: string }) {
  return <p className="px-4 py-3 text-muted-foreground">{children}</p>;
}
