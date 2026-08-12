import express from 'express';
import { getDashboardMetrics, getBases, getEquipmentTypes } from '../controllers/assetController.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/metrics', authenticateToken, getDashboardMetrics);
router.get('/bases', authenticateToken, getBases);
router.get('/equipment-types', authenticateToken, getEquipmentTypes);

export default router;
