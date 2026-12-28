import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { registerBuiltInGameModes } from './domain/plugins/bootstrap';
import './i18n';
import './index.css';

registerBuiltInGameModes();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
