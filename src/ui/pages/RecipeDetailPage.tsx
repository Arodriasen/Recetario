import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { formatIngredient, hasTm6Settings, scaleIngredient } from '../../domain/recipe';
import { backupFileName, exportRecipes } from '../../infrastructure/backup';
import { convertRecipe } from '../../infrastructure/recipeApi';
import { recipeRepository } from '../../infrastructure/recipeRepository';
import { Icon } from '../components/Icon';
import { Tm6Chips } from '../components/Tm6Chips';
import { TopBar } from '../components/TopBar';
import { useRecipe } from '../hooks/useRecipes';

export function RecipeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { recipe, update } = useRecipe(id);
  const [servings, setServings] = useState<number | null>(null);
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [adapting, setAdapting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (recipe === undefined) return null;
  if (recipe === null) {
    return (
      <div className="page">
        <TopBar back="/" />
        <p className="center muted">Esta receta no existe.</p>
      </div>
    );
  }

  const baseServings = recipe.servings;
  const currentServings = servings ?? baseServings;
  const factor = baseServings && currentServings ? currentServings / baseServings : 1;

  const toggle = (index: number) => {
    const next = new Set(checked);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    setChecked(next);
  };

  const remove = async () => {
    if (!confirm(`¿Borrar "${recipe.title}"?`)) return;
    await recipeRepository.remove(recipe.id);
    navigate('/', { replace: true });
  };

  const adapt = async () => {
    setAdapting(true);
    setError(null);
    try {
      const content = await convertRecipe({
        recipe: {
          title: recipe.title,
          description: recipe.description,
          imageUrl: recipe.imageUrl,
          sourceUrl: recipe.sourceUrl ?? '',
          servings: recipe.servings,
          totalMinutes: recipe.totalMinutes,
          ingredients: recipe.ingredients.map(formatIngredient),
          steps: recipe.steps.map((s) => s.text),
        },
      });
      await update({ ...content, sourceUrl: recipe.sourceUrl, adaptedWithAi: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setAdapting(false);
    }
  };

  return (
    <div className="page page--detail">
      <TopBar
        back="/"
        actions={
          <>
            <button
              className="icon-button"
              aria-label={recipe.favorite ? 'Quitar de favoritas' : 'Añadir a favoritas'}
              onClick={() => update({ favorite: !recipe.favorite })}
            >
              <Icon name="heart" filled={recipe.favorite} />
            </button>
            <button
              className="icon-button"
              aria-label="Compartir"
              onClick={() => exportRecipes([recipe], backupFileName(recipe.title))}
            >
              <Icon name="share" />
            </button>
            <Link to={`/receta/${recipe.id}/editar`} className="icon-button" aria-label="Editar">
              <Icon name="edit" />
            </Link>
          </>
        }
      />

      {recipe.imageUrl && (
        <img className="hero" src={recipe.imageUrl} alt="" referrerPolicy="no-referrer" />
      )}

      <h1 className="recipe-title">{recipe.title}</h1>
      {recipe.description && <p className="muted">{recipe.description}</p>}

      <div className="meta">
        {recipe.totalMinutes && (
          <span>
            <Icon name="clock" size={16} /> {recipe.totalMinutes} min
          </span>
        )}
        {recipe.tags.map((tag) => (
          <span key={tag} className="tag">
            {tag}
          </span>
        ))}
      </div>

      <button
        className="button button--primary button--block button--big"
        onClick={() => navigate(`/receta/${recipe.id}/cocinar`)}
        disabled={recipe.steps.length === 0}
      >
        <Icon name="chef" /> Empezar a cocinar
      </button>

      {!recipe.adaptedWithAi && recipe.sourceUrl && (
        <div className="notice">
          <p>Esta receta no está adaptada con IA: puede que algún paso no tenga la programación de la TM6.</p>
          <button className="button button--block" onClick={adapt} disabled={adapting}>
            {adapting ? <span className="spinner" /> : <Icon name="sparkles" size={18} />}
            {adapting ? 'Adaptando…' : 'Adaptar a la TM6 con IA'}
          </button>
        </div>
      )}
      {error && <div className="notice notice--error">{error}</div>}

      <section className="section">
        <div className="section__header">
          <h2>Ingredientes</h2>
          {baseServings && currentServings && (
            <div className="stepper" aria-label="Raciones">
              <button
                className="icon-button"
                aria-label="Menos raciones"
                onClick={() => setServings(Math.max(1, currentServings - 1))}
              >
                <Icon name="minus" size={18} />
              </button>
              <span>
                <Icon name="users" size={16} /> {currentServings}
              </span>
              <button
                className="icon-button"
                aria-label="Más raciones"
                onClick={() => setServings(currentServings + 1)}
              >
                <Icon name="plus" size={18} />
              </button>
            </div>
          )}
        </div>
        <ul className="ingredients">
          {recipe.ingredients.map((ingredient, index) => (
            <li key={index}>
              <label className={checked.has(index) ? 'done' : undefined}>
                <input type="checkbox" checked={checked.has(index)} onChange={() => toggle(index)} />
                <span>{formatIngredient(scaleIngredient(ingredient, factor))}</span>
              </label>
            </li>
          ))}
        </ul>
        {factor !== 1 && (
          <p className="muted small">
            Cantidades recalculadas. Los tiempos de los pasos son los de la receta original.
          </p>
        )}
      </section>

      <section className="section">
        <h2>Pasos</h2>
        <ol className="steps">
          {recipe.steps.map((step, index) => (
            <li key={index}>
              <p>{step.text}</p>
              {hasTm6Settings(step.tm6) && <Tm6Chips tm6={step.tm6} />}
            </li>
          ))}
        </ol>
      </section>

      <footer className="detail-footer">
        {recipe.sourceUrl && (
          <a href={recipe.sourceUrl} target="_blank" rel="noreferrer" className="button">
            <Icon name="external" size={18} /> Receta original
          </a>
        )}
        <button className="button button--danger" onClick={remove}>
          <Icon name="trash" size={18} /> Borrar
        </button>
      </footer>
    </div>
  );
}
