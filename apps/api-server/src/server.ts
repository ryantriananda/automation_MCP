import express from 'express';
import cors from 'cors';
import { scenarioRoutes } from './routes/scenario-routes';
import { executionRoutes } from './routes/execution-routes';
import { reportRoutes } from './routes/report-routes';
import { aiRoutes } from './routes/ai-routes';
import { suiteRoutes } from './routes/suite-routes';
import { queueRoutes } from './routes/queue-routes';
import { analyticsRoutes } from './routes/analytics-routes';
import { initDatabase } from './database/init';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Initialize database
initDatabase();

// Routes
app.use('/api/scenarios', scenarioRoutes);
app.use('/api/executions', executionRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/suites', suiteRoutes);
app.use('/api/queue', queueRoutes);
app.use('/api/analytics', analyticsRoutes);

app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    version: '2.0.0',
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`API Server v2.0 running on http://localhost:${PORT}`);
});
