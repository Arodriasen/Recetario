import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Recipe } from '../../domain/recipe';
import { Icon } from '../components/Icon';
import { useRecipes } from '../hooks/useRecipes';

const normalize = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function matches(recipe: Recipe, query: string): boolean {
  if (!query) return true;
  const haystack = normalize(
    [recipe.title, ...recipe.tags, ...recipe.ingredients.map((i) => i.name)].join(' '),
  );
  return normalize(query)
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}

export function RecipeListPage() {
  const { recipes } = useRecipes();
  const [query, setQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const visible = useMemo(
    () => (recipes ?? []).filter((r) => (!onlyFavorites || r.favorite) && matches(r, query)),
    [recipes, query, onlyFavorites],
  );

  return (
    <div className="page">
      <header className="home-header">
        <div>
          <p className="eyebrow">Thermomix TM6</p>
          <h1 className="home-title">Recetario</h1>
        </div>
        <Link to="/ajustes" className="icon-button" aria-label="Ajustes">
          <Icon name="settings" />
        </Link>
      </header>

      <div className="search">
        <Icon name="search" size={18} />
        <input
          type="search"
          placeholder="Buscar por receta o ingrediente"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="filters">
        <button className={onlyFavorites ? 'pill' : 'pill pill--active'} onClick={() => setOnlyFavorites(false)}>
          Todas
        </button>
        <button className={onlyFavorites ? 'pill pill--active' : 'pill'} onClick={() => setOnlyFavorites(true)}>
          <Icon name="heart" size={14} filled={onlyFavorites} /> Favoritas
        </button>
      </div>

      {recipes === null ? null : recipes.length === 0 ? (
        <div className="empty">
          <Icon name="chef" size={48} />
          <h2>Tu recetario está vacío</h2>
          <p>Copia el enlace de una receta en Safari y pégalo aquí para importarla.</p>
          <Link to="/importar" className="button button--primary">
            <Icon name="link" size={18} /> Importar receta
          </Link>
          <Link to="/buscar" className="button">
            <Icon name="search" size={18} /> Buscar en internet
          </Link>
        </div>
      ) : visible.length === 0 ? (
        <div className="empty">
          <p>No hay recetas que coincidan.</p>
          {query.trim().length >= 2 && (
            <Link to={`/buscar?q=${encodeURIComponent(query.trim())}`} className="button button--primary">
              <Icon name="search" size={18} /> Buscar «{query.trim()}» en internet
            </Link>
          )}
        </div>
      ) : (
        <ul className="recipe-grid">
          {visible.map((recipe) => (
            <li key={recipe.id}>
              <Link to={`/receta/${recipe.id}`} className="recipe-card">
                <div className="recipe-card__image">
                  {recipe.imageUrl ? (
                    <img src={recipe.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" />
                  ) : (
                    <Icon name="chef" size={36} />
                  )}
                  {recipe.favorite && (
                    <span className="recipe-card__fav">
                      <Icon name="heart" size={14} filled />
                    </span>
                  )}
                </div>
                <div className="recipe-card__body">
                  <h3>{recipe.title}</h3>
                  {recipe.totalMinutes && (
                    <span className="muted small">
                      <Icon name="clock" size={13} /> {recipe.totalMinutes} min
                    </span>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="fab-row">
        <Link to="/nueva" className="fab fab--secondary" aria-label="Escribir receta">
          <Icon name="edit" />
        </Link>
        <Link to="/importar" className="fab" aria-label="Importar receta">
          <Icon name="plus" size={26} />
        </Link>
      </div>
    </div>
  );
}
