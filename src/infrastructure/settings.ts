// Ajustes del dispositivo. La clave de acceso protege el servidor para que nadie
// más pueda gastar las llamadas a la IA.
const TOKEN_KEY = 'recetario.appToken';

export function getAppToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setAppToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token.trim());
  } catch {
    // Safari en modo privado: no pasa nada, se pedirá otra vez.
  }
}
