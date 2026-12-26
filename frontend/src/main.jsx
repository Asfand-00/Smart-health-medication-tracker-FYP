import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import App from './App';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { NotificationProvider } from './context/NotificationContext';
import { AccessibilityProvider } from './context/AccessibilityContext';
import './styles/index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <NotificationProvider>
            <AccessibilityProvider>
              <App />
            </AccessibilityProvider>
          </NotificationProvider>
        </SocketProvider>

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#ffffff',
              color: '#2d1624',
              border: '1px solid #fecdd9',
              borderRadius: '14px',
              fontSize: '13px',
              boxShadow: '0 10px 30px rgba(225, 29, 92, 0.12)',
            },
            success: {
              iconTheme: { primary: '#e11d5c', secondary: '#fff' },
            },
            error: {
              iconTheme: { primary: '#be123c', secondary: '#fff' },
            },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
