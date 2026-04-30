import test from 'node:test';
import assert from 'node:assert/strict';

import { parseBggThingXml } from './bgg';

test('parseBggThingXml parses XMLAPI2 thing response', () => {
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<items termsofuse="https://boardgamegeek.com/xmlapi/termsofuse">
  <item type="boardgame" id="225694">
    <name type="primary" sortindex="1" value="Decrypto" />
    <thumbnail>https://example.com/decrypto-thumb.jpg</thumbnail>
    <image>https://example.com/decrypto.jpg</image>
    <yearpublished value="2018" />
    <minplayers value="3" />
    <maxplayers value="8" />
    <playingtime value="45" />
    <minage value="12" />
    <link type="boardgamecategory" id="1028" value="Deduction" />
    <link type="boardgamecategory" id="1030" value="Party Game" />
    <link type="boardgamemechanic" id="2021" value="Hidden Roles" />
    <statistics page="1">
      <ratings>
        <averageweight value="2.08" />
      </ratings>
    </statistics>
  </item>
</items>`;

  const [details] = parseBggThingXml(xml);
  assert.ok(details);

  assert.equal(details.id, 225694);
  assert.equal(details.name, 'Decrypto');
  assert.equal(details.yearPublished, 2018);
  assert.equal(details.thumbnailUrl, 'https://example.com/decrypto-thumb.jpg');
  assert.equal(details.imageUrl, 'https://example.com/decrypto.jpg');
  assert.equal(details.minPlayers, 3);
  assert.equal(details.maxPlayers, 8);
  assert.equal(details.playingTime, 45);
  assert.equal(details.minAge, 12);
  assert.equal(details.averageWeight, 2.08);
  assert.ok(details.categories.includes('Party Game'));
  assert.ok(details.mechanics.includes('Hidden Roles'));
});
