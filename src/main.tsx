import { PartyPhone } from './components/PartyPhone';
import { partyInvite } from './components/useParty';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PublicScreen, PartyScreen } from './components/Projection';
import { StoryAtlas } from './components/StoryAtlas';
import App from './App';
import './index.css';
import './stage.css';
import './components/postcards.css';
import './handset.css';

const params = new URLSearchParams(location.search);
const invite = partyInvite(location.hash);
const display = params.get('screen') === 'public';
const shared = params.has('pass') || !!location.hash;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {display ? shared ? <PublicScreen /> : <PartyScreen /> :
      invite ? <PartyPhone invite={invite}/> : params.get('guide')==='events' ? <StoryAtlas/> : <App />}
  </StrictMode>,
);
