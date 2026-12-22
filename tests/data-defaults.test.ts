import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_ENCHANTMENTS_BY_CATEGORY,
  ENCHANTMENTS,
  lookupEnchantment,
  type ItemCategory,
} from '../src/data/index.ts';

test('ENCHANTMENTS contains no duplicate IDs and no alias collisions with exact IDs', () => {
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const ench of ENCHANTMENTS) {
    if (seen.has(ench.id)) {
      duplicates.push(ench.id);
    }
    seen.add(ench.id);
  }
  assert.deepEqual(duplicates, []);

  const collisions: Array<{ id: string; alias: string }> = [];
  for (const ench of ENCHANTMENTS) {
    for (const alias of ench.aliases ?? []) {
      if (seen.has(alias)) {
        collisions.push({ id: ench.id, alias });
      }
    }
  }
  assert.deepEqual(collisions, []);
});

test('DEFAULT_ENCHANTMENTS_BY_CATEGORY uses strict canonical IDs matching each category slot', () => {
  const categories: ItemCategory[] = ['melee', 'ranged', 'armor', 'artifact'];
  assert.deepEqual(Object.keys(DEFAULT_ENCHANTMENTS_BY_CATEGORY).sort(), [...categories].sort());
  assert.deepEqual(DEFAULT_ENCHANTMENTS_BY_CATEGORY.artifact, []);

  for (const category of ['melee', 'ranged', 'armor'] as const) {
    const ids = DEFAULT_ENCHANTMENTS_BY_CATEGORY[category];
    assert.ok(ids.length > 0, `Expected defaults for ${category}`);
    for (const id of ids) {
      const exact = ENCHANTMENTS.find((e) => e.id === id);
      assert.ok(exact, `Default enchantment '${id}' for '${category}' must strictly match ENCHANTMENTS`);
      assert.ok(
        exact.slots.includes(category),
        `Default enchantment '${id}' must include slot '${category}' (got: ${exact.slots.join(', ')})`,
      );
      assert.equal(exact.unobtainable, undefined, `Default enchantment '${id}' should be obtainable`);
    }
  }
});

test('Cooldown/CoolDown/Celerity resolve to armor Cool Down without breaking CooldownShot', () => {
  const celerity = lookupEnchantment('Celerity');
  const cooldown = lookupEnchantment('Cooldown');
  const coolDown = lookupEnchantment('CoolDown');
  const cooldownShot = lookupEnchantment('CooldownShot');

  assert.ok(celerity);
  assert.equal(celerity.id, 'Celerity');
  assert.ok(celerity.slots.includes('armor'));

  assert.ok(cooldown);
  assert.equal(cooldown.id, 'Celerity');
  assert.ok(cooldown.slots.includes('armor'));

  assert.ok(coolDown);
  assert.equal(coolDown.id, 'Celerity');
  assert.ok(coolDown.slots.includes('armor'));

  assert.ok(cooldownShot);
  assert.equal(cooldownShot.id, 'CooldownShot');
  assert.ok(cooldownShot.slots.includes('ranged'));
  assert.equal(cooldownShot.slots.includes('armor'), false);
});

test('MultiShot strictly matches canonical ID and Multishot resolves to it', () => {
  assert.ok(ENCHANTMENTS.some((e) => e.id === 'MultiShot'));
  assert.equal(ENCHANTMENTS.some((e) => e.id === 'Multishot'), false);

  const exact = lookupEnchantment('MultiShot');
  assert.ok(exact);
  assert.equal(exact.id, 'MultiShot');
  assert.ok(exact.slots.includes('ranged'));

  const lowerAlias = lookupEnchantment('Multishot');
  assert.ok(lowerAlias);
  assert.equal(lowerAlias.id, 'MultiShot');
});
