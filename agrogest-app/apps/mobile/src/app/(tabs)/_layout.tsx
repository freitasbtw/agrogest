import { Tabs } from 'expo-router';
import { StyleSheet, View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptics } from '@/components/ui/motion';
import { Icon, type IconName } from '@/components/ui/text';
import { useApp } from '@/state/app-state';
import { usePalette } from '@/theme';

function tabIcon(name: IconName, focusedName: IconName) {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <Icon name={focused ? focusedName : name} color={color} size={24} />;
  }
  return TabIcon;
}

export default function TabsLayout() {
  const p = usePalette();
  const app = useApp();
  const insets = useSafeAreaInsets();
  const attention = app.counts.toApprove + app.counts.conflicts;

  return (
    <Tabs
      screenListeners={{ tabPress: () => haptics.tap() }}
      screenOptions={{
        headerShown: false,
        animation: 'shift',
        tabBarActiveTintColor: p.accent,
        tabBarInactiveTintColor: p.textFaint,
        tabBarStyle: {
          backgroundColor: p.background,
          borderTopColor: p.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 60 + insets.bottom,
          paddingTop: 6,
          elevation: 0,
        },
        tabBarLabelStyle: { fontSize: 11, lineHeight: 15, fontWeight: '600' },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Início', tabBarIcon: tabIcon('home-outline', 'home') }} />
      <Tabs.Screen name="rebanho" options={{ title: 'Rebanho', tabBarIcon: tabIcon('cow', 'cow') }} />
      <Tabs.Screen
        name="registrar"
        options={{
          title: 'Registrar',
          tabBarAccessibilityLabel: 'Registrar novo lançamento',
          tabBarIcon: () => (
            <View style={[styles.plus, { backgroundColor: p.accent }]}>
              <Icon name="plus" color={p.onAccent} size={22} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="pendencias"
        options={{
          title: 'Pendências',
          tabBarBadge: attention > 0 ? attention : undefined,
          tabBarBadgeStyle: { backgroundColor: p.highlight, color: '#FFFFFF', fontSize: 11 },
          tabBarIcon: tabIcon('checkbox-multiple-blank-outline', 'checkbox-multiple-blank'),
        }}
      />
      <Tabs.Screen name="mais" options={{ title: 'Mais', tabBarIcon: tabIcon('menu', 'menu') }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  plus: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
