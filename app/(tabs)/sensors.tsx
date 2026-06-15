import { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Modal, TextInput, ScrollView, Alert, ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { sensorService } from '../../services/sensorService';
import { Colors, Spacing, Radius, FontSize } from '../../constants/theme';
import { Sensor, SensorType, CreateSensorRequest, SensorCreated } from '../../types';

const SENSOR_TYPES: { value: SensorType; label: string; unit: string }[] = [
  { value: 'TEMPERATURE', label: 'Temperatura', unit: '°C' },
  { value: 'HUMIDITY', label: 'Umidade', unit: '%' },
  { value: 'PRESSURE', label: 'Pressão', unit: 'bar' },
  { value: 'FLOW', label: 'Vazão', unit: 'm³/h' },
  { value: 'VOLTAGE', label: 'Tensão', unit: 'V' },
  { value: 'CURRENT', label: 'Corrente', unit: 'A' },
  { value: 'CO2', label: 'CO₂', unit: 'ppm' },
  { value: 'GENERIC', label: 'Genérico', unit: '' },
];

export default function SensorsScreen() {
  const qc = useQueryClient();
  const router = useRouter();
  const [showCreate, setShowCreate] = useState(false);
  const [createdSensor, setCreatedSensor] = useState<SensorCreated | null>(null);
  const [refreshing, setRefreshing] = useState(false);

 
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [type, setType] = useState<SensorType>('TEMPERATURE');
  const [unit, setUnit] = useState('°C');
  const [thresholdMin, setThresholdMin] = useState('');
  const [thresholdMax, setThresholdMax] = useState('');

  const { data: sensors, refetch } = useQuery({
    queryKey: ['sensors'],
    queryFn: sensorService.list,
  });

  const createMutation = useMutation({
    mutationFn: sensorService.create,
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['sensors'] });
      setShowCreate(false);
      setCreatedSensor(data);
      resetForm();
    },
    onError: (e: any) => {
      Alert.alert('Erro', e.response?.data?.message || 'Erro ao criar sensor.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: sensorService.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sensors'] }),
  });

  function resetForm() {
    setName(''); setLocation(''); setType('TEMPERATURE');
    setUnit('°C'); setThresholdMin(''); setThresholdMax('');
  }

  function handleCreate() {
    if (!name || !location || !unit) {
      Alert.alert('Atenção', 'Preencha nome, localização e unidade.');
      return;
    }
    const request: CreateSensorRequest = {
      name: name.trim(),
      location: location.trim(),
      type,
      unit: unit.trim(),
      thresholdMin: thresholdMin ? parseFloat(thresholdMin) : undefined,
      thresholdMax: thresholdMax ? parseFloat(thresholdMax) : undefined,
    };
    createMutation.mutate(request);
  }

  function confirmDelete(sensor: Sensor) {
    Alert.alert(
      'Remover sensor',
      `Deseja remover "${sensor.name}"? O histórico será preservado.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Remover', style: 'destructive', onPress: () => deleteMutation.mutate(sensor.id) },
      ]
    );
  }

  async function onRefresh() {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }

  function renderSensor({ item }: { item: Sensor }) {
    return (
      <TouchableOpacity
        style={styles.sensorRow}
        onPress={() => router.push(`/sensor/${item.id}`)}
      >
        <View style={styles.sensorInfo}>
          <Text style={styles.sensorName}>{item.name}</Text>
          <Text style={styles.sensorMeta}>{item.type} · {item.unit} · {item.location}</Text>
          <Text style={styles.sensorKey}>{item.apiKeyPrefix}</Text>
        </View>
        <TouchableOpacity onPress={() => confirmDelete(item)} style={styles.deleteBtn}>
          <Text style={styles.deleteText}>remover</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Sensores</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowCreate(true)}>
          <Text style={styles.addBtnText}>+ novo</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={sensors}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderSensor}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.text.cyan} />}
        ListEmptyComponent={
          <Text style={styles.empty}>nenhum sensor cadastrado</Text>
        }
      />

      
      <Modal visible={showCreate} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Novo sensor</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Nome</Text>
              <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Temperatura Estufa 1" placeholderTextColor={Colors.text.muted} />

              <Text style={styles.label}>Localização</Text>
              <TextInput style={styles.input} value={location} onChangeText={setLocation} placeholder="Estufa Principal" placeholderTextColor={Colors.text.muted} />

              <Text style={styles.label}>Tipo</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.md }}>
                {SENSOR_TYPES.map((t) => (
                  <TouchableOpacity
                    key={t.value}
                    style={[styles.typeChip, type === t.value && styles.typeChipActive]}
                    onPress={() => { setType(t.value); setUnit(t.unit); }}
                  >
                    <Text style={[styles.typeChipText, type === t.value && styles.typeChipTextActive]}>
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.label}>Unidade</Text>
              <TextInput style={styles.input} value={unit} onChangeText={setUnit} placeholder="°C" placeholderTextColor={Colors.text.muted} />

              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Threshold mínimo</Text>
                  <TextInput style={styles.input} value={thresholdMin} onChangeText={setThresholdMin} placeholder="opcional" placeholderTextColor={Colors.text.muted} keyboardType="numeric" />
                </View>
                <View style={{ width: Spacing.sm }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Threshold máximo</Text>
                  <TextInput style={styles.input} value={thresholdMax} onChangeText={setThresholdMax} placeholder="opcional" placeholderTextColor={Colors.text.muted} keyboardType="numeric" />
                </View>
              </View>

              <TouchableOpacity style={styles.btnPrimary} onPress={handleCreate} disabled={createMutation.isPending}>
                {createMutation.isPending
                  ? <ActivityIndicator color={Colors.background.primary} />
                  : <Text style={styles.btnPrimaryText}>Criar sensor</Text>
                }
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnCancel} onPress={() => { setShowCreate(false); resetForm(); }}>
                <Text style={styles.btnCancelText}>Cancelar</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      
      {createdSensor && (
        <Modal visible animationType="fade" transparent>
          <View style={styles.modalOverlay}>
            <View style={styles.modal}>
              <Text style={styles.modalTitle}>Sensor criado!</Text>
              <Text style={styles.apiKeyWarning}>
                Guarde esta API Key. Ela não será exibida novamente.
              </Text>
              <View style={styles.apiKeyBox}>
                <Text style={styles.apiKeyText} selectable>{createdSensor.apiKey}</Text>
              </View>
              <TouchableOpacity
                style={styles.btnPrimary}
                onPress={async () => {
                  await Clipboard.setStringAsync(createdSensor.apiKey);
                  Alert.alert('Copiado!', 'API Key copiada para a área de transferência.');
                }}
              >
                <Text style={styles.btnPrimaryText}>Copiar API Key</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.btnCancel}
                onPress={() => setCreatedSensor(null)}
              >
                <Text style={styles.btnCancelText}>Já salvei, fechar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background.primary },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.lg, paddingTop: 56 },
  title: { fontSize: FontSize.xl, fontWeight: '600', color: Colors.text.primary },
  addBtn: { backgroundColor: Colors.background.secondary, borderWidth: 0.5, borderColor: Colors.border.cyan, borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs },
  addBtnText: { color: Colors.text.cyan, fontSize: FontSize.sm, fontWeight: '500' },
  list: { padding: Spacing.lg, gap: Spacing.sm },
  sensorRow: { backgroundColor: Colors.background.card, borderWidth: 0.5, borderColor: Colors.border.primary, borderRadius: Radius.md, padding: Spacing.md, flexDirection: 'row', alignItems: 'center' },
  sensorInfo: { flex: 1 },
  sensorName: { fontSize: FontSize.md, color: Colors.text.primary, fontWeight: '500' },
  sensorMeta: { fontSize: FontSize.xs, color: Colors.text.secondary, marginTop: 2 },
  sensorKey: { fontSize: FontSize.xs, color: Colors.text.cyan, marginTop: 4, fontFamily: 'monospace' },
  deleteBtn: { paddingLeft: Spacing.md },
  deleteText: { fontSize: FontSize.xs, color: Colors.status.alert },
  empty: { textAlign: 'center', color: Colors.text.secondary, marginTop: 60 },
  modalOverlay: { flex: 1, backgroundColor: '#000000AA', justifyContent: 'flex-end' },
  modal: { backgroundColor: Colors.background.secondary, borderTopLeftRadius: Radius.lg, borderTopRightRadius: Radius.lg, padding: Spacing.xl, maxHeight: '90%' },
  modalTitle: { fontSize: FontSize.lg, fontWeight: '600', color: Colors.text.primary, marginBottom: Spacing.lg },
  label: { fontSize: FontSize.sm, color: Colors.text.secondary, marginBottom: Spacing.xs, marginTop: Spacing.sm },
  input: { backgroundColor: Colors.background.input, borderWidth: 0.5, borderColor: Colors.border.primary, borderRadius: Radius.sm, padding: Spacing.md, color: Colors.text.primary, fontSize: FontSize.md },
  row: { flexDirection: 'row' },
  typeChip: { backgroundColor: Colors.background.primary, borderWidth: 0.5, borderColor: Colors.border.primary, borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, marginRight: Spacing.xs },
  typeChipActive: { backgroundColor: '#051A2A', borderColor: Colors.border.cyan },
  typeChipText: { fontSize: FontSize.xs, color: Colors.text.secondary },
  typeChipTextActive: { color: Colors.text.cyan },
  btnPrimary: { backgroundColor: Colors.text.cyan, borderRadius: Radius.sm, padding: Spacing.md, alignItems: 'center', marginTop: Spacing.lg },
  btnPrimaryText: { color: Colors.background.primary, fontWeight: '600', fontSize: FontSize.md },
  btnCancel: { borderWidth: 0.5, borderColor: Colors.border.primary, borderRadius: Radius.sm, padding: Spacing.md, alignItems: 'center', marginTop: Spacing.sm },
  btnCancelText: { color: Colors.text.secondary, fontSize: FontSize.md },
  apiKeyWarning: { fontSize: FontSize.sm, color: Colors.text.orange, marginBottom: Spacing.md, lineHeight: 20 },
  apiKeyBox: { backgroundColor: '#051A2A', borderWidth: 0.5, borderColor: Colors.border.cyan, borderRadius: Radius.sm, padding: Spacing.md, marginBottom: Spacing.sm },
  apiKeyText: { fontSize: FontSize.xs, color: Colors.text.cyan, fontFamily: 'monospace', lineHeight: 18 },
});