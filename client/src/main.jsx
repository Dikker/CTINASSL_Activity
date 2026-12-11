import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { setupAxiosAuth } from './utils/setupAxiosAuth';
import App from './App.jsx';
import './index.css';

setupAxiosAuth();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);