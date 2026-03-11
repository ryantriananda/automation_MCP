import axios from 'axios';

const API_BASE = 'http://localhost:3001/api';

export const api = {
  // Scenarios
  createScenario: (data: any) => axios.post(`${API_BASE}/scenarios`, data),
  getScenarios: () => axios.get(`${API_BASE}/scenarios`),
  getScenario: (id: string) => axios.get(`${API_BASE}/scenarios/${id}`),
  deleteScenario: (id: string) => axios.delete(`${API_BASE}/scenarios/${id}`),

  // Executions
  runTest: (scenarioId: string, baseUrl: string) => 
    axios.post(`${API_BASE}/executions/run`, { scenarioId, baseUrl }),
  getExecutions: () => axios.get(`${API_BASE}/executions`),
  getExecution: (id: string) => axios.get(`${API_BASE}/executions/${id}`),

  // Reports
  getSummary: () => axios.get(`${API_BASE}/reports/summary`),
  getExecutionReport: (id: string) => axios.get(`${API_BASE}/reports/execution/${id}`),
};
