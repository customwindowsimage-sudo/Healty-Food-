import type { FoodCategory, FoodItem, NewFoodInput, PlateSelection } from '../types/food.ts';

export interface AuthStatusResponse {
  needsSetup: boolean;
  defaultUsername: string;
}

export interface AuthSuccessResponse {
  token: string;
  username: string;
}

export interface FoodsDataResponse {
  categories: FoodCategory[];
  foods: FoodItem[];
  plate: PlateSelection[];
}

async function parseJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error('Unexpected response from server.');
  }
  if (!res.ok) {
    const errMsg =
      typeof data === 'object' && data !== null && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export async function fetchAuthStatus(): Promise<AuthStatusResponse> {
  const res = await fetch('/api/auth/status');
  return parseJson<AuthStatusResponse>(res);
}

export async function setupAdminAccount(
  username: string,
  password: string,
): Promise<AuthSuccessResponse> {
  const res = await fetch('/api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return parseJson<AuthSuccessResponse>(res);
}

export async function loginAdminAccount(
  username: string,
  password: string,
): Promise<AuthSuccessResponse> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return parseJson<AuthSuccessResponse>(res);
}

export async function fetchFoodsAndPlate(token: string): Promise<FoodsDataResponse> {
  const res = await fetch('/api/foods', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson<FoodsDataResponse>(res);
}

export async function createFoodRequest(
  token: string,
  input: NewFoodInput,
): Promise<{ item: FoodItem }> {
  const res = await fetch('/api/foods', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });
  return parseJson<{ item: FoodItem }>(res);
}

export async function deleteFoodRequest(token: string, foodId: string): Promise<void> {
  const res = await fetch(`/api/foods/${encodeURIComponent(foodId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJson<{ ok: boolean }>(res);
}

export async function updatePlateRequest(
  token: string,
  foodId: string,
  quantity: number,
  mealSlot: PlateSelection['mealSlot'],
): Promise<{ plate: PlateSelection[] }> {
  const res = await fetch('/api/plate', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ foodId, quantity, mealSlot }),
  });
  return parseJson<{ plate: PlateSelection[] }>(res);
}

export async function clearPlateRequest(token: string): Promise<{ plate: PlateSelection[] }> {
  const res = await fetch('/api/plate', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson<{ plate: PlateSelection[] }>(res);
}
