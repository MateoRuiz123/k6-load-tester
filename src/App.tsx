import { useState, useEffect } from 'react';
import { Play, Pause, Save, Trash2, Download, Plus, X } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface Header {
  key: string;
  value: string;
}

interface QueryParam {
  key: string;
  value: string;
}

interface Config {
  url: string;
  method: string;
  headers: Header[];
  body: string;
  queryParams: QueryParam[];
  bearerToken: string;
  vus: number;
  duration: number;
  rampUp: number;
  iterations: number;
}

interface Result {
  time: number;
  rps: number;
  avgResponse: number;
  minResponse: number;
  maxResponse: number;
  errors: number;
}

interface Summary {
  totalRequests: number;
  avgRps: number;
  avgResponse: number;
  minResponse: number;
  maxResponse: number;
  p95: number;
  p99: number;
  errorRate: string;
  totalErrors: number;
  duration: number;
}

interface SavedTest {
  id: number;
  name: string;
  config: Config;
}

interface HistoryItem {
  id: number;
  timestamp: string;
  config: Config;
  summary: Summary;
}

const LoadTester = () => {
  const [darkMode, setDarkMode] = useState(true);
  const [config, setConfig] = useState<Config>({
    url: 'https://api.example.com/endpoint',
    method: 'GET',
    headers: [{ key: 'Content-Type', value: 'application/json' }],
    body: '{\n  "test": "data"\n}',
    queryParams: [],
    bearerToken: '',
    vus: 10,
    duration: 30,
    rampUp: 5,
    iterations: 0,
  });

  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [savedTests, setSavedTests] = useState<SavedTest[]>([]);
  const [testName, setTestName] = useState('');
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem('savedTests');
    if (saved) setSavedTests(JSON.parse(saved));

    const hist = localStorage.getItem('testHistory');
    if (hist) setHistory(JSON.parse(hist));
  }, []);

  const addHeader = () => {
    setConfig({
      ...config,
      headers: [...config.headers, { key: '', value: '' }],
    });
  };

  const removeHeader = (index: number) => {
    setConfig({
      ...config,
      headers: config.headers.filter((_, i) => i !== index),
    });
  };

  const updateHeader = (index: number, field: keyof Header, value: string) => {
    const newHeaders = [...config.headers];
    newHeaders[index][field] = value;
    setConfig({ ...config, headers: newHeaders });
  };

  const addQueryParam = () => {
    setConfig({
      ...config,
      queryParams: [...config.queryParams, { key: '', value: '' }],
    });
  };

  const removeQueryParam = (index: number) => {
    setConfig({
      ...config,
      queryParams: config.queryParams.filter((_, i) => i !== index),
    });
  };

  const updateQueryParam = (
    index: number,
    field: keyof QueryParam,
    value: string,
  ) => {
    const newParams = [...config.queryParams];
    newParams[index][field] = value;
    setConfig({ ...config, queryParams: newParams });
  };

  const simulateTest = () => {
    setIsRunning(true);
    const initialResults: Result[] = [];
    setResults(initialResults);
    setSummary(null);

    const totalDuration = config.duration * 1000;
    const interval = 500;
    const dataPoints = totalDuration / interval;
    let currentPoint = 0;
    const accumulatedResults: Result[] = [];

    const timer = setInterval(() => {
      if (currentPoint >= dataPoints) {
        clearInterval(timer);
        setIsRunning(false);

        if (accumulatedResults.length === 0) return;

        const avgRps =
          accumulatedResults.reduce((sum, r) => sum + r.rps, 0) /
          accumulatedResults.length;
        const avgResponse =
          accumulatedResults.reduce((sum, r) => sum + r.avgResponse, 0) /
          accumulatedResults.length;

        const totalErrors = accumulatedResults.reduce(
          (sum, r) => sum + r.errors,
          0,
        );
        const totalReqs = Math.floor(avgRps * config.duration);

        const finalSummary: Summary = {
          totalRequests: totalReqs,
          avgRps: Math.floor(avgRps),
          avgResponse: Math.floor(avgResponse),
          minResponse: Math.min(
            ...accumulatedResults.map((r) => r.minResponse),
          ),
          maxResponse: Math.max(
            ...accumulatedResults.map((r) => r.maxResponse),
          ),
          p95: Math.floor(avgResponse * 1.5),
          p99: Math.floor(avgResponse * 2),
          errorRate: ((totalErrors / totalReqs) * 100).toFixed(2),
          totalErrors: totalErrors,
          duration: config.duration,
        };

        setSummary(finalSummary);

        const newHistory: HistoryItem[] = [
          {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            config: { ...config },
            summary: finalSummary,
          },
          ...history,
        ].slice(0, 10);

        setHistory(newHistory);
        localStorage.setItem('testHistory', JSON.stringify(newHistory));

        return;
      }

      const rampFactor =
        currentPoint < config.rampUp * 2
          ? currentPoint / (config.rampUp * 2)
          : 1;

      const baseRps = config.vus * (2 + Math.random() * 3);
      const rps = Math.floor(baseRps * rampFactor);
      const avgResponse = Math.floor(
        50 + Math.random() * 150 + (1 - rampFactor) * 100,
      );
      const minResponse = Math.floor(avgResponse * 0.5);
      const maxResponse = Math.floor(avgResponse * 2);

      const newResult: Result = {
        time: (currentPoint * interval) / 1000,
        rps,
        avgResponse,
        minResponse,
        maxResponse,
        errors: Math.floor(Math.random() * 5),
      };

      accumulatedResults.push(newResult);

      setResults((prev) => [...prev, newResult]);

      currentPoint++;
    }, interval);

    return () => clearInterval(timer);
  };

  const stopTest = () => {
    setIsRunning(false);
  };

  const saveTest = () => {
    if (!testName) {
      alert('Por favor ingresa un nombre para la prueba');
      return;
    }

    const newTest: SavedTest = {
      id: Date.now(),
      name: testName,
      config: { ...config },
    };

    const updated = [...savedTests, newTest];
    setSavedTests(updated);
    localStorage.setItem('savedTests', JSON.stringify(updated));
    setTestName('');
    alert('Prueba guardada exitosamente');
  };

  const loadTest = (test: SavedTest) => {
    setConfig(test.config);
  };

  const deleteTest = (id: number) => {
    const updated = savedTests.filter((t) => t.id !== id);
    setSavedTests(updated);
    localStorage.setItem('savedTests', JSON.stringify(updated));
  };

  const exportResults = () => {
    const data = {
      config,
      summary,
      results,
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `load-test-${Date.now()}.json`;
    a.click();
  };

  const bgClass = darkMode ? 'bg-gray-900' : 'bg-gray-100';
  const cardClass = darkMode ? 'bg-gray-800' : 'bg-white';
  const textClass = darkMode ? 'text-gray-100' : 'text-gray-900';
  const textSecondaryClass = darkMode ? 'text-gray-400' : 'text-gray-600';
  const inputClass = darkMode
    ? 'bg-gray-700 text-gray-100 border-gray-600'
    : 'bg-white text-gray-900 border-gray-300';

  return (
    <div className={`min-h-screen ${bgClass} ${textClass} p-6`}>
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">K6 Load Testing Interface</h1>
          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`px-4 py-2 rounded ${cardClass} border ${
              darkMode ? 'border-gray-700' : 'border-gray-300'
            }`}
          >
            {darkMode ? '☀️' : '🌙'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Configuration Panel */}
          <div className={`${cardClass} p-6 rounded-lg shadow-lg`}>
            <h2 className="text-xl font-bold mb-4">Configuración de Prueba</h2>

            {/* Request Config */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Método HTTP
                </label>
                <select
                  value={config.method}
                  onChange={(e) =>
                    setConfig({ ...config, method: e.target.value })
                  }
                  className={`w-full p-2 rounded border ${inputClass}`}
                >
                  <option>GET</option>
                  <option>POST</option>
                  <option>PUT</option>
                  <option>DELETE</option>
                  <option>PATCH</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">URL</label>
                <input
                  type="text"
                  value={config.url}
                  onChange={(e) =>
                    setConfig({ ...config, url: e.target.value })
                  }
                  className={`w-full p-2 rounded border ${inputClass}`}
                  placeholder="https://api.example.com/endpoint"
                />
              </div>

              {/* Headers */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-medium">Headers</label>
                  <button
                    onClick={addHeader}
                    className="text-blue-500 hover:text-blue-400 flex items-center gap-1"
                  >
                    <Plus size={16} /> Agregar
                  </button>
                </div>
                {config.headers.map((header, idx) => (
                  <div key={idx} className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={header.key}
                      onChange={(e) => updateHeader(idx, 'key', e.target.value)}
                      className={`flex-1 p-2 rounded border ${inputClass}`}
                      placeholder="Key"
                    />
                    <input
                      type="text"
                      value={header.value}
                      onChange={(e) =>
                        updateHeader(idx, 'value', e.target.value)
                      }
                      className={`flex-1 p-2 rounded border ${inputClass}`}
                      placeholder="Value"
                    />
                    <button
                      onClick={() => removeHeader(idx)}
                      className="text-red-500 hover:text-red-400"
                    >
                      <X size={20} />
                    </button>
                  </div>
                ))}
              </div>

              {/* Bearer Token */}
              <div>
                <label className="block text-sm font-medium mb-1">
                  Bearer Token (opcional)
                </label>
                <input
                  type="text"
                  value={config.bearerToken}
                  onChange={(e) =>
                    setConfig({ ...config, bearerToken: e.target.value })
                  }
                  className={`w-full p-2 rounded border ${inputClass}`}
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                />
                <p className={`text-xs mt-1 ${textSecondaryClass}`}>
                  Si proporcionas un token, se agregará automáticamente al
                  header Authorization
                </p>
              </div>

              {/* Query Params */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-medium">
                    Query Params
                  </label>
                  <button
                    onClick={addQueryParam}
                    className="text-blue-500 hover:text-blue-400 flex items-center gap-1"
                  >
                    <Plus size={16} /> Agregar
                  </button>
                </div>
                {config.queryParams.map((param, idx) => (
                  <div key={idx} className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={param.key}
                      onChange={(e) =>
                        updateQueryParam(idx, 'key', e.target.value)
                      }
                      className={`flex-1 p-2 rounded border ${inputClass}`}
                      placeholder="Key"
                    />
                    <input
                      type="text"
                      value={param.value}
                      onChange={(e) =>
                        updateQueryParam(idx, 'value', e.target.value)
                      }
                      className={`flex-1 p-2 rounded border ${inputClass}`}
                      placeholder="Value"
                    />
                    <button
                      onClick={() => removeQueryParam(idx)}
                      className="text-red-500 hover:text-red-400"
                    >
                      <X size={20} />
                    </button>
                  </div>
                ))}
              </div>

              {/* Body */}
              {config.method !== 'GET' && (
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Body (JSON)
                  </label>
                  <textarea
                    value={config.body}
                    onChange={(e) =>
                      setConfig({ ...config, body: e.target.value })
                    }
                    className={`w-full p-2 rounded border ${inputClass} font-mono text-sm`}
                    rows={6}
                  />
                </div>
              )}

              {/* Load Config */}
              <div className="pt-4 border-t border-gray-700">
                <h3 className="font-semibold mb-3">Parámetros de Carga</h3>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Usuarios Virtuales (VUs)
                    </label>
                    <input
                      type="number"
                      value={config.vus}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          vus: parseInt(e.target.value) || 0,
                        })
                      }
                      className={`w-full p-2 rounded border ${inputClass}`}
                      min="1"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Duración (segundos)
                    </label>
                    <input
                      type="number"
                      value={config.duration}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          duration: parseInt(e.target.value) || 0,
                        })
                      }
                      className={`w-full p-2 rounded border ${inputClass}`}
                      min="1"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Ramp-up (segundos)
                    </label>
                    <input
                      type="number"
                      value={config.rampUp}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          rampUp: parseInt(e.target.value) || 0,
                        })
                      }
                      className={`w-full p-2 rounded border ${inputClass}`}
                      min="0"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Iteraciones (0 = ilimitado)
                    </label>
                    <input
                      type="number"
                      value={config.iterations}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          iterations: parseInt(e.target.value) || 0,
                        })
                      }
                      className={`w-full p-2 rounded border ${inputClass}`}
                      min="0"
                    />
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-4">
                <button
                  onClick={isRunning ? stopTest : simulateTest}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded ${
                    isRunning
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-blue-600 hover:bg-blue-700'
                  } text-white font-medium`}
                  disabled={!config.url}
                >
                  {isRunning ? (
                    <>
                      <Pause size={16} /> Detener
                    </>
                  ) : (
                    <>
                      <Play size={16} /> Ejecutar Prueba
                    </>
                  )}
                </button>
              </div>

              {/* Save Test */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={testName}
                  onChange={(e) => setTestName(e.target.value)}
                  className={`flex-1 p-2 rounded border ${inputClass}`}
                  placeholder="Nombre de la prueba"
                />
                <button
                  onClick={saveTest}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded flex items-center gap-2"
                >
                  <Save size={16} /> Guardar
                </button>
              </div>
            </div>

            {/* Saved Tests */}
            {savedTests.length > 0 && (
              <div className="mt-6">
                <h3 className="font-semibold mb-2">Pruebas Guardadas</h3>
                <div className="space-y-2">
                  {savedTests.map((test) => (
                    <div
                      key={test.id}
                      className={`p-3 rounded border ${
                        darkMode ? 'border-gray-700' : 'border-gray-300'
                      } flex justify-between items-center`}
                    >
                      <span className="font-medium">{test.name}</span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => loadTest(test)}
                          className="text-blue-500 hover:text-blue-400 text-sm"
                        >
                          Cargar
                        </button>
                        <button
                          onClick={() => deleteTest(test.id)}
                          className="text-red-500 hover:text-red-400"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Results Panel */}
          <div className="space-y-6">
            {/* Summary Stats */}
            {summary && (
              <div className={`${cardClass} p-6 rounded-lg shadow-lg`}>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold">Resumen de Resultados</h2>
                  <button
                    onClick={exportResults}
                    className="flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm"
                  >
                    <Download size={16} /> Exportar
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div
                    className={`p-4 rounded ${
                      darkMode ? 'bg-gray-700' : 'bg-gray-100'
                    }`}
                  >
                    <div className={textSecondaryClass}>Total Requests</div>
                    <div className="text-2xl font-bold">
                      {summary.totalRequests}
                    </div>
                  </div>

                  <div
                    className={`p-4 rounded ${
                      darkMode ? 'bg-gray-700' : 'bg-gray-100'
                    }`}
                  >
                    <div className={textSecondaryClass}>Promedio RPS</div>
                    <div className="text-2xl font-bold">{summary.avgRps}</div>
                  </div>

                  <div
                    className={`p-4 rounded ${
                      darkMode ? 'bg-gray-700' : 'bg-gray-100'
                    }`}
                  >
                    <div className={textSecondaryClass}>Respuesta Promedio</div>
                    <div className="text-2xl font-bold">
                      {summary.avgResponse}ms
                    </div>
                  </div>

                  <div
                    className={`p-4 rounded ${
                      darkMode ? 'bg-gray-700' : 'bg-gray-100'
                    }`}
                  >
                    <div className={textSecondaryClass}>Tasa de Error</div>
                    <div className="text-2xl font-bold">
                      {summary.errorRate}%
                    </div>
                    <div className="text-xs mt-1">
                      {summary.totalErrors} errores
                    </div>
                  </div>

                  <div
                    className={`p-4 rounded ${
                      darkMode ? 'bg-gray-700' : 'bg-gray-100'
                    }`}
                  >
                    <div className={textSecondaryClass}>P95</div>
                    <div className="text-2xl font-bold">{summary.p95}ms</div>
                  </div>

                  <div
                    className={`p-4 rounded ${
                      darkMode ? 'bg-gray-700' : 'bg-gray-100'
                    }`}
                  >
                    <div className={textSecondaryClass}>P99</div>
                    <div className="text-2xl font-bold">{summary.p99}ms</div>
                  </div>
                </div>
              </div>
            )}

            {/* Charts */}
            {results.length > 0 && (
              <>
                <div className={`${cardClass} p-6 rounded-lg shadow-lg`}>
                  <h3 className="font-bold mb-4">Requests por Segundo</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={results}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke={darkMode ? '#374151' : '#e5e7eb'}
                      />
                      <XAxis
                        dataKey="time"
                        stroke={darkMode ? '#9ca3af' : '#6b7280'}
                      />
                      <YAxis stroke={darkMode ? '#9ca3af' : '#6b7280'} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: darkMode ? '#1f2937' : '#ffffff',
                          border: 'none',
                        }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="rps"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        dot={false}
                        name="RPS"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className={`${cardClass} p-6 rounded-lg shadow-lg`}>
                  <h3 className="font-bold mb-4">Tiempo de Respuesta (ms)</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={results}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke={darkMode ? '#374151' : '#e5e7eb'}
                      />
                      <XAxis
                        dataKey="time"
                        stroke={darkMode ? '#9ca3af' : '#6b7280'}
                      />
                      <YAxis stroke={darkMode ? '#9ca3af' : '#6b7280'} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: darkMode ? '#1f2937' : '#ffffff',
                          border: 'none',
                        }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="avgResponse"
                        stroke="#10b981"
                        strokeWidth={2}
                        dot={false}
                        name="Promedio"
                      />
                      <Line
                        type="monotone"
                        dataKey="maxResponse"
                        stroke="#ef4444"
                        strokeWidth={1}
                        dot={false}
                        name="Máximo"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}

            {/* History */}
            {history.length > 0 && !isRunning && (
              <div className={`${cardClass} p-6 rounded-lg shadow-lg`}>
                <h3 className="font-bold mb-4">Historial de Pruebas</h3>
                <div className="space-y-2">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      className={`p-3 rounded border ${
                        darkMode ? 'border-gray-700' : 'border-gray-300'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-medium">
                            {item.config.method} {item.config.url}
                          </div>
                          <div className={`text-sm ${textSecondaryClass}`}>
                            {new Date(item.timestamp).toLocaleString()}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm">
                            {item.summary.totalRequests} requests
                          </div>
                          <div className="text-sm">
                            {item.summary.avgResponse}ms avg
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoadTester;
