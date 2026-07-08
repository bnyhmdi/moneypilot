import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import {
  getBusinessData,
  createOrder,
  updateOrder,
  deleteOrder,
  createExpense,
  updateExpense,
  deleteExpense,
  exportBusinessPDF,
  exportBusinessExcel,
  deleteAllOrders,
  deleteAllExpenses
} from '../controllers/business.controller';

const router = Router();

// Apply auth middleware globally on business routes
router.use(authenticate);

router.get('/', getBusinessData);

// Orders CRUD
router.post('/orders', createOrder);
router.put('/orders/:id', updateOrder);
router.delete('/orders-all', deleteAllOrders);
router.delete('/orders/:id', deleteOrder);

// Expenses CRUD
router.post('/expenses', createExpense);
router.put('/expenses/:id', updateExpense);
router.delete('/expenses-all', deleteAllExpenses);
router.delete('/expenses/:id', deleteExpense);

// Exports
router.get('/export-pdf', exportBusinessPDF);
router.get('/export-excel', exportBusinessExcel);

export default router;
