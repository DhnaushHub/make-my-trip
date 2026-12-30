import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AppProviders } from './app/providers/AppProviders';
import { AppRouter } from './app/router/AppRouter';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { NetworkStatusIndicator } from './components/network/NetworkStatusIndicator';

export const App: React.FC = () => (
  <ErrorBoundary>
    <BrowserRouter>
      <AppProviders>
        <NetworkStatusIndicator />
        <ErrorBoundary>
          <AppRouter />
        </ErrorBoundary>
      </AppProviders>
    </BrowserRouter>
  </ErrorBoundary>
);

export default App;
