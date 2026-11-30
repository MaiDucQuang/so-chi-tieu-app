import React from 'react';
import { Stack } from 'expo-router';
import { MobileFinanceProvider } from '../src/store/FinanceContext';

export default function RootLayout() {
  return (
    <MobileFinanceProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </MobileFinanceProvider>
  );
}
