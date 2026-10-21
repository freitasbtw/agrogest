import { Tabs } from 'expo-router';
import type { BottomTabBarButtonProps } from 'expo-router/tabs';
import { useCallback } from 'react';
import { Platform, Pressable, StyleSheet, View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptics, useMotion } from '@/components/ui/motion';
import { Icon, type IconName } from '@/components/ui/text';
import { useApp } from '@/state/app-state';
import { soft, usePalette } from '@/theme';

/** Mantém os eventos e links do navegador, com resposta visual desde o toque. */
function TabButton({
  style,
  onPress,
  ref,
  pressColor: _pressColor,
  pressOpacity: _pressOpacity,
  hoverEffect: _hoverEffect,
  ...props
}: BottomTabBarButtonProps) {
  const p = usePalette();
  const buttonRef = useCallback((node: View | null) => {
    if (typeof ref === 'function') return ref(node);
    if (ref) ref.current = node;
  }, [ref]);
  return (
    <Pressable
      {...props}
      ref={buttonRef}
      onPress={(event) => {
        if (Platform.OS === 'web' && props.href) {
          const modified = ('metaKey' in event && event.metaKey) || ('altKey' in event && event.altKey)
            || ('ctrlKey' in event && event.ctrlKey) || ('shiftKey' in event && event.shiftKey);
          if (modified || ('button' in event && event.button != null && event.button !== 0)) return;
          event.preventDefault();
        }
        onPress?.(event);
      }}
      android_ripple={{ color: soft(p.accent), borderless: false }}
      style={({ pressed }) => [
        style,
        styles.tabButton,
        { backgroundColor: pressed ? p.accentSoft : 'transparent', opacity: pressed ? 0.7 : 1 },
      ]}
    />
  );
}

function tabIcon(name: IconName, focusedName: IconName) {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    const p = usePalette();
    return (
      <View style={[styles.iconPill, { backgroundColor: focused ? p.accentSoft : 'transparent' }]}>
        <Icon name={focused ? focusedName : name} color={color} size={23} />
      </View>
    );
  }
  return TabIcon;
}

export default function TabsLayout() {
  const p = usePalette();
  const app = useApp();
  const motion = useMotion();
  const insets = useSafeAreaInsets();
  const attention = app.counts.toApprove + app.counts.conflicts + app.pendingPurchases.length;

  return (
    <Tabs
      screenListeners={{ tabPress: () => haptics.tap() }}
      screenOptions={{
        headerShown: false,
        animation: motion ? 'fade' : 'none',
        transitionSpec: { animation: 'timing', config: { duration: motion ? 140 : 0 } },
        tabBarActiveTintColor: p.accent,
        tabBarInactiveTintColor: p.textMuted,
        tabBarButton: (props) => <TabButton {...props} />,
        tabBarLabelPosition: 'below-icon',
        tabBarStyle: {
          backgroundColor: p.surface,
          borderTopColor: p.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 72 + insets.bottom,
          paddingTop: 4,
          paddingBottom: Math.max(insets.bottom, 4),
          paddingHorizontal: 4,
          elevation: 0,
        },
        tabBarIconStyle: { width: 48, height: 34 },
        tabBarLabelStyle: { fontSize: 11, lineHeight: 16, fontWeight: '600', marginTop: 2 },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Início', tabBarIcon: tabIcon('home-outline', 'home') }} />
      <Tabs.Screen name="rebanho" options={{ title: 'Rebanho', tabBarIcon: tabIcon('cow', 'cow') }} />
      <Tabs.Screen
        name="registrar"
        options={{
          title: 'Registrar',
          tabBarAccessibilityLabel: 'Registrar novo lançamento',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.iconPill, { backgroundColor: focused ? p.accentSoft : 'transparent' }]}>
              <View style={[styles.plus, { backgroundColor: p.accent }]}>
                <Icon name="plus" color={p.onAccent} size={23} />
              </View>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="pendencias"
        options={{
          title: 'Pendências',
          tabBarBadge: attention > 0 ? (attention > 99 ? '99+' : attention) : undefined,
          tabBarAccessibilityLabel: attention > 0 ? `Pendências, ${attention} para revisar` : 'Pendências',
          tabBarBadgeStyle: { backgroundColor: p.highlight, color: '#172016', fontSize: 10, fontWeight: '700' },
          tabBarIcon: tabIcon('checkbox-multiple-blank-outline', 'checkbox-multiple-blank'),
        }}
      />
      <Tabs.Screen name="mais" options={{ title: 'Mais', tabBarIcon: tabIcon('menu', 'menu') }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabButton: { minHeight: 56, paddingHorizontal: 0, borderRadius: 16, overflow: 'hidden' },
  iconPill: { width: 48, height: 34, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  plus: { width: 36, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
