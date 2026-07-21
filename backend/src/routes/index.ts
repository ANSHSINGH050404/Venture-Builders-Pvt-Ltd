import { Router } from 'express';
import authRoutes from '@routes/auth.routes';
import taskRoutes from '@routes/task.routes';
import healthRoutes from '@routes/health.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/tasks', taskRoutes);
router.use('/health', healthRoutes);

export default router;
