import { OpaqueColorValue, type StyleProp, type TextStyle } from 'react-native';
import { DoodleIcon } from './DoodleIcon';

export type IconSymbolName = 
  | 'house.fill'
  | 'mail.fill'
  | 'paperplane.fill'
  | 'chevron.left.forwardslash.chevron.right'
  | 'chevron.right';

export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: any;
}) {
  // Map SymbolName to DoodleIcon name
  let doodleName = 'home';
  if (name === 'paperplane.fill') doodleName = 'send';
  else if (name === 'mail.fill') doodleName = 'mail';
  else if (name === 'chevron.left.forwardslash.chevron.right') doodleName = 'pencil';
  else if (name === 'chevron.right') doodleName = 'chevron-right';

  return <DoodleIcon name={doodleName} size={size} color={color as string} style={style as any} />;
}

