import {
  Text as RNText,
  TextInput as RNTextInput,
  StyleProp,
  StyleSheet,
  TextInputProps,
  TextProps,
  TextStyle,
} from 'react-native';
import { fonts } from '../theme';

// Each Lato weight is its own font file, so pick the file from the style's fontWeight
function latoStyle(style: StyleProp<TextStyle>): TextStyle {
  const weight = String(StyleSheet.flatten(style)?.fontWeight ?? '400');
  const fontFamily =
    weight === '800' || weight === '900'
      ? fonts.black
      : weight === 'bold' || weight === '600' || weight === '700'
        ? fonts.bold
        : fonts.regular;
  return { fontFamily, fontWeight: 'normal' };
}

export function Text(props: TextProps) {
  return <RNText {...props} style={[props.style, latoStyle(props.style)]} />;
}

export function TextInput(props: TextInputProps) {
  return <RNTextInput {...props} style={[props.style, latoStyle(props.style)]} />;
}
