import { TextStyle, ViewStyle } from 'react-native';
import { Language } from './types';

export const hasHebrew = (text: string) => /[֐-׿]/.test(text);

// Text alignment for recipe content (the app UI itself stays in English)
export const textDir = (language: Language): TextStyle =>
  language === 'he'
    ? { textAlign: 'right', writingDirection: 'rtl' }
    : { textAlign: 'left', writingDirection: 'ltr' };

export const rowDir = (language: Language): ViewStyle => ({
  flexDirection: language === 'he' ? 'row-reverse' : 'row',
});

export const autoDir = (text: string): TextStyle =>
  textDir(hasHebrew(text) ? 'he' : 'en');
