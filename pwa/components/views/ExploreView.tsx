"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { farmAvailableNow, farms, productsOfFarm, type Category, type Farm, type Product } from "@/lib/data";
import { num, type DictKey } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { IconSearch, Use } from "@/components/Art";
import { CartButton, EmptyState, FarmCard, LangToggle, SampleTag } from "@/components/ui";

type Filter = "all" | Category | "now";
const FILTERS: { id: Filter; key: DictKey }[] = [
  { id: "all", key: "fAll" },
  { id: "dates", key: "fDates" },
  { id: "honey", key: "fHoney" },
  { id: "vegetables", key: "fVeg" },
  { id: "now", key: "fNow" },
];

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[ً-ٰٟ]/g, "").trim();

function farmText(f: Farm) {
  return [f.name.en, f.name.ar, f.town.en, f.town.ar, f.speciality.en, f.speciality.ar, ...f.knownFor.flatMap((k) => [k.en, k.ar])].join(" ");
}

export function ExploreView() {
  const params = useSearchParams();
  const initialFilter = (params.get("filter") as Filter) || "all";
  const [filter, setFilter] = useState<Filter>(FILTERS.some((f) => f.id === initialFilter) ? initialFilter : "all");
  const [query, setQuery] = useState(params.get("q") ?? "");
  const { t, tr, lang } = useStore();

  const results = useMemo(() => {
    const q = norm(query);
    return farms
      .filter((f) => (filter === "all" ? true : filter === "now" ? farmAvailableNow(f.id) : f.categories.includes(filter)))
      .map((f) => {
        const prods = productsOfFarm(f.id);
        if (!q) return { farm: f, matches: [] as Product[], ok: true };
        const matches = prods.filter((p) => norm(`${p.name.en} ${p.name.ar}`).includes(q));
        return { farm: f, matches, ok: norm(farmText(f)).includes(q) || matches.length > 0 };
      })
      .filter((r) => r.ok);
  }, [filter, query]);

  // Keep the address shareable without adding history entries on every keystroke.
  const syncUrl = (f: Filter, q: string) => {
    const sp = new URLSearchParams();
    if (f !== "all") sp.set("filter", f);
    if (q) sp.set("q", q);
    const qs = sp.toString();
    window.history.replaceState(window.history.state, "", qs ? `/farms?${qs}` : "/farms");
  };

  const clear = () => {
    setFilter("all");
    setQuery("");
    syncUrl("all", "");
  };

  return (
    <main className="page">
      <div className="topbar">
        <h1 className="ptitle">{t("exploreTitle")}</h1>
        <div className="row">
          <SampleTag />
          <LangToggle />
          <CartButton />
        </div>
      </div>

      <label className="search">
        <IconSearch />
        <span className="sr-only">{t("searchPh")}</span>
        <input
          type="search"
          value={query}
          placeholder={t("searchPh")}
          onChange={(e) => {
            setQuery(e.target.value);
            syncUrl(filter, e.target.value);
          }}
          enterKeyHint="search"
        />
        {query && (
          <button
            type="button"
            className="clear"
            aria-label="Clear"
            onClick={() => {
              setQuery("");
              syncUrl(filter, "");
            }}
          >
            ×
          </button>
        )}
      </label>

      <div className="filters" role="group" aria-label="Filters">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            className={filter === f.id ? "on" : ""}
            aria-pressed={filter === f.id}
            onClick={() => {
              setFilter(f.id);
              syncUrl(f.id, query);
            }}
          >
            {t(f.key)}
          </button>
        ))}
      </div>

      {results.length > 0 ? (
        <>
          <p className="result-meta muted">
            {num(results.length, lang)} {results.length === 1 ? t("farmCount1") : t("farmsCount")}
          </p>
          <div className="results">
            {results.map(({ farm, matches }) => (
              <div key={farm.id}>
                <FarmCard farm={farm} wide />
                {(matches.length > 0 || farmAvailableNow(farm.id)) && (
                  <div style={{ padding: "0 6px" }}>
                    {farmAvailableNow(farm.id) && <span className="now-dot">{t("readyNow")}</span>}
                    {matches.length > 0 && (
                      <div className="match-row">
                        {matches.map((p) => (
                          <Link key={p.id} href={`/products/${p.id}`}>
                            <span>{tr(p.name)}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      ) : (
        <EmptyState title={t("noMatch")} text={t("noMatchP")} art={<Use id="palm" width={44} height={56} style={{ color: "#9DB58A" }} />}>
          <button className="btn ghost sm" onClick={clear}>
            {t("clearFilters")}
          </button>
        </EmptyState>
      )}
    </main>
  );
}
