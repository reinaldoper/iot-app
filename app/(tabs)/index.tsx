import { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  RefreshControl, TouchableOpacity,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { readingService, alertService , sensorService } from '../../services/sensorService';
import { useAuthStore } from '../../store/authStore';
import { useWebSocket } from '../../hooks/useWebSocket';
import { Colors, Spacing, Radius, FontSize } from '../../constants/theme';
import { Sensor, SensorReading, WsAlert } from '../../types';

export default function DashboardScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [liveAlerts, setLiveAlerts] = useState<WsAlert[]>([]);

  const { data: sensors, refetch: refetchSensors } = useQuery({
    queryKey: ['sensors'],
    queryFn: sensorService.list,
  });

  const { data: latestReadings, refetch: refetchReadings } = useQuery({
    queryKey: ['latest-readings'],
    queryFn: readingService.getLatest,
    refetchInterval: 5000,
  });

  const { data: unacknowledged } = useQuery({
    queryKey: ['alerts-unread'],
    queryFn: alertService.listUnacknowledged,
  });

  const [refreshing, setRefreshing] = useState(false);

  
  useWebSocket({
    tenantId: user?.tenantId ?? 0,
    enabled: !!user,
    onAlert: (alert) => {
      setLiveAlerts((prev) => [alert, ...prev].slice(0, 5));
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchSensors(), refetchReadings()]);
    setRefreshing(false);
  }, [refetchSensors, refetchReadings]);

  function getReadingForSensor(sensorId: number): SensorReading | undefined {
    return latestReadings?.find((r) => r.sensorId === sensorId);
  }

  function getSensorStatus(sensor: Sensor, reading?: SensorReading) {
    if (!reading) return 'offline';
    const v = reading.value;
    if (sensor.thresholdMin != null && v < sensor.thresholdMin) return 'alert';
    if (sensor.thresholdMax != null && v > sensor.thresholdMax) return 'alert';
    return 'normal';
  }

  const alertCount = (unacknowledged?.length ?? 0) + liveAlerts.length;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.text.cyan} />}
    >
      
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Olá, {user?.name?.split(' ')[0]}</Text>
          <Text style={styles.subtitle}>
            {sensors?.length ?? 0} sensor{sensors?.length !== 1 ? 'es' : ''} monitorados
          </Text>
        </View>
        {alertCount > 0 && (
          <TouchableOpacity
            style={styles.alertBadge}
            onPress={() => router.push('/(tabs)/alerts')}
          >
            <Text style={styles.alertBadgeText}>{alertCount} alerta{alertCount !== 1 ? 's' : ''}</Text>
          </TouchableOpacity>
        )}
      </View>

      
      {liveAlerts.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>tempo real</Text>
          {liveAlerts.map((alert, i) => (
            <View key={i} style={styles.liveAlert}>
              <Text style={styles.liveAlertSensor}>{alert.sensorName}</Text>
              <Text style={styles.liveAlertMsg} numberOfLines={1}>{alert.message}</Text>
            </View>
          ))}
        </View>
      )}

      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>sensores</Text>
        <View style={styles.grid}>
          {sensors?.map((sensor) => {
            const reading = getReadingForSensor(sensor.id);
            const status = getSensorStatus(sensor, reading);
            return (
              <TouchableOpacity
                key={sensor.id}
                style={styles.sensorCard}
                onPress={() => router.push(`/sensor/${sensor.id}`)}
              >
                <View style={styles.sensorCardHeader}>
                  <Text style={styles.sensorName} numberOfLines={1}>{sensor.name}</Text>
                  <View style={[styles.statusDot, status === 'alert' ? styles.dotAlert : status === 'normal' ? styles.dotNormal : styles.dotOffline]} />
                </View>
                <Text style={[styles.sensorValue, status === 'alert' && { color: Colors.text.orange }]}>
                  {reading ? reading.value.toFixed(1) : '--'}
                </Text>
                <Text style={styles.sensorUnit}>{sensor.unit}</Text>
                <Text style={styles.sensorLocation} numberOfLines={1}>{sensor.location}</Text>
              </TouchableOpacity>
            );
          })}
          {(!sensors || sensors.length === 0) && (
            <TouchableOpacity
              style={styles.addCard}
              onPress={() => router.push('/(tabs)/sensors')}
            >
              <Text style={styles.addCardIcon}>+</Text>
              <Text style={styles.addCardText}>adicionar sensor</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background.primary },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.lg,
    paddingTop: 56,
  },
  greeting: { fontSize: FontSize.xl, fontWeight: '600', color: Colors.text.primary },
  subtitle: { fontSize: FontSize.sm, color: Colors.text.secondary, marginTop: 2 },
  alertBadge: {
    backgroundColor: '#3D1500',
    borderWidth: 0.5,
    borderColor: Colors.text.orange,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  alertBadgeText: { color: Colors.text.orange, fontSize: FontSize.xs, fontWeight: '500' },
  section: { paddingHorizontal: Spacing.lg, marginBottom: Spacing.lg },
  sectionTitle: { fontSize: FontSize.xs, color: Colors.text.secondary, marginBottom: Spacing.sm, textTransform: 'uppercase', letterSpacing: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  sensorCard: {
    backgroundColor: Colors.background.card,
    borderWidth: 0.5,
    borderColor: Colors.border.primary,
    borderRadius: Radius.md,
    padding: Spacing.md,
    width: '48%',
  },
  sensorCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  sensorName: { fontSize: FontSize.sm, color: Colors.text.primary, flex: 1 },
  statusDot: { width: 7, height: 7, borderRadius: 4, marginLeft: 4 },
  dotNormal: { backgroundColor: Colors.status.normal },
  dotAlert: { backgroundColor: Colors.status.alert },
  dotOffline: { backgroundColor: Colors.text.secondary },
  sensorValue: { fontSize: 26, fontWeight: '600', color: Colors.text.cyan },
  sensorUnit: { fontSize: FontSize.xs, color: Colors.text.secondary, marginTop: 1 },
  sensorLocation: { fontSize: FontSize.xs, color: Colors.text.secondary, marginTop: Spacing.sm },
  addCard: {
    backgroundColor: Colors.background.card,
    borderWidth: 0.5,
    borderColor: Colors.border.primary,
    borderRadius: Radius.md,
    padding: Spacing.md,
    width: '48%',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 100,
  },
  addCardIcon: { fontSize: 28, color: Colors.text.cyan },
  addCardText: { fontSize: FontSize.xs, color: Colors.text.secondary, marginTop: 4 },
  liveAlert: {
    backgroundColor: Colors.background.alert,
    borderLeftWidth: 2,
    borderLeftColor: Colors.text.orange,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  liveAlertSensor: { fontSize: FontSize.sm, color: Colors.text.primary, fontWeight: '500' },
  liveAlertMsg: { fontSize: FontSize.xs, color: Colors.text.secondary, marginTop: 2 },
});