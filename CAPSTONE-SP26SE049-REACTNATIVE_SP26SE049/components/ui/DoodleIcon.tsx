import React from 'react';
import { View, StyleProp, ViewStyle } from 'react-native';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';

interface DoodleIconProps {
  name: string;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
  opacity?: number;
}

export function DoodleIcon({ name, size = 24, color = '#111827', style, opacity }: DoodleIconProps) {
  const n = name ? name.toLowerCase().replace('-outline', '').replace('-sharp', '').replace('.fill', '').replace('outline', '').trim() : '';

  let svgElement = null;

  switch (n) {
    case 'home':
    case 'house':
    case 'house.fill':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 3 12 L 12 3 L 21 12" />
          <Path d="M 5 11 L 5 21 C 5 21 12 21 19 21 L 19 11" />
          <Path d="M 9 21 L 9 15 C 9 15 12 14.5 15 15 L 15 21" />
          <Path d="M 16 7 L 16 5 L 18 5 L 18 9" />
        </G>
      );
      break;
    case 'map':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 3 6 L 8 4 L 14 7 L 20 4 L 21 18 L 15 21 L 9 18 L 3 20 Z" />
          <Path d="M 8 4 L 9 18" />
          <Path d="M 14 7 L 15 21" />
        </G>
      );
      break;
    case 'compass':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 12 2 C 18 2.5 22 6.5 22 12 C 22 17.5 17.5 22 12 22 C 6.5 22 2 17.5 2 12 C 2 6.5 6.5 2 12 2" />
          <Path d="M 12 6 L 15 12 L 12 18 L 9 12 Z" fill={color + '33'} />
        </G>
      );
      break;
    case 'mail':
    case 'mail-open':
    case 'mail-unread':
    case 'mail.fill':
    case 'mail-open-outline':
    case 'mail-unread-outline':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 3 6 C 3 6 12 5.5 21 6 C 21.5 10 21 14 21 18 C 21 18.5 12 19 3 18 C 2.5 14 3 10 3 6 Z" />
          <Path d="M 3 6 L 12 13 L 21 6" />
          {(n === 'mail-open' || n === 'mail-open-outline') && <Path d="M 3 18 L 8 13" />}
          {(n === 'mail-open' || n === 'mail-open-outline') && <Path d="M 21 18 L 16 13" />}
        </G>
      );
      break;
    case 'trophy':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 6 4 C 6 4 12 4.5 18 4 C 18 10 16 14 12 15 C 8 14 6 10 6 4 Z" fill={color + '22'} />
          <Path d="M 12 15 L 12 19" />
          <Path d="M 8 19 L 16 19" />
          <Path d="M 6 7 C 3 7 3 10 6 11" />
          <Path d="M 18 7 C 21 7 21 10 18 11" />
        </G>
      );
      break;
    case 'arrow-back':
    case 'arrow-left':
    case 'chevron-left':
    case 'chevron.left':
      svgElement = (
        <G stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 19 12 L 5 12" />
          <Path d="M 11 5 L 4 12 L 11 19" />
        </G>
      );
      break;
    case 'arrow-forward':
    case 'arrow-right':
    case 'chevron-right':
    case 'chevron.right':
    case 'chevron-forward':
    case 'chevron.forward':
      svgElement = (
        <G stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 5 12 L 19 12" />
          <Path d="M 13 5 L 20 12 L 13 19" />
        </G>
      );
      break;
    case 'chevron-down':
    case 'chevron.down':
      svgElement = (
        <G stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 6 9 L 12 15 L 18 9" />
        </G>
      );
      break;
    case 'chevron-up':
    case 'chevron.up':
      svgElement = (
        <G stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 6 15 L 12 9 L 18 15" />
        </G>
      );
      break;
    case 'refresh':
      svgElement = (
        <G stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 20 12 C 20 16.5 16.5 20 12 20 C 7.5 20 4 16.5 4 12 C 4 7.5 7.5 4 12 4 C 15 4 18 6 19.5 8.5" />
          <Path d="M 15 8 L 20 8 L 20 3" />
        </G>
      );
      break;
    case 'time':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 12 2 C 17.5 2 22 6.5 22 12 C 22 17.5 17.5 22 12 22 C 6.5 22 2 17.5 2 12 C 2 6.5 6.5 2 12 2 Z" />
          <Path d="M 12 6 L 12 12 L 16 14" />
        </G>
      );
      break;
    case 'list':
      svgElement = (
        <G stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 8 6 L 20 6" />
          <Path d="M 8 12 L 20 12" />
          <Path d="M 8 18 L 20 18" />
          <Circle cx="4" cy="6" r="1.2" fill={color} />
          <Circle cx="4" cy="12" r="1.2" fill={color} />
          <Circle cx="4" cy="18" r="1.2" fill={color} />
        </G>
      );
      break;
    case 'close':
    case 'remove':
      svgElement = (
        <G stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 6 6 L 18 18" />
          <Path d="M 18 6 L 6 18" />
        </G>
      );
      break;
    case 'volume-high':
    case 'volume':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 4 9 L 8 9 L 13 5 L 13 19 L 8 15 L 4 15 Z" fill={color + '22'} />
          <Path d="M 17 8 C 18.5 9.5 18.5 14.5 17 16" />
          <Path d="M 20 5 C 22.5 7.5 22.5 16.5 20 19" strokeWidth={1.8} />
        </G>
      );
      break;
    case 'mic':
    case 'microphone':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Rect x="8" y="3" width="8" height="11" rx="4" fill={color + '22'} />
          <Path d="M 5 10 C 5 15 19 15 19 10" />
          <Path d="M 12 15 L 12 20" />
          <Path d="M 8 20 L 16 20" />
        </G>
      );
      break;
    case 'stop':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 5 6 C 5 5.5 19 5 19 6 C 19.5 12 19 18 19 18.5 C 12 19 5 19 5 18 Z" fill={color + '33'} />
        </G>
      );
      break;
    case 'lock-closed':
    case 'lock':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Rect x="5" y="10" width="14" height="11" rx="2" fill={color + '22'} />
          <Path d="M 8 10 L 8 7 C 8 4.5 10 4 12 4 C 14 4 16 4.5 16 7 L 16 10" />
        </G>
      );
      break;
    case 'play':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 8 5 L 19 12 L 8 19 Z" fill={color + '33'} />
        </G>
      );
      break;
    case 'pause':
      svgElement = (
        <G stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 9 6 L 9 18" />
          <Path d="M 15 6 L 15 18" />
        </G>
      );
      break;
    case 'warning':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 12 3 L 22 20 L 2 20 Z" fill={color + '22'} />
          <Path d="M 12 8 L 12 13" strokeWidth={2.5} />
          <Circle cx="12" cy="17" r="1.2" fill={color} />
        </G>
      );
      break;
    case 'bulb':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 12 2 C 8 2 6 5 6 9 C 6 12 8.5 14 9 16 L 15 16 C 15.5 14 18 12 18 9 C 18 5 16 2 12 2 Z" fill={color + '11'} />
          <Path d="M 9 16 L 15 16 L 14 19 L 10 19 Z" />
          <Path d="M 11 21 L 13 21" />
        </G>
      );
      break;
    case 'eye':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 2 12 C 5 6 19 6 22 12 C 19 18 5 18 2 12 Z" />
          <Circle cx="12" cy="12" r="3.5" fill={color + '33'} />
          <Circle cx="12" cy="12" r="1.2" fill={color} />
        </G>
      );
      break;
    case 'search':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Circle cx="10" cy="10" r="6" />
          <Path d="M 14.5 14.5 L 21 21" strokeWidth={2.5} />
        </G>
      );
      break;
    case 'person-add':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Circle cx="9" cy="8" r="4" />
          <Path d="M 3 18 C 3 15 6 14 9 14 C 12 14 15 15 15 18" />
          <Path d="M 19 10 L 19 16" />
          <Path d="M 16 13 L 22 13" />
        </G>
      );
      break;
    case 'chatbubble':
    case 'chatbubbles':
    case 'chatbubble-ellipses':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 4 14 C 4 10 5 6 12 6 C 19 6 20 10 20 14 C 20 15 18 16 16 16 L 16 19 L 12 17 C 8 17 4 17 4 14 Z" fill={color + '11'} />
          <Circle cx="9" cy="11.5" r="1.2" fill={color} />
          <Circle cx="12" cy="11.5" r="1.2" fill={color} />
          <Circle cx="15" cy="11.5" r="1.2" fill={color} />
        </G>
      );
      break;
    case 'ellipsis-vertical':
      svgElement = (
        <G fill={color}>
          <Circle cx="12" cy="6" r="2.2" />
          <Circle cx="12" cy="12" r="2.2" />
          <Circle cx="12" cy="18" r="2.2" />
        </G>
      );
      break;
    case 'trash':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 4 6 L 20 6" />
          <Path d="M 19 6 L 17 20 C 17 21 16.5 21 16 21 L 8 21 C 7.5 21 7 21 7 20 L 5 6" fill={color + '22'} />
          <Path d="M 9 6 L 10 3 L 14 3 L 15 6" />
          <Path d="M 10 10 L 10 17" />
          <Path d="M 14 10 L 14 17" />
        </G>
      );
      break;
    case 'checkmark':
    case 'checkmark-done':
      svgElement = (
        <G stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 6 12 L 10.5 16.5 L 18.5 8.5" />
        </G>
      );
      break;
    case 'person':
    case 'person-circle':
    case 'people':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          {n === 'people' ? (
            <>
              <Circle cx="8" cy="8" r="3.5" />
              <Path d="M 2 18 C 2 15 5 14 8 14 C 10 14 11 14.5 12 15" />
              <Circle cx="16" cy="8" r="3.5" />
              <Path d="M 12 15 C 13 14.5 14 14 16 14 C 19 14 22 15 22 18" />
            </>
          ) : (
            <>
              <Circle cx="12" cy="8" r="4.5" fill={color + '22'} />
              <Path d="M 4 19 C 4 15 8 14 12 14 C 16 14 20 15 20 19" />
            </>
          )}
        </G>
      );
      break;
    case 'send':
    case 'paperplane':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 22 2 L 2 10 L 10 14 L 14 22 L 22 2 Z" fill={color + '22'} />
          <Path d="M 10 14 L 22 2" />
        </G>
      );
      break;
    case 'images':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 7 7 L 21 7 L 21 17 L 7 17 Z" fill={color + '11'} />
          <Path d="M 3 10 L 17 10 L 17 20 L 3 20 Z" fill={color + '22'} />
          <Path d="M 5 18 L 8 14 L 11 17 L 13 15 L 15 18" />
          <Circle cx="13" cy="13" r="1.2" fill={color} />
        </G>
      );
      break;
    case 'pencil':
    case 'create':
    case 'pen-nib':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 18 2 L 22 6 L 8 20 L 4 20 L 4 16 Z" fill={color + '22'} />
          <Path d="M 14 6 L 18 10" />
        </G>
      );
      break;
    case 'camera':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 3 8 L 8 8 L 9.5 5 L 14.5 5 L 16 8 L 21 8 C 21.5 8 22 8.5 22 9 L 22 19 C 22 19.5 21.5 20 21 20 L 3 20 C 2.5 20 2 19.5 2 19 L 2 9 C 2 8.5 2.5 8 3 8 Z" fill={color + '22'} />
          <Circle cx="12" cy="14" r="3.5" />
        </G>
      );
      break;
    case 'school':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 12 3 L 22 8 L 12 13 L 2 8 Z" fill={color + '22'} />
          <Path d="M 6 10 L 6 17 C 6 19 18 19 18 17 L 18 10" />
          <Path d="M 22 8 L 22 14 L 21 14" />
        </G>
      );
      break;
    case 'star':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 12 2 L 15 9 L 22 9 L 17 14 L 19 21 L 12 17 L 5 21 L 7 14 L 2 9 L 9 9 Z" fill={color + '33'} />
        </G>
      );
      break;
    case 'flame':
      svgElement = (
        <G stroke={color} strokeWidth={1.33} strokeLinecap="round" strokeLinejoin="round" fill="none" transform="scale(1.5)">
          <Path d="M8 16c3.314 0 6-2 6-5.5 0-1.5-.5-4-2.5-6 .25 1.5-1.25 2-1.25 2C11 4 9 .5 6 0c.357 2 .5 4-2 6-1.25 1-2 2.729-2 4.5C2 14 4.686 16 8 16m0-1c-1.657 0-3-1-3-2.75 0-.75.25-2 1.25-3C6.125 10 7 10.5 7 10.5c-.375-1.25.5-3.25 2-3.5-.179 1-.25 2 1 3 .625.5 1 1.364 1 2.25C11 14 9.657 15 8 15" fill={color + '33'} />
        </G>
      );
      break;
    case 'key':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Circle cx="7" cy="12" r="4" />
          <Path d="M 11 12 L 21 12 L 21 16 L 19 16 L 19 12 L 16 12 L 16 16 L 14 16 L 14 12" />
        </G>
      );
      break;
    case 'lock-open':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Rect x="5" y="10" width="14" height="11" rx="2" fill={color + '22'} />
          <Path d="M 8 10 L 8 6 C 8 4 10 3 12 3 C 14 3 15.5 4.5 15.5 6.5" />
        </G>
      );
      break;
    case 'settings':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Circle cx="12" cy="12" r="4" fill={color + '22'} />
          <Path d="M 12 2 L 12 5 M 12 19 L 12 22 M 2 12 L 5 12 M 19 12 L 22 12 M 5 5 L 7.5 7.5 M 16.5 16.5 L 19 19 M 5 19 L 7.5 16.5 M 16.5 7.5 L 19 5" />
        </G>
      );
      break;
    case 'log-out':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 9 21 L 4 21 C 3.5 21 3 20.5 3 20 L 3 4 C 3 3.5 3.5 3 4 3 L 9 3" />
          <Path d="M 12 16 L 16 12 L 12 8" />
          <Path d="M 21 12 L 10 12" />
        </G>
      );
      break;
    case 'logo-facebook':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 18 2 L 15 2 C 12 2 10 4 10 7 L 10 10 L 7 10 L 7 14 L 10 14 L 10 22 L 14 22 L 14 14 L 17 14 L 18 10 L 14 10 L 14 7 C 14 6 15 5 16 5 L 18 5 Z" fill={color + '11'} />
        </G>
      );
      break;
    case 'logo-google':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 21 10 C 21.5 16 18 21.5 12 21.5 C 6.5 21.5 2 17 2 11.5 C 2 6 6.5 1.5 12 1.5 C 15.5 1.5 18 3 19.5 4.5 L 16.5 7.5 C 15.5 6.5 14 5.5 12 5.5 C 8.5 5.5 5.5 8.5 5.5 11.5 C 5.5 14.5 8.5 17.5 12 17.5 C 16 17.5 17.5 14.5 17.5 12 L 12 12 L 12 8.5 L 21 8.5 Z" fill={color + '11'} />
        </G>
      );
      break;
    case 'rocket':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 12 2 C 12 2 16 6 16 12 L 18 17 L 6 17 L 8 12 C 8 6 12 2 12 2 Z" fill={color + '22'} />
          <Path d="M 6 17 L 4 20 L 8 20" />
          <Path d="M 18 17 L 20 20 L 16 20" />
          <Path d="M 12 17 L 12 22 M 10 18 L 10 21 M 14 18 L 14 21" stroke={color} />
        </G>
      );
      break;
    case 'sparkles':
      svgElement = (
        <G stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 10 3 L 11 6 L 14 7 L 11 8 L 10 11 L 9 8 L 6 7 L 9 6 Z" fill={color + '33'} />
          <Path d="M 18 12 L 18.5 14 L 20.5 14.5 L 18.5 15 L 18 17 L 17.5 15 L 15.5 14.5 L 17.5 14 Z" fill={color + '33'} />
          <Path d="M 6 14 L 6.5 15.5 L 8 16 L 6.5 16.5 L 6 18 L 5.5 16.5 L 4 16 L 5.5 15.5 Z" fill={color + '33'} />
        </G>
      );
      break;
    case 'cards':
    case 'puzzle':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 3 6 L 13 4 L 17 18 L 7 20 Z" fill={color + '11'} />
          <Path d="M 7 8 L 17 8 C 17.5 8 18 8.5 18 9 L 18 20 C 18 20.5 17.5 21 17 21 L 7 21 C 6.5 21 6 20.5 6 20 L 6 9 C 6 8.5 6.5 8 7 8 Z" fill={color + '22'} />
          <Path d="M 10 12 L 12 10 L 14 12 L 12 14 Z" fill={color} />
        </G>
      );
      break;
    case 'flag':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 6 3 L 6 21" strokeWidth={2.5} />
          <Path d="M 6 4 L 18 7 L 18 13 L 6 10 Z" fill={color + '22'} />
        </G>
      );
      break;
    case 'cube':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 12 3 L 21 7.5 L 21 16.5 L 12 21 L 3 16.5 L 3 7.5 Z" fill={color + '11'} />
          <Path d="M 12 3 L 12 21" />
          <Path d="M 3 7.5 L 12 12 L 21 7.5" />
        </G>
      );
      break;
    case 'leaf':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 2 22 C 2 22 6 16 7 12 C 9 4 19 2 22 2 C 22 2 20 12 12 14 C 8 15 2 22 2 22 Z" fill={color + '22'} />
          <Path d="M 2 22 L 15 9" />
        </G>
      );
      break;
    case 'location':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 12 2 C 7.5 2 4 5.5 4 10 C 4 15.5 12 22 12 22 C 12 22 20 15.5 20 10 C 20 5.5 16.5 2 12 2 Z" fill={color + '22'} />
          <Circle cx="12" cy="10" r="3.5" />
        </G>
      );
      break;
    case 'calendar':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Rect x="4" y="5" width="16" height="15" rx="2" fill={color + '22'} />
          <Path d="M 4 10 L 20 10" />
          <Path d="M 8 3 L 8 6 M 16 3 L 16 6" strokeWidth={2.5} />
          <Path d="M 7 13 H 9 M 11 13 H 13 M 15 13 H 17 M 7 17 H 9 M 11 17 H 13 M 15 17 H 17" strokeWidth={2} />
        </G>
      );
      break;
    case 'call':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 5 3 C 3.5 3 2 4.5 2 7.5 C 2 14.5 9.5 22 16.5 22 C 19.5 22 21 20.5 21 19 C 21 18 19.5 17 18.5 16.5 L 16 15 C 15 14.5 14 15 13.5 15.5 L 12 17 C 9.5 15.5 8.5 14.5 7 12 L 8.5 10.5 C 9 10 9.5 9 9 8 L 7.5 5.5 C 7 4.5 6 3 5 3 Z" fill={color + '22'} />
        </G>
      );
      break;
    case 'git-branch':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Circle cx="6" cy="6" r="2.5" />
          <Circle cx="6" cy="18" r="2.5" />
          <Circle cx="18" cy="12" r="2.5" />
          <Path d="M 6 8.5 L 6 15.5" />
          <Path d="M 6 12 C 10 12 12 12 15.5 12" />
        </G>
      );
      break;
    case 'hand-right':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 12 21 C 12 21 8 21 6 18 C 5 16.5 4 14 4 12 C 4 10 5.5 9.5 6.5 11 L 8 13 L 8 4 C 8 3 9 3 9.5 4 L 9.5 12 M 9.5 12 L 11 12 M 11 12 L 11 2 C 11 1 12.5 1 12.5 2 L 12.5 12 M 12.5 12 L 14 12 M 14 12 L 14 3.5 C 14 2.5 15.5 2.5 15.5 3.5 L 15.5 12 M 15.5 12 L 17 12 M 17 12 L 17 6 C 17 5 18.5 5 18.5 6 L 18.5 16 C 18.5 18.5 16.5 21 12 21 Z" fill={color + '22'} />
        </G>
      );
      break;
    case 'information-circle':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 12 2 C 17.5 2 22 6.5 22 12 C 22 17.5 17.5 22 12 22 C 6.5 22 2 17.5 2 12 C 2 6.5 6.5 2 12 2 Z" />
          <Path d="M 12 11 L 12 17" strokeWidth={2.5} />
          <Circle cx="12" cy="7.5" r="1.2" fill={color} />
        </G>
      );
      break;
    case 'game-controller':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 3 10 C 3 7 7 6 12 6 C 17 6 21 7 21 10 C 21 15 19 18 17 18 C 15.5 18 14.5 16.5 12 16.5 C 9.5 16.5 8.5 18 7 18 C 5 18 3 15 3 10 Z" fill={color + '22'} />
          {/* D-Pad */}
          <Path d="M 6 10 H 8 M 7 9 V 11" strokeWidth={2} />
          {/* Buttons */}
          <Circle cx="15" cy="10" r="0.8" fill={color} />
          <Circle cx="17" cy="11" r="0.8" fill={color} />
        </G>
      );
      break;
    case 'shield-checkmark':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 12 2 L 4 5 V 11 C 4 16 7.5 20.5 12 22 C 16.5 20.5 20 16 20 11 V 5 L 12 2 Z" fill={color + '22'} />
          <Path d="M 9 12 L 11 14.5 L 15.5 10" strokeWidth={2.2} />
        </G>
      );
      break;
    case 'house.fill':
    case 'house':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 3 12 L 12 3 L 21 12" />
          <Path d="M 5 11 L 5 21 C 5 21 12 21 19 21 L 19 11" />
          <Path d="M 9 21 L 9 15 L 15 15 L 15 21" />
        </G>
      );
      break;
    case 'temple-north':
    case 'temple_north':
    case 'temple.north':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 3 20 L 21 20" strokeWidth={2.5} />
          <Path d="M 6 10 L 6 20 M 10 10 L 10 20 M 14 10 L 14 20 M 18 10 L 18 20" />
          <Path d="M 4 10 L 20 10 L 12 4 Z" fill={color + '22'} />
        </G>
      );
      break;
    case 'temple-central':
    case 'temple_central':
    case 'temple.central':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 4 20 L 20 20 M 6 14 C 6 14 12 13 18 14 L 17 20 L 7 20 Z" fill={color + '11'} />
          <Path d="M 8 9 C 8 9 12 8 16 9 L 15 14 L 9 14 Z" fill={color + '22'} />
          <Path d="M 10 5 L 14 5 L 12 2 Z" fill={color + '33'} />
          <Path d="M 12 2 L 12 5" />
        </G>
      );
      break;
    case 'temple-south':
    case 'temple_south':
    case 'temple.south':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 3 21 L 21 21" />
          <Path d="M 10 21 L 10 4 C 10 4 12 3 13 4 L 15 8 L 15 21 Z" fill={color + '22'} />
          <Path d="M 13 10 C 13 10 17 11 16 12 L 13 13" />
          <Path d="M 5 21 L 5 12 L 9 12 L 9 21 Z" fill={color + '11'} />
          <Path d="M 16 21 L 16 14 L 19 14 L 19 21 Z" />
        </G>
      );
      break;
    case 'crown':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 4 18 L 2 8 L 8 12 L 12 5 L 16 12 L 22 8 L 20 18 Z" fill={color + '22'} />
          <Circle cx="2" cy="8" r="1" fill={color} />
          <Circle cx="12" cy="5" r="1" fill={color} />
          <Circle cx="22" cy="8" r="1" fill={color} />
        </G>
      );
      break;
    case 'medal-silver':
    case 'medal_silver':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Circle cx="12" cy="14" r="6" fill={color + '22'} />
          <Path d="M 9 2 H 15 L 14 8 H 10 Z" fill={color + '44'} />
          <Path d="M 12 11 L 12 17 M 10 13 H 14" strokeWidth={1.5} />
        </G>
      );
      break;
    case 'medal-bronze':
    case 'medal_bronze':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Circle cx="12" cy="14" r="6" fill={color + '22'} />
          <Path d="M 9 2 H 15 L 14 8 H 10 Z" fill={color + '44'} />
          <Path d="M 11 11 H 13 L 13 14 H 11 Z M 11 14 H 13 L 13 17 H 11 Z" strokeWidth={1.5} />
        </G>
      );
  case 'game':
    case 'game-controller':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 6 8 L 18 8 C 21 8 22 10 22 13 C 22 17 19 20 16 20 C 15 20 14 19 13 18 L 11 18 C 10 19 9 20 8 20 C 5 20 2 17 2 13 C 2 10 3 8 6 8 Z" fill={color + '15'} />
          <Path d="M 6 11 L 6 15" />
          <Path d="M 4 13 L 8 13" />
          <Circle cx="15.5" cy="12" r="1.5" fill={color} />
          <Circle cx="18.5" cy="14" r="1.5" fill={color} />
        </G>
      );
      break;
    case 'target':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Circle cx="12" cy="12" r="9" />
          <Circle cx="12" cy="12" r="6" fill={color + '11'} />
          <Circle cx="12" cy="12" r="3" fill={color + '33'} />
          <Path d="M 18 6 L 22 2" strokeWidth={2.5} />
        </G>
      );
      break;
    case 'bug':
      svgElement = (
        <G stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Head */}
          <Circle cx="12" cy="6" r="2.5" fill={color} />
          {/* Antennae */}
          <Path d="M 9.5 4 C 8.5 2 6.5 2.5 6.5 2.5" />
          <Path d="M 14.5 4 C 15.5 2 17.5 2.5 17.5 2.5" />
          {/* Body */}
          <Rect x="7.5" y="8.5" width="9" height="10.5" rx="4.5" fill={color + '22'} />
          {/* Legs */}
          <Path d="M 4 11 L 7.5 12" />
          <Path d="M 16.5 12 L 20 11" />
          <Path d="M 3.5 14.5 L 7.5 14" />
          <Path d="M 16.5 14 L 20.5 14.5" />
          <Path d="M 4 18 L 7.5 16" />
          <Path d="M 16.5 16 L 20 18" />
        </G>
      );
      break;
    case 'book':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 12 20 C 12 20 8 18 2 18 L 2 5 C 8 5 12 7 12 7 C 12 7 16 5 22 5 L 22 18 C 16 18 12 20 12 20 Z" fill={color + '15'} />
          <Path d="M 12 7 L 12 20" />
          <Path d="M 5 9 H 9 M 5 13 H 9 M 15 9 H 19 M 15 13 H 19" />
        </G>
      );
      break;
    case 'help':
    case 'help-circle':
    case 'helpcircle':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Circle cx="12" cy="12" r="9" fill={color + '15'} />
          <Path d="M 9.5 9 C 9.5 7.5 10.8 6.5 12.2 6.5 C 13.8 6.5 15 7.5 15 9 C 15 11 12.5 11.5 12.5 13.5" />
          <Circle cx="12.5" cy="16.5" r="1.2" fill={color} />
        </G>
      );
      break;
    case 'play':
    case 'play-circle':
    case 'playcircle':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Circle cx="12" cy="12" r="9" fill={color + '15'} />
          <Path d="M 10 8 L 16 12 L 10 16 Z" fill={color} />
        </G>
      );
      break;
    case 'medal':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Circle cx="12" cy="14" r="5.5" fill={color + '22'} />
          <Path d="M 8.5 9.5 L 6 3 H 18 L 15.5 9.5" />
          <Path d="M 12 3 L 12 9.5" />
          <Circle cx="12" cy="14" r="2.5" fill={color} />
        </G>
      );
      break;
    case 'lock':
    case 'lock-closed':
    case 'lockclosed':
      svgElement = (
        <G stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Rect x="5" y="11" width="14" height="10" rx="2" fill={color + '22'} />
          <Path d="M 8 11 V 7 C 8 4.5 10 3 12 3 C 14 3 16 4.5 16 7 V 11" />
          <Circle cx="12" cy="15.5" r="1.5" fill={color} />
          <Path d="M 12 17 V 19" />
        </G>
      );
      break;
    case 'temple-north':
    case 'temple_north':
    case 'temple.north':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 3 21 H 21" />
          <Path d="M 11.5 15 V 21 M 12.5 15 V 21" />
          <Rect x="7.5" y="10" width="9" height="5" fill={color + '15'} />
          <Path d="M 5 10 L 12 5 L 19 10" />
          <Path d="M 4 11 Q 5 9 7 10" />
          <Path d="M 20 11 Q 19 9 17 10" />
          <Path d="M 12 10 V 15" />
        </G>
      );
      break;
    case 'temple-central':
    case 'temple_central':
    case 'temple.central':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 3 21 H 21" />
          <Path d="M 4 21 V 15 H 20 V 21" fill={color + '15'} />
          <Path d="M 6 21 V 18 C 6 17 7 17 7 17 C 8 17 8 17 8 21" />
          <Path d="M 10 21 V 17 C 10 16 11 16 12 16 C 13 16 14 16 14 21" />
          <Path d="M 16 21 V 18 C 16 17 17 17 17 17 C 18 17 18 17 18 21" />
          <Path d="M 5 15 L 12 11 L 19 15" />
          <Path d="M 7 11 L 12 7 L 17 11" />
        </G>
      );
      break;
    case 'temple-south':
    case 'temple_south':
    case 'temple.south':
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 3 21 H 21" />
          <Rect x="4" y="16" width="5" height="5" fill={color + '11'} />
          <Rect x="15" y="16" width="5" height="5" fill={color + '11'} />
          <Rect x="9" y="9" width="6" height="12" fill={color + '22'} />
          <Circle cx="12" cy="13" r="1.5" fill={color} />
          <Path d="M 8 9 L 12 4 L 16 9 Z" />
          <Path d="M 3 16 H 21" />
        </G>
      );
      break;
    default:
      // Fallback sketchy diamond shape
      svgElement = (
        <G stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Path d="M 12 3 L 21 12 L 12 21 L 3 12 Z" fill={color + '22'} />
          <Circle cx="12" cy="12" r="2.5" fill={color} />
        </G>
      );
  }

  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center', opacity }, style]}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {svgElement}
      </Svg>
    </View>
  );
}
