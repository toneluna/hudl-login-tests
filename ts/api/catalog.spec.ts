import { expect, test } from '@playwright/test';

test.describe('Catalog API', { tag: '@api' }, () => {
  test('names work without a valid token', { tag: '@smoke' }, async ({ request }) => {
    // A per-request header overrides the token from the config, so this proves the endpoint is public.
    const res = await request.get('/api/names', { headers: { Authorization: '' } });
    expect(res.status()).toBe(200);
    const { names } = await res.json();
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(typeof name).toBe('string');
  });

  test('tools include the three cutting tools', async ({ request }) => {
    const res = await request.get('/api/tools');
    expect(res.status()).toBe(200);
    const { tools } = await res.json();
    expect(tools).toEqual(expect.arrayContaining(['Knife', 'Pizza cutter', 'Scissors']));
  });

  test('every dough matches the expected shape', async ({ request }) => {
    const res = await request.get('/api/doughs');
    expect(res.status()).toBe(200);
    const { doughs } = await res.json();
    expect(doughs.length).toBeGreaterThan(0);
    for (const dough of doughs) {
      expect(dough).toEqual({
        ID: expect.any(Number),
        name: expect.any(String),
        caloriesPerSlice: expect.any(Number),
      });
    }
  });

  test('every topping matches the expected shape', async ({ request }) => {
    const res = await request.get('/api/ingredients/topping');
    expect(res.status()).toBe(200);
    const { ingredients } = await res.json();
    expect(ingredients.length).toBeGreaterThan(0);
    for (const ingredient of ingredients) {
      expect(ingredient).toEqual({
        ID: expect.any(Number),
        name: expect.any(String),
        caloriesPerSlice: expect.any(Number),
        vegetarian: expect.any(Boolean),
      });
    }
  });

  test('unknown ingredient type returns 400', { tag: '@negative' }, async ({ request }) => {
    const res = await request.get('/api/ingredients/banana');
    expect(res.status()).toBe(400);
    expect(await res.text()).toContain('Unknown ingredient "banana"');
  });

  for (const { id, authorization } of [
    { id: 'a missing token', authorization: '' },
    { id: 'an invalid token', authorization: 'token invalid' },
  ]) {
    test(`protected endpoints reject ${id}`, { tag: '@negative' }, async ({ request }) => {
      const res = await request.get('/api/tools', { headers: { Authorization: authorization } });
      expect(res.status()).toBe(401);
      expect(await res.json()).toEqual({ error: 'authentication failed' });
    });
  }
});