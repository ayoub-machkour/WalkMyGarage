import { useState } from 'react';
import { CATEGORIES, searchCatalog, type CatalogEntry, type Category } from '../../catalog/catalog';
import { itemSymbol } from '../../editor2d/layers/itemSymbols';
import { usePlanStore } from '../../store/planStore';
import { FurnishControls } from '../furnish/FurnishControls';
import { startLibraryDrag } from './useLibraryDrag';

const ICON_PX = 46;

function ItemIcon({ entry }: { entry: CatalogEntry }) {
  const fit = (ICON_PX - 8) / Math.max(entry.width, entry.depth);
  const w = entry.width * fit;
  const d = entry.depth * fit;
  return (
    <svg width={ICON_PX} height={ICON_PX} viewBox={`${-ICON_PX / 2} ${-ICON_PX / 2} ${ICON_PX} ${ICON_PX}`} aria-hidden>
      {itemSymbol(entry.type, w, d, fit)}
    </svg>
  );
}

/** Searchable furniture and structure library; drag cards onto the plan. */
export function LibraryPanel() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | 'all'>('all');
  const entries = searchCatalog(query, category);
  const tool = usePlanStore((s) => s.tool);
  return (
    <section className="library">
      <details className="furnish-box">
        <summary>Tables and chairs, automatically</summary>
        <FurnishControls />
        <button
          className={`btn${tool === 'tables' ? ' on' : ''}`}
          onClick={() => usePlanStore.getState().setTool('tables')}
          title="Draw an area on the plan to fill it with table sets (T)"
        >
          Draw an area to fill (T)
        </button>
        <p className="muted hint">Or select a room and use "Fill this room".</p>
      </details>
      <input className="search" type="search" placeholder="Search items" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search items" />
      <div className="chips" role="tablist" aria-label="Categories">
        {[{ id: 'all' as const, label: 'All' }, ...CATEGORIES].map((c) => (
          <button key={c.id} role="tab" aria-selected={category === c.id} className={category === c.id ? 'on' : ''} onClick={() => setCategory(c.id)}>
            {c.label}
          </button>
        ))}
      </div>
      <div className="library-grid">
        {entries.map((entry) => (
          <button
            key={entry.type}
            className="library-card"
            aria-label={`Add ${entry.name}`}
            onPointerDown={(e) => startLibraryDrag(entry.type, e)}
          >
            <ItemIcon entry={entry} />
            <span>{entry.name}</span>
          </button>
        ))}
        {entries.length === 0 && <p className="muted">No items match “{query}”.</p>}
      </div>
      <p className="muted small">Drag onto the plan, or tap to drop in the middle.</p>
    </section>
  );
}
