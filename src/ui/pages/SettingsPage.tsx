import { useRef, useState } from 'react';
import { backupFileName, exportRecipes, readBackup } from '../../infrastructure/backup';
import { recipeRepository } from '../../infrastructure/recipeRepository';
import { getAppToken, setAppToken } from '../../infrastructure/settings';
import { Icon } from '../components/Icon';
import { TopBar } from '../components/TopBar';

export function SettingsPage() {
  const [token, setToken] = useState(getAppToken);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const exportAll = async () => {
    const recipes = await recipeRepository.getAll();
    if (recipes.length === 0) return setMessage({ text: 'No hay recetas que exportar.' });
    const result = await exportRecipes(recipes, backupFileName('recetario'));
    if (result !== 'cancelled') setMessage({ text: `Copia con ${recipes.length} recetas creada.` });
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const incoming = await readBackup(file);
      const existing = new Map((await recipeRepository.getAll()).map((r) => [r.id, r]));
      // Si una receta ya existe, nos quedamos con la versión más reciente.
      const toSave = incoming.filter((r) => {
        const current = existing.get(r.id);
        return !current || current.updatedAt < r.updatedAt;
      });
      await recipeRepository.saveMany(toSave);
      setMessage({
        text: `${toSave.length} recetas importadas${incoming.length > toSave.length ? ` (${incoming.length - toSave.length} ya las tenías)` : ''}.`,
      });
    } catch {
      setMessage({ text: 'Ese archivo no es una copia de Recetario válida.', error: true });
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  return (
    <div className="page">
      <TopBar title="Ajustes" back="/" />

      <section className="section">
        <h2>Clave de acceso</h2>
        <p className="muted small">
          Protege el servidor para que nadie más gaste las llamadas a la IA. Es la misma en los dos iPhone.
        </p>
        <div className="field-row">
          <input type="password" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" />
          <button
            className="button button--primary"
            onClick={() => {
              setAppToken(token);
              setMessage({ text: 'Clave guardada.' });
            }}
          >
            Guardar
          </button>
        </div>
      </section>

      <section className="section">
        <h2>Copia de seguridad</h2>
        <p className="muted small">
          Las recetas se guardan dentro de la app. Exporta una copia y elige <strong>Guardar en Archivos</strong>
          {' '}→ <em>En mi iPhone › Recetario</em>. También puedes mandarla por AirDrop o WhatsApp para pasar
          las recetas al otro iPhone.
        </p>
        <button className="button button--block" onClick={exportAll}>
          <Icon name="share" size={18} /> Exportar todas las recetas
        </button>
        <button className="button button--block" onClick={() => fileInput.current?.click()}>
          <Icon name="plus" size={18} /> Importar copia (.json)
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => importFile(e.target.files?.[0])}
        />
      </section>

      {message && <div className={message.error ? 'notice notice--error' : 'notice'}>{message.text}</div>}

      <section className="section">
        <h2>Instalar en el iPhone</h2>
        <p className="muted small">
          En Safari, pulsa Compartir → <strong>Añadir a pantalla de inicio</strong>. Se abrirá a pantalla completa
          como una app más.
        </p>
      </section>
    </div>
  );
}
