import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createRecipe, formatIngredient, type Recipe, type Step, type Tm6Settings } from '../../domain/recipe';
import { parseIngredient } from '../../domain/recipeParsing';
import { recipeRepository } from '../../infrastructure/recipeRepository';
import { Icon } from '../components/Icon';
import { TopBar } from '../components/TopBar';

const TEMPERATURES = [37, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 98, 100, 105, 110, 115, 120];
const SPEEDS = ['cuchara', '0.5', '1', '1.5', '2', '2.5', '3', '3.5', '4', '4.5', '5', '6', '7', '8', '9', '10', '5-10', 'turbo'];
const MODES = ['Amasar', 'Turbo', 'Cocción lenta', 'Sous-vide', 'Fermentar', 'Espesar', 'Calentar', 'Varoma'];

const EMPTY_TM6: Tm6Settings = { timeSeconds: null, temperature: null, speed: null, reverse: false, mode: null };

interface Draft {
  title: string;
  description: string;
  imageUrl: string;
  servings: string;
  totalMinutes: string;
  tags: string;
  ingredients: string;
  steps: Step[];
}

function toDraft(recipe: Recipe | null): Draft {
  return {
    title: recipe?.title ?? '',
    description: recipe?.description ?? '',
    imageUrl: recipe?.imageUrl ?? '',
    servings: recipe?.servings?.toString() ?? '',
    totalMinutes: recipe?.totalMinutes?.toString() ?? '',
    tags: recipe?.tags.join(', ') ?? '',
    ingredients: recipe?.ingredients.map(formatIngredient).join('\n') ?? '',
    steps: recipe?.steps.length ? recipe.steps : [{ text: '', tm6: null }],
  };
}

const optionalNumber = (value: string) => {
  const n = Number(value.replace(',', '.'));
  return value.trim() && Number.isFinite(n) && n > 0 ? n : null;
};

function StepEditor({
  step,
  index,
  count,
  onChange,
  onMove,
  onRemove,
}: {
  step: Step;
  index: number;
  count: number;
  onChange: (step: Step) => void;
  onMove: (delta: number) => void;
  onRemove: () => void;
}) {
  const tm6 = step.tm6 ?? EMPTY_TM6;
  const setTm6 = (changes: Partial<Tm6Settings>) => onChange({ ...step, tm6: { ...tm6, ...changes } });
  const minutes = tm6.timeSeconds !== null ? Math.floor(tm6.timeSeconds / 60) : '';
  const seconds = tm6.timeSeconds !== null ? tm6.timeSeconds % 60 : '';

  const setTime = (min: string, sec: string) => {
    const total = (Number(min) || 0) * 60 + (Number(sec) || 0);
    setTm6({ timeSeconds: min === '' && sec === '' ? null : total });
  };

  return (
    <div className="step-editor">
      <div className="section__header">
        <strong>Paso {index + 1}</strong>
        <div className="row">
          <button className="icon-button" aria-label="Subir" disabled={index === 0} onClick={() => onMove(-1)}>
            <Icon name="back" size={18} />
          </button>
          <button className="icon-button" aria-label="Borrar paso" disabled={count === 1} onClick={onRemove}>
            <Icon name="trash" size={18} />
          </button>
        </div>
      </div>
      <textarea
        rows={3}
        value={step.text}
        placeholder="Añade 200 g de cebolla al vaso y trocea."
        onChange={(e) => onChange({ ...step, text: e.target.value })}
      />
      <div className="tm6-grid">
        <label>
          Min
          <input
            type="number"
            inputMode="numeric"
            min={0}
            value={minutes}
            onChange={(e) => setTime(e.target.value, String(seconds))}
          />
        </label>
        <label>
          Seg
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={59}
            value={seconds}
            onChange={(e) => setTime(String(minutes), e.target.value)}
          />
        </label>
        <label>
          Temp.
          <select
            value={tm6.temperature ?? ''}
            onChange={(e) =>
              setTm6({
                temperature: e.target.value === '' ? null : e.target.value === 'varoma' ? 'varoma' : Number(e.target.value),
              })
            }
          >
            <option value="">—</option>
            {TEMPERATURES.map((t) => (
              <option key={t} value={t}>
                {t} °C
              </option>
            ))}
            <option value="varoma">Varoma</option>
          </select>
        </label>
        <label>
          Vel.
          <select value={tm6.speed ?? ''} onChange={(e) => setTm6({ speed: e.target.value || null })}>
            <option value="">—</option>
            {SPEEDS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label>
          Modo
          <select value={tm6.mode ?? ''} onChange={(e) => setTm6({ mode: e.target.value || null })}>
            <option value="">—</option>
            {MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label className="checkbox">
          <input type="checkbox" checked={tm6.reverse} onChange={(e) => setTm6({ reverse: e.target.checked })} />
          Giro inverso
        </label>
      </div>
    </div>
  );
}

export function RecipeEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [original, setOriginal] = useState<Recipe | null | undefined>(id ? undefined : null);
  const [draft, setDraft] = useState<Draft>(() => toDraft(null));

  useEffect(() => {
    if (!id) return;
    void recipeRepository.get(id).then((recipe) => {
      setOriginal(recipe ?? null);
      setDraft(toDraft(recipe ?? null));
    });
  }, [id]);

  if (original === undefined) return null;

  const set = (changes: Partial<Draft>) => setDraft({ ...draft, ...changes });
  const setStep = (index: number, step: Step) =>
    set({ steps: draft.steps.map((s, i) => (i === index ? step : s)) });
  const moveStep = (index: number, delta: number) => {
    const steps = [...draft.steps];
    const [moved] = steps.splice(index, 1);
    steps.splice(index + delta, 0, moved);
    set({ steps });
  };

  const save = async () => {
    const content = {
      title: draft.title.trim() || 'Receta sin título',
      description: draft.description.trim() || null,
      imageUrl: draft.imageUrl.trim() || null,
      sourceUrl: original?.sourceUrl ?? null,
      servings: optionalNumber(draft.servings),
      totalMinutes: optionalNumber(draft.totalMinutes),
      tags: draft.tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean),
      ingredients: draft.ingredients.split('\n').map((l) => l.trim()).filter(Boolean).map(parseIngredient),
      steps: draft.steps
        .filter((s) => s.text.trim())
        .map((s) => ({ text: s.text.trim(), tm6: s.tm6 && JSON.stringify(s.tm6) !== JSON.stringify(EMPTY_TM6) ? s.tm6 : null })),
    };
    const recipe: Recipe = original
      ? { ...original, ...content, updatedAt: new Date().toISOString() }
      : createRecipe(content, false);
    await recipeRepository.save(recipe);
    navigate(`/receta/${recipe.id}`, { replace: true });
  };

  return (
    <div className="page">
      <TopBar
        title={original ? 'Editar receta' : 'Nueva receta'}
        back
        actions={
          <button className="button button--primary button--small" onClick={save}>
            Guardar
          </button>
        }
      />

      <div className="form">
        <label>
          Título
          <input value={draft.title} onChange={(e) => set({ title: e.target.value })} />
        </label>
        <label>
          Descripción
          <textarea rows={2} value={draft.description} onChange={(e) => set({ description: e.target.value })} />
        </label>
        <div className="row">
          <label>
            Raciones
            <input inputMode="numeric" value={draft.servings} onChange={(e) => set({ servings: e.target.value })} />
          </label>
          <label>
            Minutos en total
            <input
              inputMode="numeric"
              value={draft.totalMinutes}
              onChange={(e) => set({ totalMinutes: e.target.value })}
            />
          </label>
        </div>
        <label>
          Foto (enlace)
          <input type="url" value={draft.imageUrl} onChange={(e) => set({ imageUrl: e.target.value })} />
        </label>
        <label>
          Etiquetas (separadas por comas)
          <input value={draft.tags} onChange={(e) => set({ tags: e.target.value })} />
        </label>
        <label>
          Ingredientes (uno por línea)
          <textarea
            rows={8}
            value={draft.ingredients}
            placeholder={'200 g de harina\n2 huevos\nsal al gusto'}
            onChange={(e) => set({ ingredients: e.target.value })}
          />
        </label>

        <h2>Pasos</h2>
        {draft.steps.map((step, index) => (
          <StepEditor
            key={index}
            step={step}
            index={index}
            count={draft.steps.length}
            onChange={(s) => setStep(index, s)}
            onMove={(delta) => moveStep(index, delta)}
            onRemove={() => set({ steps: draft.steps.filter((_, i) => i !== index) })}
          />
        ))}
        <button className="button button--block" onClick={() => set({ steps: [...draft.steps, { text: '', tm6: null }] })}>
          <Icon name="plus" size={18} /> Añadir paso
        </button>
      </div>
    </div>
  );
}
