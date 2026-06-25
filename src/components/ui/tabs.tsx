type Tab = {
  label: string;
  value: string;
  active?: boolean;
};

export function Tabs({ tabs }: { tabs: Tab[] }) {
  return (
    <div className="tabs" role="tablist" aria-label="View selector">
      {tabs.map((tab) => (
        <button
          aria-selected={Boolean(tab.active)}
          className={`tab ${tab.active ? "active" : ""}`}
          key={tab.value}
          role="tab"
          type="button"
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
