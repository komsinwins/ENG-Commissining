import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {SmartInputAssistant} from './components/SmartInputAssistant.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <SmartInputAssistant />
  </StrictMode>,
);
