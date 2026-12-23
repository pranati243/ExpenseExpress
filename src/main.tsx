import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/schibsted-grotesk';
import '@fontsource-variable/schibsted-grotesk/wght-italic.css';
import '@fontsource/space-mono/400.css';
import '@fontsource/space-mono/700.css';
import './styles.css';
import App from './App.tsx';
import { requestPersistentStorage } from './db.ts';
import { startUpdateChecks } from './lib/appUpdate.ts';
import { startTheme } from './lib/theme.ts';

requestPersistentStorage();
startUpdateChecks();
startTheme();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
