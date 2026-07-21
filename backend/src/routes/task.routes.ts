import { Router } from 'express';
import { taskController } from '@controllers/task.controller';
import { authenticate } from '@middlewares/auth';
import { validate } from '@middlewares/validate';
import {
  createTaskSchema,
  listTasksSchema,
  taskIdParamSchema,
} from '@validators/task.validator';

const router = Router();

router.use(authenticate);


router.post('/', validate(createTaskSchema), taskController.create);

router.get('/', validate(listTasksSchema), taskController.list);

router.get('/:id', validate(taskIdParamSchema), taskController.getById);
router.delete('/:id', validate(taskIdParamSchema), taskController.delete);

router.post('/:id/retry', validate(taskIdParamSchema), taskController.retry);

export default router;
