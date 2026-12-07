import { expect, test, type APIRequestContext } from '@playwright/test';

type Ingredient = { ID: number; name: string; caloriesPerSlice: number; vegetarian: boolean };
type PizzaResponse = {
  pizza: {
    id: number;
    name: string;
    dough: { ID: number; name: string; caloriesPerSlice: number };
    ingredients: Ingredient[];
    tool: string;
  };
  calories: number;
  vegetarian: boolean;
};

/** Asks QuickPizza for a recommendation and checks the request succeeded. */
async function recommendPizza(request: APIRequestContext, restrictions: object = {}): Promise<PizzaResponse> {
  const res = await request.post('/api/pizza', { data: restrictions });
  expect(res.status()).toBe(200);
  return res.json();
}

test.describe('Pizza recommendation API', { tag: '@api' }, () => {
  test('response matches the pizza contract', { tag: '@smoke' }, async ({ request }) => {
    const body = await recommendPizza(request);
    expect(body).toEqual({
      pizza: {
        id: expect.any(Number),
        name: expect.any(String),
        dough: { ID: expect.any(Number), name: expect.any(String), caloriesPerSlice: expect.any(Number) },
        ingredients: expect.any(Array),
        tool: expect.any(String),
      },
      calories: expect.any(Number),
      vegetarian: expect.any(Boolean),
    });
    expect(body.pizza.ingredients.length).toBeGreaterThan(0);
    for (const ingredient of body.pizza.ingredients) {
      expect(ingredient).toEqual({
        ID: expect.any(Number),
        name: expect.any(String),
        caloriesPerSlice: expect.any(Number),
        vegetarian: expect.any(Boolean),
      });
    }
  });

  test('totals are consistent with the ingredients', async ({ request }) => {
    const { pizza, calories, vegetarian } = await recommendPizza(request);
    // Observed: calories is the sum of the ingredients only; the dough is not counted (see README).
    const ingredientCalories = pizza.ingredients.reduce((sum, i) => sum + i.caloriesPerSlice, 0);
    expect(calories).toBe(ingredientCalories);
    expect(vegetarian).toBe(pizza.ingredients.every((i) => i.vegetarian));
  });

  test('restrictions are respected', async ({ request }) => {
    const restrictions = {
      maxCaloriesPerSlice: 500,
      mustBeVegetarian: true,
      excludedIngredients: ['Pepperoni', 'Mushrooms'],
      excludedTools: ['Knife', 'Pizza cutter'],
      minNumberOfToppings: 2,
      maxNumberOfToppings: 3,
    };
    const toppingRes = await request.get('/api/ingredients/topping');
    const { ingredients: toppings } = (await toppingRes.json()) as { ingredients: Ingredient[] };
    const toppingIds = new Set(toppings.map((t) => t.ID));

    // Recommendations are random, so check several pizzas instead of trusting one.
    for (let i = 0; i < 5; i++) {
      const { pizza, calories, vegetarian } = await recommendPizza(request, restrictions);
      const names = pizza.ingredients.map((x) => x.name);
      const toppingCount = pizza.ingredients.filter((x) => toppingIds.has(x.ID)).length;

      expect(calories).toBeLessThanOrEqual(500);
      expect(vegetarian).toBe(true);
      expect(names).not.toContain('Pepperoni');
      expect(names).not.toContain('Mushrooms');
      expect(pizza.tool).toBe('Scissors');
      expect(toppingCount).toBeGreaterThanOrEqual(2);
      expect(toppingCount).toBeLessThanOrEqual(3);
    }
  });

  const badRequests = [
    // A Buffer is sent byte-for-byte; a plain string would be JSON-encoded first.
    { id: 'malformed JSON', data: Buffer.from('{not json'), error: 'invalid character' },
    { id: 'a wrong field type', data: { maxCaloriesPerSlice: 'abc' }, error: 'maxCaloriesPerSlice' },
  ];

  for (const { id, data, error } of badRequests) {
    test(`rejects a request with ${id}`, { tag: '@negative' }, async ({ request }) => {
      const res = await request.post('/api/pizza', {
        headers: { 'Content-Type': 'application/json' },
        data,
      });
      expect(res.status()).toBe(400);
      expect((await res.json()).error).toContain(error);
    });
  }

  test('GET is not supported on the pizza endpoint', { tag: '@negative' }, async ({ request }) => {
    const res = await request.get('/api/pizza');
    // Observed: 404 rather than the more standard 405 Method Not Allowed (see README).
    expect(res.status()).toBe(404);
  });
});