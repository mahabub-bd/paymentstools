import React from 'react';
import { StyleSheet, View } from 'react-native';

interface IconProps {
  size?: number;
  color: string;
  filled?: boolean;
}

/** Crisp 3-line drawer hamburger icon */
export const MenuIcon = ({ size = 20, color }: IconProps) => {
  const h = Math.max(2, Math.round(size * 0.1));
  return (
    <View style={{ width: size, height: size, justifyContent: 'center', gap: size * 0.18 }}>
      <View style={{ width: size * 0.85, height: h, borderRadius: h, backgroundColor: color }} />
      <View style={{ width: size * 0.65, height: h, borderRadius: h, backgroundColor: color }} />
      <View style={{ width: size * 0.85, height: h, borderRadius: h, backgroundColor: color }} />
    </View>
  );
};

/** Crisp left back arrow */
export const BackIcon = ({ size = 20, color }: IconProps) => {
  const stroke = Math.max(2, Math.round(size * 0.11));
  const arm = size * 0.42;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: arm,
          height: arm,
          borderLeftWidth: stroke,
          borderBottomWidth: stroke,
          borderColor: color,
          transform: [{ rotate: '45deg' }, { translateX: size * 0.06 }],
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: size * 0.62,
          height: stroke,
          borderRadius: stroke,
          backgroundColor: color,
          transform: [{ translateX: size * 0.08 }],
        }}
      />
    </View>
  );
};

/** Crisp right chevron */
export const ChevronRightIcon = ({ size = 16, color }: IconProps) => {
  const stroke = Math.max(1.8, size * 0.12);
  const arm = size * 0.38;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: arm,
          height: arm,
          borderTopWidth: stroke,
          borderRightWidth: stroke,
          borderColor: color,
          transform: [{ rotate: '45deg' }, { translateX: -size * 0.06 }],
        }}
      />
    </View>
  );
};

/** Magnifying glass search icon */
export const SearchIcon = ({ size = 18, color }: IconProps) => {
  const stroke = Math.max(2, size * 0.11);
  const circle = size * 0.62;
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          width: circle,
          height: circle,
          borderRadius: circle / 2,
          borderWidth: stroke,
          borderColor: color,
          position: 'absolute',
          top: size * 0.08,
          left: size * 0.08,
        }}
      />
      <View
        style={{
          width: size * 0.34,
          height: stroke,
          borderRadius: stroke,
          backgroundColor: color,
          position: 'absolute',
          bottom: size * 0.16,
          right: size * 0.08,
          transform: [{ rotate: '45deg' }],
        }}
      />
    </View>
  );
};

/** Clean home house icon */
export const HomeIcon = ({ size = 20, color, filled = false }: IconProps) => {
  const stroke = Math.max(1.8, size * 0.1);
  const roof = size * 0.48;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: roof,
          height: roof,
          borderTopWidth: stroke,
          borderLeftWidth: stroke,
          borderColor: color,
          transform: [{ rotate: '45deg' }, { translateY: size * 0.12 }],
        }}
      />
      <View
        style={{
          width: size * 0.64,
          height: size * 0.42,
          marginTop: -size * 0.12,
          borderLeftWidth: stroke,
          borderRightWidth: stroke,
          borderBottomWidth: stroke,
          borderBottomLeftRadius: 3,
          borderBottomRightRadius: 3,
          borderColor: color,
          backgroundColor: filled ? color : 'transparent',
        }}
      />
    </View>
  );
};

/** 2x2 grid tools icon */
export const GridIcon = ({ size = 20, color, filled = false }: IconProps) => {
  const box = size * 0.34;
  const stroke = Math.max(1.8, size * 0.09);
  const boxStyle = {
    width: box,
    height: box,
    borderRadius: 3,
    borderWidth: stroke,
    borderColor: color,
    backgroundColor: filled ? color : 'transparent',
  };
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', gap: size * 0.12 }}>
      <View style={{ flexDirection: 'row', gap: size * 0.12 }}>
        <View style={boxStyle} />
        <View style={boxStyle} />
      </View>
      <View style={{ flexDirection: 'row', gap: size * 0.12 }}>
        <View style={boxStyle} />
        <View style={boxStyle} />
      </View>
    </View>
  );
};

/** Close X icon */
export const CloseIcon = ({ size = 16, color }: IconProps) => {
  const stroke = Math.max(1.8, size * 0.12);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          position: 'absolute',
          width: size * 0.78,
          height: stroke,
          borderRadius: stroke,
          backgroundColor: color,
          transform: [{ rotate: '45deg' }],
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: size * 0.78,
          height: stroke,
          borderRadius: stroke,
          backgroundColor: color,
          transform: [{ rotate: '-45deg' }],
        }}
      />
    </View>
  );
};

/** Sun / Moon minimal theme icon */
export const ThemeIcon = ({ size = 18, color, isDark }: { size?: number; color: string; isDark: boolean }) => {
  const stroke = Math.max(1.8, size * 0.1);
  if (isDark) {
    // Sun icon (switch to light)
    const core = size * 0.44;
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <View
          style={{
            width: core,
            height: core,
            borderRadius: core / 2,
            borderWidth: stroke,
            borderColor: color,
          }}
        />
        {[0, 45, 90, 135].map((deg) => (
          <View
            key={deg}
            style={{
              position: 'absolute',
              width: size * 0.9,
              height: stroke * 0.85,
              justifyContent: 'space-between',
              flexDirection: 'row',
              transform: [{ rotate: `${deg}deg` }],
            }}
          >
            <View style={{ width: size * 0.14, height: stroke * 0.85, borderRadius: 2, backgroundColor: color }} />
            <View style={{ width: size * 0.14, height: stroke * 0.85, borderRadius: 2, backgroundColor: color }} />
          </View>
        ))}
      </View>
    );
  }
  // Crescent moon icon (switch to dark)
  const moon = size * 0.68;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: moon,
          height: moon,
          borderRadius: moon / 2,
          borderWidth: stroke,
          borderColor: color,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            position: 'absolute',
            top: -moon * 0.22,
            right: -moon * 0.25,
            width: moon * 0.78,
            height: moon * 0.78,
            borderRadius: moon / 2,
            borderWidth: stroke,
            borderColor: color,
          }}
        />
      </View>
    </View>
  );
};

/** Copy overlapping sheets icon */
export const CopyIcon = ({ size = 14, color }: IconProps) => {
  const stroke = Math.max(1.4, size * 0.11);
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: size * 0.65,
          height: size * 0.65,
          borderRadius: 2,
          borderWidth: stroke,
          borderColor: color,
          opacity: 0.6,
        }}
      />
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          right: 0,
          width: size * 0.65,
          height: size * 0.65,
          borderRadius: 2,
          borderWidth: stroke,
          borderColor: color,
        }}
      />
    </View>
  );
};

/** Checkmark icon */
export const CheckIcon = ({ size = 14, color }: IconProps) => {
  const stroke = Math.max(1.8, size * 0.14);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size * 0.62,
          height: size * 0.34,
          borderLeftWidth: stroke,
          borderBottomWidth: stroke,
          borderColor: color,
          transform: [{ rotate: '-45deg' }, { translateY: -size * 0.08 }],
        }}
      />
    </View>
  );
};

/** List / Grid view toggle icon */
export const ListIcon = ({ size = 16, color }: IconProps) => {
  const h = Math.max(1.8, size * 0.11);
  return (
    <View style={{ width: size, height: size, justifyContent: 'center', gap: size * 0.18 }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.14 }}>
          <View style={{ width: h * 1.2, height: h * 1.2, borderRadius: h, backgroundColor: color }} />
          <View style={{ flex: 1, height: h, borderRadius: h, backgroundColor: color }} />
        </View>
      ))}
    </View>
  );
};

/** Contactless NFC wave icon for payment cards */
export const ContactlessIcon = ({ size = 18, color }: IconProps) => {
  const stroke = 1.6;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {[0.38, 0.66, 0.94].map((scale, idx) => {
        const d = size * scale;
        return (
          <View
            key={idx}
            style={{
              position: 'absolute',
              width: d,
              height: d,
              borderRadius: d / 2,
              borderWidth: stroke,
              borderColor: 'transparent',
              borderRightColor: color,
              transform: [{ translateX: -size * 0.22 }],
            }}
          />
        );
      })}
    </View>
  );
};

export const ICON_STYLES = StyleSheet.create({});
