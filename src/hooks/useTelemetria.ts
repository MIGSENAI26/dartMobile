import { useState, useEffect, useCallback } from 'react';

export interface Telemetria {
  id: number;
  temperatura: number;
  umidade: number;
  ph: number;
  nitrogenio: number;
  fosforo: number;
  potassio: number;
  valvulaAtiva: boolean;
  dataHoraRegistro: string;
}

const API_BASE_URL = 'http://darttelemetria.somee.com/api/telemetria';

export function useTelemetria(intervaloMs: number = 15000) {
  const [atual, setAtual] = useState<Telemetria | null>(null);
  const [historico, setHistorico] = useState<Telemetria[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTelemetria = useCallback(async () => {
    setError(null);
    try {
      // Busca a leitura mais recente e o histórico em paralelo
      const [resAtual, resHist] = await Promise.all([
        fetch(`${API_BASE_URL}/atual`, { headers: { Accept: 'application/json' } }),
        fetch(API_BASE_URL, { headers: { Accept: 'application/json' } }),
      ]);

      if (!resAtual.ok) {
        throw new Error(`Erro ao buscar leitura atual (${resAtual.status})`);
      }

      const dadosAtual: Telemetria = await resAtual.json();
      setAtual(dadosAtual);

      if (resHist.ok) {
        const dadosHist: Telemetria[] = await resHist.json();
        setHistorico(dadosHist);
      }
    } catch (err: any) {
      setError(err.message || 'Falha ao conectar com a API DART.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTelemetria();

    if (intervaloMs > 0) {
      const timer = setInterval(fetchTelemetria, intervaloMs);
      return () => clearInterval(timer);
    }
  }, [fetchTelemetria, intervaloMs]);

  return {
    atual,
    historico,
    loading,
    error,
    recarregar: fetchTelemetria,
  };
}