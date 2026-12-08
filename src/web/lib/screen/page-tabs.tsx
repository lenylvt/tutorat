import { formatCount } from "@/web/lib/format";
import { Tabs, TabsList, TabsTab } from "@/web/lib/ui/tabs";

type PageTab<T extends string> = { value: T; label: string; count?: number };

type PageTabsProps<T extends string> = {
  tabs: ReadonlyArray<PageTab<T>>;
  value: T;
  onChange: (value: T) => void;
};

/** The tab strip under a page title; the open tab lives in the URL, set by the route. */
export function PageTabs<T extends string>({ tabs, value, onChange }: PageTabsProps<T>) {
  return (
    <Tabs
      onValueChange={(next) => {
        const tab = tabs.find((candidate) => candidate.value === next);

        if (tab) {
          onChange(tab.value);
        }
      }}
      value={value}
    >
      {/* Many tabs overflow a phone: the strip scrolls sideways instead of wrapping. */}
      <div className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
        <TabsList>
          {tabs.map((tab) => (
            <TabsTab key={tab.value} value={tab.value}>
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className="text-muted-foreground tabular-nums">{formatCount(tab.count)}</span>
              )}
            </TabsTab>
          ))}
        </TabsList>
      </div>
    </Tabs>
  );
}
