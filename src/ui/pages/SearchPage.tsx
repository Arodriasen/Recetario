import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { searchRecipes, type SearchResult } from '../../infrastructure/recipeApi';
import { getAppToken } from '../../infrastructure/settings';
import { Icon } from '../components/Icon';
import { TopBar } from '../components/TopBar';

type Outcome = { kind: 'error'; message: string } | { kind: 'done'; results: SearchResult[] };
type Status = { kind: 'idle' } | { kind: 'working' } | Outcome;

export function SearchPage() {
  // La búsqueda va en la URL para que al volver atrás desde Importar sigan los resultados.
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const [text, setText] = useState(query);
  const [outcome, setOutcome] = useState<{ query: string; outcome: Outcome } | null>(null);
  const hasToken = getAppToken() !== '';

  // Mientras no haya respuesta para la búsqueda actual, está buscando.
  const status: Status =
    !query || !hasToken ? { kind: 'idle' } : outcome?.query === query ? outcome.outcome : { kind: 'working' };

  useEffect(() => {
    if (!query || !hasToken) return;
    let cancelled = false;
    searchRecipes(query)
      .then((results): Outcome => ({ kind: 'done', results }))
      .catch((e: unknown): Outcome => ({ kind: 'error', message: e instanceof Error ? e.message : String(e) }))
      .then((result) => !cancelled && setOutcome({ query, outcome: result }));
    return () => {
      cancelled = true;
    };
  }, [query, hasToken]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = text.trim();
    if (q) setParams({ q }, { replace: true });
  };

  return (
    <div className="page">
      <TopBar title="Buscar en internet" back="/" />

      {!hasToken && (
        <div className="notice">
          Antes de buscar, pon la clave de acceso en <Link to="/ajustes">Ajustes</Link>.
        </div>
      )}

      <form className="field-row" onSubmit={submit}>
        <input
          type="search"
          enterKeyHint="search"
          placeholder="Salmorejo, croquetas, bizcocho…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoFocus={!query}
        />
        <button className="button button--primary" type="submit" disabled={text.trim().length < 2 || !hasToken}>
          <Icon name="search" size={18} />
        </button>
      </form>
      <p className="muted small">Busca en Thermorecetas y Velocidad Cuchara, dos webs de recetas para Thermomix.</p>

      {status.kind === 'working' && (
        <div className="working">
          <span className="spinner" /> Buscando…
        </div>
      )}
      {status.kind === 'error' && <div className="notice notice--error">{status.message}</div>}
      {status.kind === 'done' && status.results.length === 0 && (
        <p className="muted center">No hay resultados. Prueba con otras palabras.</p>
      )}

      {status.kind === 'done' && status.results.length > 0 && (
        <ul className="search-results">
          {status.results.map((result) => (
            <li key={result.url}>
              <Link to={`/importar?url=${encodeURIComponent(result.url)}`} className="search-result">
                <div className="search-result__image">
                  {result.imageUrl ? (
                    <img src={result.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" />
                  ) : (
                    <Icon name="chef" size={24} />
                  )}
                </div>
                <div className="search-result__body">
                  <h3>{result.title}</h3>
                  <span className="muted small">{result.site}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
