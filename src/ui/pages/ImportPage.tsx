import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { createRecipe, type RecipeContent } from '../../domain/recipe';
import { rawToContent } from '../../domain/recipeParsing';
import { convertRecipe, extractRecipe, type ExtractResult } from '../../infrastructure/recipeApi';
import { recipeRepository } from '../../infrastructure/recipeRepository';
import { getAppToken } from '../../infrastructure/settings';
import { Icon } from '../components/Icon';
import { TopBar } from '../components/TopBar';

type Status =
  | { kind: 'idle' }
  | { kind: 'working'; message: string }
  | { kind: 'error'; message: string }
  | { kind: 'extracted'; result: Extract<ExtractResult, { found: true }> };

export function ImportPage() {
  const navigate = useNavigate();
  // Desde "Buscar en internet" llega el enlace ya puesto: lo leemos sin esperar a que pulsen.
  const [params] = useSearchParams();
  const linkedUrl = params.get('url') ?? '';
  const [url, setUrl] = useState(linkedUrl);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const hasToken = getAppToken() !== '';
  const autoStarted = useRef(false);

  const save = async (content: RecipeContent, adaptedWithAi: boolean) => {
    const recipe = createRecipe(content, adaptedWithAi);
    await recipeRepository.save(recipe);
    navigate(`/receta/${recipe.id}`, { replace: true });
  };

  const paste = async () => {
    try {
      setUrl((await navigator.clipboard.readText()).trim());
    } catch {
      // El usuario no ha dado permiso; puede pegar a mano.
    }
  };

  const fetchRecipe = async (target: string) => {
    setStatus({ kind: 'working', message: 'Leyendo la receta…' });
    try {
      const result = await extractRecipe(target);
      if (result.found) {
        setStatus({ kind: 'extracted', result });
        return;
      }
      // La web no publica la receta en formato estándar: que la IA la saque del texto.
      setStatus({ kind: 'working', message: 'Esta web no es estándar. La IA está leyendo la página…' });
      await save(await convertRecipe({ text: result.text, title: result.title, sourceUrl: result.sourceUrl }), true);
    } catch (e) {
      setStatus({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
    }
  };

  const startLinked = useEffectEvent(() => void fetchRecipe(linkedUrl));

  useEffect(() => {
    if (!linkedUrl || !hasToken || autoStarted.current) return;
    autoStarted.current = true;
    startLinked();
  }, [linkedUrl, hasToken]);

  const adaptWithAi = async (result: Extract<ExtractResult, { found: true }>) => {
    setStatus({ kind: 'working', message: 'Adaptando a la TM6… (tarda unos segundos)' });
    try {
      await save(await convertRecipe({ recipe: result.recipe }), true);
    } catch (e) {
      setStatus({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
    }
  };

  return (
    <div className="page">
      <TopBar title="Importar receta" back={linkedUrl ? true : '/'} />

      {!hasToken && (
        <div className="notice">
          Antes de importar, pon la clave de acceso en <Link to="/ajustes">Ajustes</Link>.
        </div>
      )}

      <p className="muted">
        Abre la receta en Safari, pulsa Compartir → <strong>Copiar</strong> y pega aquí el enlace.
      </p>

      <div className="field-row">
        <input
          type="url"
          inputMode="url"
          placeholder="https://…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          disabled={status.kind === 'working'}
        />
        <button className="button" onClick={paste} disabled={status.kind === 'working'}>
          Pegar
        </button>
      </div>

      <button
        className="button button--primary button--block"
        onClick={() => fetchRecipe(url.trim())}
        disabled={!url.trim() || !hasToken || status.kind === 'working'}
      >
        <Icon name="link" size={18} /> Leer receta
      </button>

      {status.kind === 'idle' && (
        <Link to="/buscar" className="button button--block">
          <Icon name="search" size={18} /> ¿No tienes enlace? Busca en webs de Thermomix
        </Link>
      )}

      {status.kind === 'working' && (
        <div className="working">
          <span className="spinner" /> {status.message}
        </div>
      )}
      {status.kind === 'error' && <div className="notice notice--error">{status.message}</div>}

      {status.kind === 'extracted' && (
        <section className="preview">
          {status.result.recipe.imageUrl && (
            <img src={status.result.recipe.imageUrl} alt="" referrerPolicy="no-referrer" />
          )}
          <h2>{status.result.recipe.title}</h2>
          <p className="muted small">
            {status.result.recipe.ingredients.length} ingredientes · {status.result.recipe.steps.length} pasos
          </p>

          <button className="button button--primary button--block" onClick={() => adaptWithAi(status.result)}>
            <Icon name="sparkles" size={18} /> Adaptar a la TM6 con IA
          </button>
          <p className="muted small center">
            Divide los pasos, saca tiempo, temperatura y velocidad, y la traduce si hace falta.
          </p>
          <button
            className="button button--block"
            onClick={() => save(rawToContent(status.result.recipe), false)}
          >
            Guardar tal cual
          </button>
        </section>
      )}
    </div>
  );
}
