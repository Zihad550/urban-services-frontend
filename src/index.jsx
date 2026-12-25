import { config } from '@fortawesome/fontawesome-svg-core';
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './components/App/App';
import './index.css';
import reportWebVitals from './reportWebVitals';

// index.css imports the Font Awesome styles in a cascade layer
config.autoAddCss = false;

createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);

reportWebVitals();
