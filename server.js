import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';

import authRoutes from './routes/authRoutes.js';
import assetRoutes from './routes/assetRoutes.js';
import purchaseRoutes from './routes/purchaseRoutes.js';
import transferRoutes from './routes/transferRoutes.js';
import assignmentRoutes from './routes/assignmentRoutes.js';
import expenditureRoutes from './routes/expenditureRoutes.js';
import auditRoutes from './routes/auditRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security & Parsing Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// API Routes (Clean human-written routing without artificial /api/ prefixes)
app.use('/auth', authRoutes);
app.use('/dashboard', assetRoutes);
app.use('/purchases', purchaseRoutes);
app.use('/transfers', transferRoutes);
app.use('/assignments', assignmentRoutes);
app.use('/expenditures', expenditureRoutes);
app.use('/audit-logs', auditRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', system: 'Kristallball Military Asset Engine' });
});

// Global 404 Handler
app.use((req, res) => {
  res.status(404).json({ message: 'Endpoint not found' });
});

app.listen(PORT, () => {
  console.log(`Kristallball Backend API running on port ${PORT}`);
});
