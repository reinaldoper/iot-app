import { useEffect, useRef, useCallback } from 'react';
import { Client, IMessage, StompConfig } from '@stomp/stompjs';
import { WS_URL } from '../services/api';
import { WsReading, WsAlert } from '../types';

interface UseWebSocketOptions {
  tenantId: number;
  sensorId?: number;
  onReading?: (reading: WsReading) => void;
  onAlert?: (alert: WsAlert) => void;
  enabled?: boolean;
}

export function useWebSocket({
  tenantId,
  sensorId,
  onReading,
  onAlert,
  enabled = true,
}: UseWebSocketOptions) {
  const clientRef = useRef<Client | null>(null);

  const connect = useCallback(() => {
    if (!enabled || !tenantId) return;

    const config: StompConfig = {
      brokerURL: WS_URL,
      webSocketFactory: () => new WebSocket(WS_URL),
      reconnectDelay: 2000,
      onConnect: () => {
        if (onAlert) {
          client.subscribe(
            `/topic/tenant/${tenantId}/alerts`,
            (message: IMessage) => {
              try {
                const alert: WsAlert = JSON.parse(message.body);
                onAlert(alert);
              } catch (e) {}
            }
          );
        }

        if (onReading && sensorId) {
          client.subscribe(
            `/topic/tenant/${tenantId}/sensor/${sensorId}/readings`,
            (message: IMessage) => {
              try {
                const reading: WsReading = JSON.parse(message.body);
                onReading(reading);
              } catch (e) {}
            }
          );
        }
      },
      onDisconnect: () => {
        console.log('WebSocket desconectado');
      },
      onStompError: (frame) => {
        console.error('STOMP erro:', frame);
      },
    };

    const client = new Client(config);
    client.activate();
    clientRef.current = client;
  }, [tenantId, sensorId, onReading, onAlert, enabled]);

  useEffect(() => {
    connect();
    return () => {
      clientRef.current?.deactivate();
    };
  }, [connect]);

  return {
    disconnect: () => clientRef.current?.deactivate(),
  };
}