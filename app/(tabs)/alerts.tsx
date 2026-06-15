import { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, RefreshControl,
  Alert,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { alertService } from '../../services/sensorService';
import { Colors, Spacing, Radius, FontSize } from '../../constants/theme';
import { Alert as AlertType, AlertSeverity } from '../../types';

function severityColor(severity: AlertSeverity) {
  switch (severity) {
    case 'CRITICAL': return Colors.status.critical;
    case 'WARNING': return Colors.status.alert;
    case 'INFO': return Colors.status.info;
  }
}

function alertTypeLabel(type: string) {
  const map: Record<string, string> = {
    THRESHOLD_MAX: 'máximo',
    THRESHOLD_MIN: 'mínimo',
    ANOMALY: 'anomalia',
    TREND_UP: 'tendência alta',
    TREND_DOWN: 'tendência baixa',
    SPIKE: 'spike',
  };
  return map[type] ?? type.toLowerCase();
}

export default function AlertsScreen() {
  const qc = useQueryClient();

  const { data: alerts, refetch } = useQuery({
    queryKey: ['alerts'],
    queryFn: alertService.listRecent,
    refetchInterval: 3000,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  });

  const [refreshing, setRefreshing] = useState(false);


  const acknowledgeMutation = useMutation({
    mutationFn: alertService.acknowledge,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['alerts'] });
      qc.invalidateQueries({ queryKey: ['alerts-unread'] });
    },
  });

  const acknowledgeAllMutation = useMutation({
    mutationFn: alertService.acknowledgeAll,

    onMutate: async () => {
      await qc.cancelQueries({ queryKey: ['alerts'] });

      const previous = qc.getQueryData<AlertType[]>(['alerts']);

      qc.setQueryData(['alerts'], (old: AlertType[] = []) =>
        old.map(a => ({ ...a, isAcknowledged: true }))
      );

      return { previous };
    },

    onError: (_err, _vars, context) => {
      if (context?.previous) {
        qc.setQueryData(['alerts'], context.previous);
      }
    },

    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['alerts'] });
      qc.invalidateQueries({ queryKey: ['alerts-unread'] });
    },
  });

  async function onRefresh() {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }

  function formatTime(iso: string) {
    const d = new Date(iso);
    const diff = Date.now() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'agora';
    if (mins < 60) return `há ${mins} min`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `há ${hours}h`;
    return `há ${Math.floor(hours / 24)}d`;
  }

  function renderAlert({ item }: { item: AlertType }) {
    const color = severityColor(item.severity);
    return (
      <View style={[styles.alertRow, item.isAcknowledged && styles.alertRowRead, { borderLeftColor: color }]}>
        <View style={styles.alertHeader}>
          <Text style={[styles.alertSensor, item.isAcknowledged && styles.textMuted]}>
            {item.sensorName}
          </Text>
          <View style={[styles.alertTag, { backgroundColor: color + '22', borderColor: color + '55' }]}>
            <Text style={[styles.alertTagText, { color }]}>{alertTypeLabel(item.alertType)}</Text>
          </View>
        </View>
        <Text style={[styles.alertMsg, item.isAcknowledged && styles.textMuted]} numberOfLines={2}>
          {item.message}
        </Text>
        <View style={styles.alertFooter}>
          <Text style={styles.alertTime}>{formatTime(item.createdAt)}</Text>
          {!item.isAcknowledged && (
            <TouchableOpacity onPress={() => acknowledgeMutation.mutate(item.id)}>
              <Text style={styles.ackBtn}>marcar como lido</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Alertas</Text>
        {alerts && alerts.filter((a) => !a.isAcknowledged).length > 0 && (
          <>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {alerts.filter((a) => !a.isAcknowledged).length} novos
              </Text>
            </View>
            <TouchableOpacity
              style={styles.clearBtn}
              onPress={() => {
                Alert.alert(
                  'Limpar alertas',
                  'Deseja marcar todos os alertas como lidos?',
                  [
                    { text: 'Cancelar', style: 'cancel' },
                    { text: 'Limpar todos', onPress: () => acknowledgeAllMutation.mutate() }
                  ]
                );
              }}
            >
              <Text style={styles.clearBtnText}>
                {acknowledgeAllMutation.isPending ? 'limpando...' : 'limpar todos'}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      <FlatList
        data={alerts}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderAlert}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.text.cyan} />}
        ListEmptyComponent={
          <Text style={styles.empty}>
            Nenhum alerta registrado
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background.primary },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.lg,
    paddingTop: 56,
  },
  title: { fontSize: FontSize.xl, fontWeight: '600', color: Colors.text.primary },
  badge: {
    backgroundColor: '#3D1500',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  badgeText: { fontSize: FontSize.xs, color: Colors.text.orange, fontWeight: '500' },
  list: { padding: Spacing.lg, gap: Spacing.sm },
  alertRow: {
    backgroundColor: Colors.background.alert,
    borderLeftWidth: 2,
    borderRadius: Radius.sm,
    padding: Spacing.md,
  },
  alertRowRead: { opacity: 0.5 },
  alertHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  alertSensor: { fontSize: FontSize.md, color: Colors.text.primary, fontWeight: '500', flex: 1 },
  textMuted: { color: Colors.text.secondary },
  alertTag: {
    borderWidth: 0.5,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
  },
  clearBtn: {
    marginLeft: 'auto',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  clearBtnText: { fontSize: FontSize.xs, color: Colors.text.secondary },
  alertTagText: { fontSize: FontSize.xs, fontWeight: '500' },
  alertMsg: { fontSize: FontSize.sm, color: Colors.text.secondary, lineHeight: 18 },
  alertFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing.sm },
  alertTime: { fontSize: FontSize.xs, color: Colors.text.secondary },
  ackBtn: { fontSize: FontSize.xs, color: Colors.text.cyan },
  empty: { textAlign: 'center', color: Colors.text.secondary, marginTop: 60 },
});