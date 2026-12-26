import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { isViewerBuild, ViewerApp } from './ui/ViewerApp';
import { ErrorBoundary } from './ui/ErrorBoundary';
import './styles/global.css';

const root = document.getElementById('root');
if (!root) throw new Error('Root element missing');
createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      {isViewerBuild() ? <ViewerApp /> : <App />}
    </ErrorBoundary>
  </StrictMode>,
);
