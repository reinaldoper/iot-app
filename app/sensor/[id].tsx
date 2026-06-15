import { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, RefreshControl,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { BarChart } from 'react-native-gifted-charts';
import { sensorService, readingService, alertService } from '../../services/sensorService';
import { useAuthStore } from '../../store/authStore';
import { useWebSocket } from '../../hooks/useWebSocket';
import { Colors, Spacing, Radius, FontSize } from '../../constants/theme';
import { WsReading } from '../../types';

export default function SensorDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sensorId = Number(id);
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  const [liveValue, setLiveValue] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const { data: sensor } = useQuery({
    queryKey: ['sensor', sensorId],
    queryFn: () => sensorService.getById(sensorId),
  });

  const { data: readings, refetch: refetchReadings } = useQuery({
    queryKey: ['readings', sensorId],
    queryFn: () => readingService.getLastN(sensorId, 24),
    refetchInterval: 5000,
  });

  const { data: alerts } = useQuery({
    queryKey: ['alerts-sensor', sensorId],
    queryFn: () => alertService.listBySensor(sensorId),
  });

  // WebSocket — atualiza valor em tempo real
  useWebSocket({
    tenantId: user?.tenantId ?? 0,
    sensorId,
    enabled: !!user && !!sensorId,
    onReading: (reading: WsReading) => {
      setLiveValue(reading.value);
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetchReadings();
    setRefreshing(false);
  }, [refetchReadings]);

  const currentValue = liveValue ?? (readings?.[0]?.value ?? null);

  function getStatus() {
    if (currentValue == null || !sensor) return 'offline';
    if (sensor.thresholdMin != null && currentValue < sensor.thresholdMin) return 'alert';
    if (sensor.thresholdMax != null && currentValue > sensor.thresholdMax) return 'alert';
    return 'normal';
  }

  function getStats() {
    if (!readings || readings.length === 0) return null;
    const values = readings.map((r) => r.value);
    return {
      avg: values.reduce((a, b) => a + b, 0) / values.length,
      min: Math.min(...values),
      max: Math.max(...values),
    };
  }

  const stats = getStats();
  const status = getStatus();

  const chartData = readings
    ? [...readings].reverse().map((r) => ({
        value: r.value,
        frontColor:
          sensor?.thresholdMax != null && r.value > sensor.thresholdMax
            ? Colors.chart.barAlert
            : sensor?.thresholdMin != null && r.value < sensor.thresholdMin
            ? Colors.chart.barAlert
            : Colors.chart.bar,
      }))
    : [];

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.text.cyan} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>← voltar</Text>
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>{sensor?.name ?? '...'}</Text>
        <View style={[styles.statusDot, status === 'alert' ? styles.dotAlert : status === 'normal' ? styles.dotNormal : styles.dotOffline]} />
      </View>

      {/* Valor atual */}
      <View style={styles.valueCard}>
        <View>
          <Text style={styles.valueLabel}>valor atual {liveValue != null && '· ao vivo'}</Text>
          <View style={styles.valueRow}>
            <Text style={[styles.valueBig, status === 'alert' && { color: Colors.text.orange }]}>
              {currentValue != null ? currentValue.toFixed(1) : '--'}
            </Text>
            <Text style={styles.valueUnit}>{sensor?.unit}</Text>
          </View>
        </View>
        <View style={styles.thresholdBox}>
          <Text style={styles.thresholdLabel}>threshold</Text>
          <Text style={styles.thresholdValue}>
            {sensor?.thresholdMin ?? '--'} — {sensor?.thresholdMax ?? '--'}
          </Text>
          <Text style={styles.thresholdUnit}>{sensor?.unit}</Text>
        </View>
      </View>

      {/* Gráfico */}
      {chartData.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>últimas {chartData.length} leituras</Text>
          <BarChart
            data={chartData}
            barWidth={8}
            spacing={4}
            roundedTop
            hideRules
            hideYAxisText
            xAxisColor={Colors.chart.grid}
            yAxisColor="transparent"
            noOfSections={3}
            maxValue={
              stats ? Math.max(stats.max * 1.2, sensor?.thresholdMax ? sensor.thresholdMax * 1.2 : stats.max * 1.2) : undefined
            }
            width={280}
            height={120}
            backgroundColor="transparent"
          />
        </View>
      )}

      {/* Estatísticas */}
      {stats && (
        <View style={styles.statsCard}>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>média</Text>
            <Text style={styles.statValue}>{stats.avg.toFixed(1)} {sensor?.unit}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>mínimo</Text>
            <Text style={styles.statValue}>{stats.min.toFixed(1)} {sensor?.unit}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>máximo</Text>
            <Text style={styles.statValue}>{stats.max.toFixed(1)} {sensor?.unit}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>alertas recentes</Text>
            <Text style={[styles.statValue, { color: alerts && alerts.length > 0 ? Colors.text.orange : Colors.text.cyan }]}>
              {alerts?.length ?? 0}
            </Text>
          </View>
        </View>
      )}

      {/* Alertas recentes */}
      {alerts && alerts.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>alertas recentes</Text>
          {alerts.slice(0, 3).map((alert) => (
            <View key={alert.id} style={styles.alertRow}>
              <Text style={styles.alertMsg} numberOfLines={2}>{alert.message}</Text>
              <Text style={styles.alertTime}>
                {new Date(alert.createdAt).toLocaleString('pt-BR')}
              </Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background.primary },
  header: { flexDirection: 'row', alignItems: 'center', padding: Spacing.lg, paddingTop: 56, gap: Spacing.sm },
  back: { fontSize: FontSize.sm, color: Colors.text.cyan },
  title: { flex: 1, fontSize: FontSize.lg, fontWeight: '600', color: Colors.text.primary },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  dotNormal: { backgroundColor: Colors.status.normal },
  dotAlert: { backgroundColor: Colors.status.alert },
  dotOffline: { backgroundColor: Colors.text.secondary },
  valueCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', margin: Spacing.lg, backgroundColor: Colors.background.card, borderWidth: 0.5, borderColor: Colors.border.primary, borderRadius: Radius.md, padding: Spacing.lg },
  valueLabel: { fontSize: FontSize.xs, color: Colors.text.secondary, marginBottom: 4 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.xs },
  valueBig: { fontSize: 40, fontWeight: '600', color: Colors.text.cyan },
  valueUnit: { fontSize: FontSize.lg, color: Colors.text.secondary },
  thresholdBox: { alignItems: 'flex-end' },
  thresholdLabel: { fontSize: FontSize.xs, color: Colors.text.secondary, marginBottom: 2 },
  thresholdValue: { fontSize: FontSize.sm, color: Colors.text.primary },
  thresholdUnit: { fontSize: FontSize.xs, color: Colors.text.secondary },
  card: { marginHorizontal: Spacing.lg, marginBottom: Spacing.sm, backgroundColor: Colors.background.card, borderWidth: 0.5, borderColor: Colors.border.primary, borderRadius: Radius.md, padding: Spacing.md },
  cardTitle: { fontSize: FontSize.xs, color: Colors.text.secondary, marginBottom: Spacing.sm },
  statsCard: { marginHorizontal: Spacing.lg, marginBottom: Spacing.sm, backgroundColor: Colors.background.card, borderWidth: 0.5, borderColor: Colors.border.primary, borderRadius: Radius.md, padding: Spacing.md },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Spacing.sm },
  statLabel: { fontSize: FontSize.sm, color: Colors.text.secondary },
  statValue: { fontSize: FontSize.sm, color: Colors.text.cyan, fontWeight: '500' },
  divider: { height: 0.5, backgroundColor: Colors.border.primary },
  section: { margin: Spacing.lg },
  sectionTitle: { fontSize: FontSize.xs, color: Colors.text.secondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: Spacing.sm },
  alertRow: { backgroundColor: Colors.background.alert, borderLeftWidth: 2, borderLeftColor: Colors.text.orange, borderRadius: Radius.sm, padding: Spacing.sm, marginBottom: Spacing.xs },
  alertMsg: { fontSize: FontSize.sm, color: Colors.text.secondary },
  alertTime: { fontSize: FontSize.xs, color: Colors.text.secondary, marginTop: 2 },
});