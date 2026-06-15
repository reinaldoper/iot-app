import { api } from './api';
import {
  Sensor,
  SensorCreated,
  SensorReading,
  Alert,
  PlanSummary,
  CreateSensorRequest,
  SubscriptionResponse,
  PlanType,
} from '../types';

export const sensorService = {
  async list(): Promise<Sensor[]> {
    const { data } = await api.get<Sensor[]>('/api/sensors');
    return data;
  },

  async getById(id: number): Promise<Sensor> {
    const { data } = await api.get<Sensor>(`/api/sensors/${id}`);
    return data;
  },

  async create(request: CreateSensorRequest): Promise<SensorCreated> {
    const { data } = await api.post<SensorCreated>('/api/sensors', request);
    return data;
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/api/sensors/${id}`);
  },

  async regenerateKey(id: number): Promise<void> {
    await api.post(`/api/sensors/${id}/regenerate-key`);
  },
};

export const readingService = {
  async getLatest(): Promise<SensorReading[]> {
    const { data } = await api.get<SensorReading[]>('/api/readings/latest-readings');
    return data;
  },

  async getLastN(sensorId: number, limit = 30): Promise<SensorReading[]> {
    const { data } = await api.get<SensorReading[]>(
      `/api/readings/${sensorId}/readings/last?limit=${limit}`
    );
    return data;
  },

  async getByPeriod(sensorId: number, from: string, to: string): Promise<SensorReading[]> {
    const { data } = await api.get<SensorReading[]>(
      `/api/readings/${sensorId}/readings?from=${from}&to=${to}`
    );
    return data;
  },
};

export const alertService = {
  async listRecent(): Promise<Alert[]> {
    const { data } = await api.get<Alert[]>('/api/alerts');
    return data;
  },

  async listUnacknowledged(): Promise<Alert[]> {
    const { data } = await api.get<Alert[]>('/api/alerts/unacknowledged');
    return data;
  },

  async acknowledgeAll(): Promise<void> {
    await api.patch('/api/alerts/acknowledge-all');
  },

  async listBySensor(sensorId: number): Promise<Alert[]> {
    const { data } = await api.get<Alert[]>(`/api/alerts/sensor/${sensorId}`);
    return data;
  },

  async acknowledge(alertId: number): Promise<void> {
    await api.patch(`/api/alerts/${alertId}/acknowledge`);
  },
};

export const planService = {
  async getSummary(): Promise<PlanSummary> {
    const { data } = await api.get<PlanSummary>('/api/plan');
    return data;
  },

  async subscribe(plan: PlanType): Promise<SubscriptionResponse> {
    const { data } = await api.post<SubscriptionResponse>(
      `/api/subscriptions?plan=${plan}`
    );
    return data;
  },

  async cancel(): Promise<void> {
    await api.delete('/api/subscriptions');
  },
};