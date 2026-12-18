import express, { type NextFunction, type Request, type Response } from 'express';
import { DEFAULT_CATEGORIES, validateNewFoodInput } from '../src/utils/foodLogic.js';
import type { PlateSelection } from '../src/types/food.js';
import {
  clearPlateSelections,
  createFoodItem,
  deleteFoodItem,
  getAuthStatus,
  issueAuthToken,
  listFoodsAndPlate,
  setupInitialAdmin,
  upsertPlateSelection,
  verifyAdminLogin,
  verifyAuthToken,
} from './store.js';

interface AuthenticatedRequest extends Request {
  adminUser?: string;
}

const VALID_MEAL_SLOTS: PlateSelection['mealSlot'][] = [
  'Breakfast',
  'Lunch',
  'Snack',
  'Dinner',
];

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const verified = verifyAuthToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.adminUser = verified.username;
  next();
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/auth/status', (_req: Request, res: Response) => {
    res.json(getAuthStatus());
  });

  app.post('/api/auth/setup', (req: Request, res: Response) => {
    const username = typeof req.body?.username === 'string' ? req.body.username : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const result = setupInitialAdmin(username, password);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    const token = issueAuthToken(result.username);
    res.status(201).json({ token, username: result.username });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const username = typeof req.body?.username === 'string' ? req.body.username : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const result = verifyAdminLogin(username, password);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    const token = issueAuthToken(result.username);
    res.json({ token, username: result.username });
  });

  app.get('/api/auth/session', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ authenticated: true, username: req.adminUser });
  });

  app.get('/api/foods', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
    const state = listFoodsAndPlate();
    res.json({
      categories: DEFAULT_CATEGORIES,
      foods: state.foods,
      plate: state.plate,
    });
  });

  app.post('/api/foods', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const validation = validateNewFoodInput(req.body ?? {});
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }
    const item = createFoodItem(validation.normalized);
    res.status(201).json({ item });
  });

  app.delete('/api/foods/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const foodId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!foodId || foodId.length > 100) {
      res.status(400).json({ error: 'Invalid food ID.' });
      return;
    }
    const deleted = deleteFoodItem(foodId);
    if (!deleted) {
      res.status(404).json({ error: 'Food item not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.put('/api/plate', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const foodId = typeof req.body?.foodId === 'string' ? req.body.foodId.trim() : '';
    const quantity = typeof req.body?.quantity === 'number' ? req.body.quantity : 0;
    const rawSlot = req.body?.mealSlot;
    const mealSlot: PlateSelection['mealSlot'] = VALID_MEAL_SLOTS.includes(rawSlot)
      ? rawSlot
      : 'Breakfast';

    if (!foodId || foodId.length > 100) {
      res.status(400).json({ error: 'Valid foodId is required.' });
      return;
    }

    const result = upsertPlateSelection(foodId, quantity, mealSlot);
    if (!result.ok) {
      res.status(404).json({ error: result.error });
      return;
    }
    res.json({ plate: result.plate });
  });

  app.delete('/api/plate', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
    const plate = clearPlateSelections();
    res.json({ plate });
  });

  return app;
}
