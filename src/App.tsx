import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { CookModePage } from './ui/pages/CookModePage';
import { ImportPage } from './ui/pages/ImportPage';
import { RecipeDetailPage } from './ui/pages/RecipeDetailPage';
import { RecipeEditorPage } from './ui/pages/RecipeEditorPage';
import { RecipeListPage } from './ui/pages/RecipeListPage';
import { SearchPage } from './ui/pages/SearchPage';
import { SettingsPage } from './ui/pages/SettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RecipeListPage />} />
        <Route path="/importar" element={<ImportPage />} />
        <Route path="/buscar" element={<SearchPage />} />
        <Route path="/nueva" element={<RecipeEditorPage />} />
        <Route path="/receta/:id" element={<RecipeDetailPage />} />
        <Route path="/receta/:id/editar" element={<RecipeEditorPage />} />
        <Route path="/receta/:id/cocinar" element={<CookModePage />} />
        <Route path="/ajustes" element={<SettingsPage />} />
        <Route path="*" element={<RecipeListPage />} />
      </Routes>
    </BrowserRouter>
  );
}
