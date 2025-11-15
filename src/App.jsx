import React, { useEffect, useMemo, useState, useRef } from "react";
import Fuse from "fuse.js";
import "./index.css"; // make sure this file exists and is imported

/* simple debounce hook */
function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

/* highlight helper */
function Highlight({ text = "", query = "" }) {
  if (!query) return <>{text}</>;
  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const idx = lowerText.indexOf(lowerQuery);
  if (idx === -1) return <>{text}</>;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + query.length);
  const after = text.slice(idx + query.length);
  return (
    <>
      {before}
      <mark className="highlight">{match}</mark>
      {after}
    </>
  );
}

export default function App() {
  // <- DEFINE PAGE_SIZE before using it
  const PAGE_SIZE = 6;

  const initialTopics = useMemo(
    () => [
      { id: 1, name: "Thermodynamics", category: "Physics" },
      { id: 2, name: "Data Structures", category: "Computer Science" },
      { id: 3, name: "Organic Chemistry", category: "Chemistry" },
      { id: 4, name: "Microeconomics", category: "Economics" },
      { id: 5, name: "Machine Learning", category: "Computer Science" },
      { id: 6, name: "Classical Mechanics", category: "Physics" },
      { id: 7, name: "Linear Algebra", category: "Mathematics" },
      { id: 8, name: "Thermal Physics", category: "Physics" },
      { id: 9, name: "Algorithms", category: "Computer Science" },
      { id: 10, name: "Inorganic Chemistry", category: "Chemistry" }
    ],
    []
  );

  const LS_QUERY = "totle_query_v1";
  const LS_CATEGORY = "totle_category_v1";

  const [query, setQuery] = useState(() => {
    try {
      return localStorage.getItem(LS_QUERY) || "";
    } catch {
      return "";
    }
  });
  const [category, setCategory] = useState(() => {
    try {
      return localStorage.getItem(LS_CATEGORY) || "All";
    } catch {
      return "All";
    }
  });

  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const debouncedQuery = useDebounce(query, 300);
  useEffect(() => {
    try {
      localStorage.setItem(LS_QUERY, debouncedQuery);
    } catch {}
  }, [debouncedQuery]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_CATEGORY, category);
    } catch {}
  }, [category]);

  const categories = useMemo(() => {
    const set = new Set(initialTopics.map((t) => t.category));
    return ["All", ...Array.from(set)];
  }, [initialTopics]);

  const fuse = useMemo(() => {
    return new Fuse(initialTopics, {
      keys: ["name", "category"],
      threshold: 0.35,
      ignoreLocation: true,
      minMatchCharLength: 1
    });
  }, [initialTopics]);

  const filtered = useMemo(() => {
    let results;
    const q = debouncedQuery.trim();
    if (q.length > 0) {
      results = fuse.search(q).map((r) => r.item);
    } else {
      results = initialTopics.slice();
    }

    if (category && category !== "All") {
      results = results.filter((t) => t.category === category);
    }

    return results;
  }, [debouncedQuery, category, fuse, initialTopics]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [debouncedQuery, category]);

  const inputRef = useRef(null);

  const handleClear = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
    }
    if (e.key === "Escape") {
      handleClear();
    }
  };

  const handleLoadMore = () => {
    setVisibleCount((c) => c + PAGE_SIZE);
  };

  const onCardKeyDown = (e, topic) => {
    if (e.key === "Enter") {
      e.currentTarget.blur();
      console.log("Activated:", topic.name);
    }
  };

  return (
    <main className="app">
      <header className="header">
        <h1 className="title">TOTLE — Topic Catalogue</h1>

        <div className="controls" role="search" aria-label="Search topics">
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search topics ..."
            aria-label="Search topics"
            className="search"
          />

          <select
            aria-label="Filter by category"
            className="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            onClick={handleClear}
            className="clear-btn"
            aria-label="Clear search"
            title="Clear (Esc)"
          >
            Clear
          </button>
        </div>
      </header>

      <section
        className="topics-container"
        role="list"
        aria-label="Topic results"
      >
        {filtered.length === 0 ? (
          <div className="no-found" role="status" aria-live="polite">
            No topics found
          </div>
        ) : (
          filtered.slice(0, visibleCount).map((topic) => (
            <article
              key={topic.id}
              className="topic-card"
              tabIndex={0}
              role="listitem"
              aria-label={`${topic.name}, category ${topic.category}`}
              onKeyDown={(e) => onCardKeyDown(e, topic)}
            >
              <h3 className="topic-name">
                <Highlight text={topic.name} query={debouncedQuery} />
              </h3>
              <p className="topic-category">{topic.category}</p>
            </article>
          ))
        )}
      </section>

      {filtered.length > visibleCount && (
        <div className="load-more-wrap">
          <button
            onClick={handleLoadMore}
            className="load-more"
            aria-label="Load more topics"
          >
            Load more
          </button>
        </div>
      )}
    </main>
  );
}
