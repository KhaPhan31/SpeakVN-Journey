import { StyleProp, ViewStyle } from 'react-native';
import { DoodleIcon } from './DoodleIcon';

export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: string;
  size?: number;
  color: string;
  style?: StyleProp<ViewStyle>;
}) {
  // Map SymbolName to DoodleIcon name
  let doodleName = 'home';
  if (name === 'paperplane.fill' || name === 'paperplane') doodleName = 'send';
  else if (name === 'chevron.left.forwardslash.chevron.right') doodleName = 'pencil';
  else if (name === 'chevron.right') doodleName = 'chevron-right';
  else if (name === 'house.fill') doodleName = 'home';
  else if (name === 'mail.fill') doodleName = 'mail';

  return (
    <DoodleIcon
      name={doodleName}
      size={size}
      color={color}
      style={style}
    />
  );
}

