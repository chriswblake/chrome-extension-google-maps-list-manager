const { deepStrictEqual } = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const script = readFileSync(`${__dirname}/../extension/search-lists.js`, 'utf8');
const compileListSearch = runInNewContext(`${script}\ncompileListSearch;`);

test('spaces require both terms while commas allow either term', () => {
  // Description: Preserve partial, case-insensitive title matching with either operator.
  // Arrange
  const titles = ['Okinawa Street Food', 'Seafood in Kyoto', 'Okinawa beaches', 'Osaka parks'];
  const both = compileListSearch('food okinawa');
  const either = compileListSearch('food,okinawa');

  // Act
  const andMatches = titles.filter(both);
  const orMatches = titles.filter(either);

  // Assert
  deepStrictEqual(andMatches, [titles[0]]);
  deepStrictEqual(orMatches, titles.slice(0, 3));
});

test('comma groups bind before spaces and ignore a stray trailing quote', () => {
  // Description: Either city is acceptable, but food is required in both cases.
  // Arrange
  const titles = ['Osaka food', 'Kyoto food', 'Osaka walks', 'Kyoto walks', 'Tokyo food'];
  const matches = compileListSearch('osaka, kyoto food"');

  // Act
  const result = titles.filter(matches);

  // Assert
  deepStrictEqual(result, titles.slice(0, 2));
});

test('a leading minus excludes every alternative in its comma group', () => {
  // Description: An exclusion can stand alone or be combined with required terms.
  // Arrange
  const titles = ['Osaka parks', 'Osaka coffee', 'Osaka food', 'Tokyo parks'];
  const noCoffee = compileListSearch('-coffee');
  const osaka = compileListSearch('osaka -coffee,food');

  // Act
  const single = titles.filter(noCoffee);
  const combined = titles.filter(osaka);

  // Assert
  deepStrictEqual(single, [titles[0], titles[2], titles[3]]);
  deepStrictEqual(combined, [titles[0]]);
});

test('quoted phrases match literally and can be excluded', () => {
  // Description: Spaces and commas inside quotes are part of the phrase.
  // Arrange
  const titles = ['FOOD Okinawa', 'Food in Okinawa', 'Food, Okinawa', 'Kyoto Coffee Shop', 'Coffee in Kyoto'];
  const exact = compileListSearch('"food okinawa"');
  const literalComma = compileListSearch('"food, okinawa"');
  const excludePhrase = compileListSearch('kyoto -"coffee shop"');

  // Act
  const phrase = titles.filter(exact);
  const comma = titles.filter(literalComma);
  const excluded = titles.filter(excludePhrase);

  // Assert
  deepStrictEqual(phrase, [titles[0]]);
  deepStrictEqual(comma, [titles[2]]);
  deepStrictEqual(excluded, [titles[4]]);
});
