import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PublicScreen } from './components/Projection';
import App from './App';
import './index.css';
import './stage.css';
import './components/postcards.css';
import './handset.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {new URLSearchParams(location.search).get('screen') === 'public' ? <PublicScreen /> : <App />}
  </StrictMode>,
);
