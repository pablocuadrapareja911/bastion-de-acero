import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './style.css';
import './bastion-visual.css';
import './standalone.css';
import {initI18n} from './i18n.mjs';

createRoot(document.getElementById('root')!).render(<App />);
initI18n();
