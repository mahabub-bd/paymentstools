import React, { useEffect, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { getMobileApiBase } from '../api';
import { FONT } from '../fonts';
import { triggerHaptic, useAppTheme } from '../theme';
import { CloseIcon } from './AppIcons';

interface MobileAnnouncement {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'maintenance';
  linkUrl?: string | null;
  linkLabel?: string | null;
}

export const MobileAnnouncementBanner = () => {
  const { isDark } = useAppTheme();
  const [items, setItems] = useState<MobileAnnouncement[]>([]);
  const [dismissed, setDismissed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);

    (async () => {
      try {
        const base = await getMobileApiBase();
        const res = await fetch(`${base}/api/announcements/active`, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { items?: MobileAnnouncement[] };
        if (active && Array.isArray(data.items) && data.items.length > 0) {
          setItems(data.items);
        }
      } catch {
        // Offline or unreachable — stay completely silent
      } finally {
        clearTimeout(timer);
      }
    })();

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  const visible = items.filter((item) => !dismissed[item.id]);
  if (visible.length === 0) return null;

  const getPalette = (type: MobileAnnouncement['type']) => {
    switch (type) {
      case 'success':
        return isDark
          ? { bg: '#052E1E', border: '#065F46', title: '#6EE7B7', text: '#A7F3D0', badge: '#047857' }
          : { bg: '#ECFDF5', border: '#A7F3D0', title: '#065F46', text: '#047857', badge: '#D1FAE5' };
      case 'warning':
        return isDark
          ? { bg: '#332005', border: '#92400E', title: '#FCD34D', text: '#FDE68A', badge: '#78350F' }
          : { bg: '#FFFBEB', border: '#FDE68A', title: '#92400E', text: '#B45309', badge: '#FEF3C7' };
      case 'maintenance':
        return isDark
          ? { bg: '#340A15', border: '#9F1239', title: '#FDA4AF', text: '#FECDD3', badge: '#881337' }
          : { bg: '#FFF1F2', border: '#FECDD3', title: '#9F1239', text: '#BE123C', badge: '#FFE4E6' };
      default:
        return isDark
          ? { bg: '#0E1F3F', border: '#1E40AF', title: '#93C5FD', text: '#BFDBFE', badge: '#1D4ED8' }
          : { bg: '#EFF6FF', border: '#BFDBFE', title: '#1E40AF', text: '#1D4ED8', badge: '#DBEAFE' };
    }
  };

  return (
    <View style={{ gap: 6 }}>
      {visible.map((ann) => {
        const p = getPalette(ann.type);
        return (
          <View
            key={ann.id}
            style={{
              backgroundColor: p.bg,
              borderColor: p.border,
              borderWidth: 1,
              borderRadius: 12,
              paddingHorizontal: 11,
              paddingVertical: 9,
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: 8,
            }}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: FONT.bold, fontSize: 12, color: p.title }}>
                {ann.title}
              </Text>
              <Text style={{ fontFamily: FONT.medium, fontSize: 11.5, color: p.text, lineHeight: 16 }}>
                {ann.message}
              </Text>
              {ann.linkUrl ? (
                <Pressable
                  onPress={() => {
                    triggerHaptic(5);
                    Linking.openURL(ann.linkUrl!).catch(() => {});
                  }}
                  style={{ alignSelf: 'flex-start', marginTop: 3 }}
                >
                  <Text
                    style={{
                      fontFamily: FONT.bold,
                      fontSize: 11,
                      color: p.title,
                      textDecorationLine: 'underline',
                    }}
                  >
                    {ann.linkLabel || 'Learn more'} →
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <Pressable
              onPress={() => {
                triggerHaptic(4);
                setDismissed((prev) => ({ ...prev, [ann.id]: true }));
              }}
              hitSlop={8}
              accessibilityLabel="Dismiss announcement"
              style={{
                width: 22,
                height: 22,
                borderRadius: 11,
                backgroundColor: p.badge,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CloseIcon size={10} color={p.title} />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
};
