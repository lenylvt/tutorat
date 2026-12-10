import type { ChatMessage } from "../../message-queries";

type Quote = NonNullable<ChatMessage["replyTo"]>;

// Brings the quoted message to the middle and makes it blink once, so the eye finds it.
function showMessage(id: string) {
  const node = document.getElementById(`message-${id}`);

  node?.scrollIntoView({ block: "center" });

  node?.animate([{ opacity: 0.32 }, { opacity: 1 }], { duration: 800, easing: "ease-in" });
}

function quoteText(quote: Quote) {
  if (quote.isDeleted) {
    return "Message supprimé";
  }

  return quote.body === "" ? "Pièce jointe" : quote.body;
}

/** The message a reply answers, at the top of its bubble; a tap goes to it. */
export function QuotedMessage({ quote }: { quote: Quote }) {
  return (
    <button
      aria-label={`Voir le message de ${quote.authorName}`}
      className="flex min-w-0 cursor-pointer flex-col rounded-lg border-s-2 border-s-current bg-background/16 px-2 py-1 text-start text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      onClick={() => showMessage(quote.id)}
      type="button"
    >
      <span className="font-medium">{quote.authorName}</span>
      <span className="line-clamp-2 break-words opacity-80">{quoteText(quote)}</span>
    </button>
  );
}
