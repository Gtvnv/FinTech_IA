import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { criarRoteador } from './routes';
import './styles/globals.css';

const raiz = document.getElementById('root');
if (!raiz) throw new Error('Elemento #root não encontrado');

createRoot(raiz).render(
  <StrictMode>
    <ThemeProvider>
      <RouterProvider router={criarRoteador()} />
    </ThemeProvider>
  </StrictMode>,
);
