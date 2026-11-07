import { Slot } from 'expo-router';

// The app does its own navigation (see App.tsx); the router is only here for the
// API route that fetches recipe pages
export default function Layout() {
  return <Slot />;
}
