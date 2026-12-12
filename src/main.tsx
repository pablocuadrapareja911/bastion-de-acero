import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './style.css';
import './bastion-visual.css';
import './standalone.css';

createRoot(document.getElementById('root')!).render(<App />);
