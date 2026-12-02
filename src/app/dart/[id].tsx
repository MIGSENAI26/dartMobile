import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { buscarDartPorIdUsuario, excluirDartUsuario, DartDevice } from '../../utils/dartStorage';
import { useTelemetria } from '../../hooks/useTelemetria';

export default function DartDetalhes() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [dart, setDart] = useState<DartDevice | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Busca os dados reais da API a cada 15 segundos
  const { atual, loading, error, recarregar } = useTelemetria(15000);

  useEffect(() => {
    async function buscarDart() {
      try {
        if (!id) return;
        const encontrado = await buscarDartPorIdUsuario(id);
        if (encontrado) setDart(encontrado);
      } catch (err) {
        console.log('Erro ao buscar detalhes do DART:', err);
      }
    }
    buscarDart();
  }, [id]);

  const onRefresh = async () => {
    setRefreshing(true);
    await recarregar();
    setRefreshing(false);
  };

  function formatarData(isoString?: string) {
    if (!isoString) return 'Aguardando leitura...';
    const data = new Date(isoString);
    return data.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  async function executarExclusao() {
    try {
      if (!id) return;
      await excluirDartUsuario(id);
      router.back();
    } catch (err) {
      console.log('Erro ao excluir DART:', err);
      if (Platform.OS !== 'web') {
        Alert.alert('Erro', 'Não foi possível excluir este dispositivo.');
      }
    }
  }

  function handleExcluirDart() {
    if (Platform.OS === 'web') {
      executarExclusao();
      return;
    }

    Alert.alert(
      'Excluir DART',
      `Tem certeza que deseja excluir "${dart?.nome || 'este DART'}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: executarExclusao,
        },
      ]
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#77af6f" />
          <Text style={styles.backText}>Voltar</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.deleteTopButton}
          onPress={handleExcluirDart}
          activeOpacity={0.75}
        >
          <Ionicons name="trash-outline" size={20} color="#d93838" />
          <Text style={styles.deleteTopText}>Excluir</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#77af6f']} />
        }
      >
        <Text style={styles.title}>{dart ? dart.nome : 'Carregando...'}</Text>
        {dart?.codigoSensor && (
          <Text style={styles.subtitle}>Código: {dart.codigoSensor}</Text>
        )}
        {dart?.local ? (
          <Text style={styles.subtitle}>Local: {dart.local}</Text>
        ) : null}

        {/* Status da Válvula Solenoide */}
        <View
          style={[
            styles.valvulaBox,
            atual?.valvulaAtiva ? styles.valvulaAtivaBox : styles.valvulaInativaBox,
          ]}
        >
          <View style={styles.valvulaInfo}>
            <Ionicons
              name={atual?.valvulaAtiva ? 'water' : 'water-outline'}
              size={22}
              color={atual?.valvulaAtiva ? '#77af6f' : '#9E9E9E'}
            />
            <View>
              <Text style={styles.valvulaLabel}>Válvula Solenoide</Text>
              <Text style={styles.valvulaStatus}>
                {atual ? (atual.valvulaAtiva ? 'ABERTA (Irrigando)' : 'FECHADA') : 'Consultando...'}
              </Text>
            </View>
          </View>
        </View>

        {/* Aviso de erro de conexão (caso a rede caia) */}
        {error && (
          <View style={styles.errorBox}>
            <Ionicons name="warning-outline" size={18} color="#d93838" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Parâmetros dos Sensores</Text>
          {loading && !atual && <ActivityIndicator size="small" color="#77af6f" />}
        </View>

        {atual?.dataHoraRegistro && (
          <Text style={styles.timestampText}>
            Atualizado em: {formatarData(atual.dataHoraRegistro)}
          </Text>
        )}

        {/* Grid de cards dos sensores conectados à API */}
        <View style={styles.grid}>
          <View style={styles.sensorCard}>
            <Ionicons name="water-outline" size={28} color="#77af6f" />
            <Text style={styles.sensorLabel}>Umidade</Text>
            <Text style={styles.sensorValue}>
              {atual ? `${atual.umidade.toFixed(1)}%` : '--'}
            </Text>
          </View>

          <View style={styles.sensorCard}>
            <Ionicons name="thermometer-outline" size={28} color="#77af6f" />
            <Text style={styles.sensorLabel}>Temperatura</Text>
            <Text style={styles.sensorValue}>
              {atual ? `${atual.temperatura.toFixed(1)} °C` : '--'}
            </Text>
          </View>

          <View style={styles.sensorCard}>
            <Ionicons name="flask-outline" size={28} color="#77af6f" />
            <Text style={styles.sensorLabel}>pH do Solo</Text>
            <Text style={styles.sensorValue}>
              {atual ? atual.ph.toFixed(1) : '--'}
            </Text>
          </View>

          <View style={styles.sensorCard}>
            <Ionicons name="leaf-outline" size={28} color="#77af6f" />
            <Text style={styles.sensorLabel}>Nitrogênio</Text>
            <Text style={styles.sensorValue}>
              {atual ? `${atual.nitrogenio} mg/kg` : '--'}
            </Text>
          </View>

          <View style={styles.sensorCard}>
            <Ionicons name="flash-outline" size={28} color="#77af6f" />
            <Text style={styles.sensorLabel}>Fósforo</Text>
            <Text style={styles.sensorValue}>
              {atual ? `${atual.fosforo} mg/kg` : '--'}
            </Text>
          </View>

          <View style={styles.sensorCard}>
            <Ionicons name="shield-checkmark-outline" size={28} color="#77af6f" />
            <Text style={styles.sensorLabel}>Potássio</Text>
            <Text style={styles.sensorValue}>
              {atual ? `${atual.potassio} mg/kg` : '--'}
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: 'white',
    paddingTop: 50,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backText: {
    color: 'black',
    fontSize: 16,
  },
  deleteTopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d93838',
    backgroundColor: '#fff5f5',
  },
  deleteTopText: {
    color: '#d93838',
    fontSize: 14,
    fontWeight: 'bold',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    color: 'black',
    fontSize: 26,
    fontWeight: 'bold',
  },
  subtitle: {
    color: '#636161',
    fontSize: 14,
    marginTop: 4,
  },
  valvulaBox: {
    marginTop: 18,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#1E1E1E',
    borderWidth: 1,
  },
  valvulaAtivaBox: {
    borderColor: '#77af6f',
  },
  valvulaInativaBox: {
    borderColor: '#2E2E2E',
  },
  valvulaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  valvulaLabel: {
    color: '#CCCCCC',
    fontSize: 12,
  },
  valvulaStatus: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 2,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff5f5',
    borderWidth: 1,
    borderColor: '#d93838',
    borderRadius: 8,
    padding: 10,
    marginTop: 14,
  },
  errorText: {
    color: '#d93838',
    fontSize: 13,
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  sectionTitle: {
    color: 'black',
    fontSize: 18,
    fontWeight: 'bold',
  },
  timestampText: {
    color: '#636161',
    fontSize: 12,
    marginTop: 4,
    marginBottom: 14,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  sensorCard: {
    width: '48%',
    backgroundColor: '#1E1E1E',
    borderWidth: 1,
    borderColor: '#2E2E2E',
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  sensorLabel: {
    color: '#CCCCCC',
    fontSize: 13,
  },
  sensorValue: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
  },
});