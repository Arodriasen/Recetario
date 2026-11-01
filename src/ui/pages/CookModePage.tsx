import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { formatIngredient, formatTime, hasTm6Settings, type Step } from '../../domain/recipe';
import { playAlarm, unlockAudio } from '../alarm';
import { Icon } from '../components/Icon';
import { Tm6Chips } from '../components/Tm6Chips';
import { useCountdown } from '../hooks/useCountdown';
import { useRecipe } from '../hooks/useRecipes';
import { useWakeLock } from '../hooks/useWakeLock';

function StepTimer({ seconds }: { seconds: number }) {
  const { state, remaining, start, pause, reset } = useCountdown(seconds, playAlarm);
  const progress = 1 - remaining / seconds;

  return (
    <div className={`timer timer--${state}`}>
      <div className="timer__ring" style={{ ['--progress' as string]: progress }}>
        <span className="timer__time">{state === 'finished' ? '¡Listo!' : formatTime(remaining)}</span>
      </div>
      <div className="timer__buttons">
        {state === 'running' ? (
          <button className="button button--big" onClick={pause}>
            <Icon name="pause" /> Pausar
          </button>
        ) : state === 'finished' ? (
          <button className="button button--big" onClick={reset}>
            <Icon name="check" /> Vale
          </button>
        ) : (
          <button
            className="button button--primary button--big"
            onClick={() => {
              unlockAudio();
              start();
            }}
          >
            <Icon name="play" /> {state === 'paused' ? 'Seguir' : 'Temporizador'}
          </button>
        )}
        {(state === 'running' || state === 'paused') && (
          <button className="icon-button" aria-label="Reiniciar temporizador" onClick={reset}>
            <Icon name="stop" />
          </button>
        )}
      </div>
    </div>
  );
}

function StepView({ step }: { step: Step }) {
  return (
    <div className="cook-step">
      <p className="cook-step__text">{step.text}</p>
      {hasTm6Settings(step.tm6) && (
        <>
          <Tm6Chips tm6={step.tm6} large />
          {step.tm6.timeSeconds !== null && step.tm6.timeSeconds > 0 && (
            <StepTimer seconds={step.tm6.timeSeconds} />
          )}
        </>
      )}
    </div>
  );
}

export function CookModePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { recipe } = useRecipe(id);
  const [index, setIndex] = useState(0);
  const [showIngredients, setShowIngredients] = useState(false);
  useWakeLock();

  if (!recipe) return null;
  const total = recipe.steps.length;
  const finished = index >= total;

  return (
    <div className="cook">
      <header className="cook__header">
        <button className="icon-button" aria-label="Salir" onClick={() => navigate(`/receta/${recipe.id}`)}>
          <Icon name="close" />
        </button>
        <div className="cook__title">
          <span className="small muted">{recipe.title}</span>
          <strong>{finished ? 'Terminado' : `Paso ${index + 1} de ${total}`}</strong>
        </div>
        <button className="button button--small" onClick={() => setShowIngredients(true)}>
          Ingredientes
        </button>
      </header>
      <div className="cook__progress">
        <div style={{ width: `${(Math.min(index + 1, total) / total) * 100}%` }} />
      </div>

      <main className="cook__body">
        {finished ? (
          <div className="cook-done">
            <Icon name="chef" size={64} />
            <h2>¡Que aproveche!</h2>
            <button className="button button--primary button--big" onClick={() => navigate(`/receta/${recipe.id}`)}>
              Volver a la receta
            </button>
          </div>
        ) : (
          <StepView key={index} step={recipe.steps[index]} />
        )}
      </main>

      {!finished && (
        <footer className="cook__nav">
          <button
            className="button button--big"
            onClick={() => setIndex(index - 1)}
            disabled={index === 0}
          >
            <Icon name="back" /> Anterior
          </button>
          <button className="button button--primary button--big" onClick={() => setIndex(index + 1)}>
            {index === total - 1 ? 'Terminar' : 'Siguiente'}
          </button>
        </footer>
      )}

      {showIngredients && (
        <div className="sheet-backdrop" onClick={() => setShowIngredients(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="section__header">
              <h2>Ingredientes</h2>
              <button className="icon-button" aria-label="Cerrar" onClick={() => setShowIngredients(false)}>
                <Icon name="close" />
              </button>
            </div>
            <ul className="ingredients ingredients--plain">
              {recipe.ingredients.map((ingredient, i) => (
                <li key={i}>{formatIngredient(ingredient)}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
