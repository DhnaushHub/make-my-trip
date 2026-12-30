import React from 'react';
import { AuthProvider } from '../../context/AuthContext';
import { BookingProvider } from '../../context/BookingContext';
import { ThemeProvider } from '../../context/ThemeContext';

export const AppProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ThemeProvider>
    <AuthProvider>
      <BookingProvider>
        {children}
      </BookingProvider>
    </AuthProvider>
  </ThemeProvider>
);
