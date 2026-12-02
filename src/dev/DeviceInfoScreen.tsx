import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { needsBrandGuide } from '../domain/brandGuide';
import { formatDeviceInfoLines } from '../native/devDeviceInfo';
import { getDeviceInfo } from '../native/deviceInfo';

/** DEV ONLY screen for card I8. English only: never shown to users. */
export default function DeviceInfoScreen() {
  const info = useMemo(() => getDeviceInfo(), []);
  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>I8 · Device info</Text>
        {formatDeviceInfoLines(info).map((line) => (
          <Text key={line} style={styles.line}>{line}</Text>
        ))}
        <Text style={styles.line}>{`Needs brand guide: ${needsBrandGuide(info.brand ?? '') ? 'YES' : 'NO'}`}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F7F5EF' },
  content: { padding: 20, gap: 8 },
  title: { fontSize: 20, fontWeight: '700', color: '#1E2430' },
  line: { fontSize: 16, color: '#1E2430' },
});