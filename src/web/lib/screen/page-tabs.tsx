import { ChoiceSelect } from "@/web/lib/controls/choice-select";
import { formatCount } from "@/web/lib/format";
import { useFitsInline } from "@/web/lib/hooks/use-fits-inline";
import { InfoHint } from "@/web/lib/screen/info-hint";
import { Tabs, TabsList, TabsTab } from "@/web/lib/ui/tabs";

type PageTab<T extends string> = {
  value: T;
  label: string;
  count?: number;
  /** How the tab works, behind an info button right after the strip while the tab is open. */
  hint?: string;
};

type PageTabsProps<T extends string> = {
  tabs: ReadonlyArray<PageTab<T>>;
  value: T;
  onChange: (value: T) => void;
};

function hasCount(tab: PageTab<string>): tab is PageTab<string> & { count: number } {
  return tab.count !== undefined && tab.count > 0;
}

/** The tab strip under a page title; the open tab lives in the URL, set by the route. */
export function PageTabs<T extends string>({ tabs, value, onChange }: PageTabsProps<T>) {
  const { containerRef, contentRef, isFitting } = useFitsInline<HTMLDivElement, HTMLDivElement>();
  const hint = tabs.find((tab) => tab.value === value)?.hint;

  return (
    <div className="min-w-0" ref={containerRef}>
      {isFitting ? (
        // The strip and its hint are measured together, so the hint never pushes past the edge.
        <div className="flex w-max items-center gap-1 max-sm:w-full" ref={contentRef}>
          <Tabs
            className="max-sm:min-w-0 max-sm:flex-1"
            onValueChange={(next) => {
              const tab = tabs.find((candidate) => candidate.value === next);

              if (tab) {
                onChange(tab.value);
              }
            }}
            value={value}
          >
            <TabsList className="max-sm:w-full">
              {tabs.map((tab) => (
                <TabsTab key={tab.value} value={tab.value}>
                  {tab.label}
                  {hasCount(tab) && (
                    <span className="text-muted-foreground tabular-nums">
                      {formatCount(tab.count)}
                    </span>
                  )}
                </TabsTab>
              ))}
            </TabsList>
          </Tabs>
          {hint && <InfoHint>{hint}</InfoHint>}
        </div>
      ) : (
        <div className="flex items-center gap-1">
          {/* A strip wider than the screen would hide tabs past the edge: a menu shows them all. */}
          <ChoiceSelect
            ariaLabel="Onglet"
            className="min-w-0 flex-1 sm:w-64 sm:flex-none"
            onChange={onChange}
            options={tabs.map((tab) => ({
              value: tab.value,
              label: hasCount(tab) ? `${tab.label} (${formatCount(tab.count)})` : tab.label,
            }))}
            placeholder="Onglet"
            value={value}
          />
          {hint && <InfoHint>{hint}</InfoHint>}
        </div>
      )}
    </div>
  );
}
