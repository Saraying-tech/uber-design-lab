import React from 'react';
import { Feather, Ionicons } from '@expo/vector-icons';

type Name = keyof typeof Feather.glyphMap;
type OutlineName = keyof typeof Ionicons.glyphMap;

// One outline family for consistent curves, optical weight, and icon alignment.
const outlines: Partial<Record<Name, OutlineName>> = {
  activity: 'pulse-outline',
  'alert-circle': 'alert-circle-outline',
  'alert-triangle': 'warning-outline',
  'arrow-left': 'arrow-back-outline',
  'arrow-right': 'arrow-forward-outline',
  'arrow-up': 'arrow-up-outline',
  bell: 'notifications-outline',
  bookmark: 'bookmark-outline',
  calendar: 'calendar-clear-outline',
  check: 'checkmark-outline',
  'check-circle': 'checkmark-circle-outline',
  'check-square': 'checkbox-outline',
  'chevron-down': 'chevron-down-outline',
  'chevron-up': 'chevron-up-outline',
  'chevron-left': 'chevron-back-outline',
  'chevron-right': 'chevron-forward-outline',
  circle: 'ellipse-outline',
  clock: 'time-outline',
  'cloud-off': 'cloud-offline-outline',
  crosshair: 'locate-outline',
  'edit-2': 'create-outline',
  eye: 'eye-outline',
  'eye-off': 'eye-off-outline',
  'file-text': 'receipt-outline',
  flag: 'flag-outline',
  'git-branch': 'git-branch-outline',
  heart: 'heart-outline',
  home: 'home-outline',
  info: 'information-circle-outline',
  'life-buoy': 'help-buoy-outline',
  lock: 'lock-closed-outline',
  map: 'map-outline',
  'map-pin': 'location-outline',
  'message-circle': 'chatbubble-outline',
  'more-horizontal': 'ellipsis-horizontal-outline',
  navigation: 'navigate-outline',
  'pause-circle': 'pause-circle-outline',
  phone: 'call-outline',
  'phone-incoming': 'call-outline',
  plus: 'add-outline',
  radio: 'radio-outline',
  repeat: 'swap-horizontal-outline',
  search: 'search-outline',
  settings: 'settings-outline',
  'share-2': 'share-social-outline',
  shield: 'shield-checkmark-outline',
  'shield-off': 'shield-outline',
  slash: 'ban-outline',
  sliders: 'options-outline',
  smartphone: 'phone-portrait-outline',
  'trash-2': 'trash-outline',
  truck: 'car-sport-outline',
  user: 'person-outline',
  'user-plus': 'person-add-outline',
  users: 'people-outline',
  'volume-x': 'volume-mute-outline',
  x: 'close-outline',
};

function OutlineIcon({ name, size = 24, style, ...props }: React.ComponentProps<typeof Feather>) {
  const outline = outlines[name];
  if (!outline) return <Feather name={name} size={size} style={style} {...props} />;
  return (
    <Ionicons
      {...props}
      name={outline}
      size={size}
      style={[{ width: size, height: size, lineHeight: size, textAlign: 'center', includeFontPadding: false, flexShrink: 0 }, style]}
    />
  );
}

export const Icon = Object.assign(OutlineIcon, { glyphMap: Feather.glyphMap });
