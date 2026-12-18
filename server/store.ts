import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { FoodItem, NewFoodInput, PlateSelection } from '../src/types/food.js';
import { INITIAL_SEED_FOODS } from '../src/utils/foodLogic.js';

interface AdminCredentialRecord {
  username: string;
  salt: string;
  passwordHash: string;
  claimedAt: string;
}

interface DatabaseSchema {
  version: number;
  sessionSecret?: string;
  adminCredential: AdminCredentialRecord | null;
  foods: FoodItem[];
  plate: PlateSelection[];
}

const DATA_DIR =
  process.env.VERCEL === '1'
    ? path.join('/tmp', 'healthy-food-chooser')
    : path.resolve(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'food-chooser-db.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function createInitialDb(): DatabaseSchema {
  return {
    version: 2,
    sessionSecret: crypto.randomBytes(32).toString('hex'),
    adminCredential: null,
    foods: [...INITIAL_SEED_FOODS],
    plate: [],
  };
}

function mergeSeedFoodsV2(existingFoods: FoodItem[]): { foods: FoodItem[]; changed: boolean } {
  const seedById = new Map(INITIAL_SEED_FOODS.map((item) => [item.id, item]));
  let changed = false;

  const updated = existingFoods.map((item) => {
    const freshSeed = seedById.get(item.id);
    if (freshSeed && (freshSeed.tag !== item.tag || freshSeed.benefit !== item.benefit)) {
      changed = true;
      return { ...item, tag: freshSeed.tag, benefit: freshSeed.benefit };
    }
    return item;
  });

  const existingIds = new Set(updated.map((f) => f.id));
  for (const seed of INITIAL_SEED_FOODS) {
    if (!existingIds.has(seed.id)) {
      updated.push(seed);
      changed = true;
    }
  }
  return { foods: updated, changed };
}

function readDb(): DatabaseSchema {
  ensureDataDir();
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialDb();
    writeDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    const baseFoods = Array.isArray(parsed.foods) ? parsed.foods : [...INITIAL_SEED_FOODS];
    const shouldUpgrade = (parsed.version ?? 1) < 2;
    const merged = shouldUpgrade ? mergeSeedFoodsV2(baseFoods) : { foods: baseFoods, changed: false };

    const normalized: DatabaseSchema = {
      version: 2,
      sessionSecret:
        typeof parsed.sessionSecret === 'string' && parsed.sessionSecret.length >= 32
          ? parsed.sessionSecret
          : crypto.randomBytes(32).toString('hex'),
      adminCredential: parsed.adminCredential ?? null,
      foods: merged.foods,
      plate: Array.isArray(parsed.plate) ? parsed.plate : [],
    };
    if (!parsed.sessionSecret || shouldUpgrade || merged.changed) {
      writeDb(normalized);
    }
    return normalized;
  } catch {
    const initial = createInitialDb();
    writeDb(initial);
    return initial;
  }
}

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16) {
    return process.env.SESSION_SECRET.trim();
  }
  return readDb().sessionSecret!;
}

function writeDb(db: DatabaseSchema): void {
  ensureDataDir();
  const tmpPath = `${DB_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getEnvAdminConfig(): { username: string; password: string | null } {
  const username =
    process.env.ADMIN_USERNAME && process.env.ADMIN_USERNAME.trim()
      ? process.env.ADMIN_USERNAME.trim()
      : 'admin';
  const password =
    process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim()
      ? process.env.ADMIN_PASSWORD.trim()
      : null;
  return { username, password };
}

export function getAuthStatus(): { needsSetup: boolean; defaultUsername: string } {
  const envCfg = getEnvAdminConfig();
  if (envCfg.password) {
    return { needsSetup: false, defaultUsername: envCfg.username };
  }
  const db = readDb();
  return {
    needsSetup: db.adminCredential === null,
    defaultUsername: db.adminCredential?.username ?? envCfg.username,
  };
}

export function setupInitialAdmin(
  usernameInput: string,
  passwordInput: string,
): { ok: true; username: string } | { ok: false; status: number; error: string } {
  const envCfg = getEnvAdminConfig();
  if (envCfg.password) {
    return { ok: false, status: 409, error: 'Admin account is already configured.' };
  }
  const db = readDb();
  if (db.adminCredential !== null) {
    return { ok: false, status: 409, error: 'Admin account is already claimed.' };
  }

  const username = usernameInput.trim();
  if (username.length < 2 || username.length > 32) {
    return { ok: false, status: 400, error: 'Username must be between 2 and 32 characters.' };
  }
  if (passwordInput.length < 6 || passwordInput.length > 128) {
    return { ok: false, status: 400, error: 'Password must be between 6 and 128 characters.' };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(passwordInput, salt);
  db.adminCredential = {
    username,
    salt,
    passwordHash,
    claimedAt: new Date().toISOString(),
  };
  writeDb(db);
  return { ok: true, username };
}

export function verifyAdminLogin(
  usernameInput: string,
  passwordInput: string,
): { ok: true; username: string } | { ok: false; status: number; error: string } {
  const username = usernameInput.trim();
  const envCfg = getEnvAdminConfig();

  if (envCfg.password) {
    const userOk = safeEqualString(username, envCfg.username);
    const passOk = safeEqualString(passwordInput, envCfg.password);
    if (!userOk || !passOk) {
      return { ok: false, status: 401, error: 'Invalid username or password.' };
    }
    return { ok: true, username: envCfg.username };
  }

  const db = readDb();
  if (!db.adminCredential) {
    return { ok: false, status: 403, error: 'Admin setup is required first.' };
  }

  const userOk = safeEqualString(username, db.adminCredential.username);
  const candidateHash = hashPassword(passwordInput, db.adminCredential.salt);
  const passOk = safeEqualString(candidateHash, db.adminCredential.passwordHash);

  if (!userOk || !passOk) {
    return { ok: false, status: 401, error: 'Invalid username or password.' };
  }
  return { ok: true, username: db.adminCredential.username };
}

export function issueAuthToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      iat: Date.now(),
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    }),
    'utf8',
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

export function verifyAuthToken(token: string): { username: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');

  if (!safeEqualString(signature, expectedSig)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    if (!decoded.sub || typeof decoded.exp !== 'number' || Date.now() > decoded.exp) {
      return null;
    }
    return { username: decoded.sub };
  } catch {
    return null;
  }
}

export function listFoodsAndPlate(): { foods: FoodItem[]; plate: PlateSelection[] } {
  const db = readDb();
  return { foods: db.foods, plate: db.plate };
}

export function createFoodItem(input: NewFoodInput): FoodItem {
  const db = readDb();
  const item: FoodItem = {
    id: `food-${crypto.randomUUID()}`,
    name: input.name,
    categoryId: input.categoryId,
    dietType: input.dietType,
    serving: input.serving ?? '1 serving',
    benefit: input.benefit ?? 'Fresh whole-food choice',
    ...(input.imageUrl ? { imageUrl: input.imageUrl } : {}),
    createdAt: new Date().toISOString(),
  };
  db.foods.push(item);
  writeDb(db);
  return item;
}

export function deleteFoodItem(foodId: string): boolean {
  const db = readDb();
  const before = db.foods.length;
  db.foods = db.foods.filter((item) => item.id !== foodId);
  if (db.foods.length === before) return false;
  db.plate = db.plate.filter((sel) => sel.foodId !== foodId);
  writeDb(db);
  return true;
}

export function upsertPlateSelection(
  foodId: string,
  quantity: number,
  mealSlot: PlateSelection['mealSlot'],
): { ok: true; plate: PlateSelection[] } | { ok: false; error: string } {
  const db = readDb();
  const exists = db.foods.some((f) => f.id === foodId);
  if (!exists) {
    return { ok: false, error: 'Food item not found.' };
  }

  const clampedQty = Math.max(0, Math.min(20, Math.floor(quantity)));
  db.plate = db.plate.filter((sel) => sel.foodId !== foodId);
  if (clampedQty > 0) {
    db.plate.push({
      foodId,
      quantity: clampedQty,
      mealSlot,
      updatedAt: new Date().toISOString(),
    });
  }
  writeDb(db);
  return { ok: true, plate: db.plate };
}

export function clearPlateSelections(): PlateSelection[] {
  const db = readDb();
  db.plate = [];
  writeDb(db);
  return db.plate;
}
