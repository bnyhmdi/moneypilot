import { Router } from 'express';
import { getReceivables, createReceivable, updateReceivable, deleteReceivable } from '../controllers/receivable.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();
router.use(authenticate);

router.get('/', getReceivables);
router.post('/', createReceivable);
router.put('/:id', updateReceivable);
router.delete('/:id', deleteReceivable);

export default router;
