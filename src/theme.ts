import { Platform } from 'react-native';

export const colors = {
  background: '#FDF3F6',
  card: '#FFFFFF',
  primary: '#D46A8C',
  primaryLight: '#FBE1E9',
  text: '#4A3A40',
  muted: '#A08C93',
  border: '#F3DCE4',
  danger: '#C0392B',
};

// Lato has no Hebrew letters, so the browser falls back to Rubik for them —
// English shows in Lato and Hebrew in Rubik, even within the same line
const withHebrew = (lato: string, rubik: string) =>
  Platform.OS === 'web' ? `${lato}, ${rubik}` : lato;

export const fonts = {
  regular: withHebrew('Lato_400Regular', 'Rubik_400Regular'),
  bold: withHebrew('Lato_700Bold', 'Rubik_700Bold'),
  black: withHebrew('Lato_900Black', 'Rubik_900Black'),
};

export const radius = 14;
