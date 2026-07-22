import assert from 'node:assert/strict';
import test from 'node:test';
import {
    toCreateListingCommand,
    toUpdateListingCommand
} from '../../src/interfaces/web/commands/listingCommandMapper.js';

const listingBody = (overrides = {}) => ({
    title: '  Desk Lamp  ',
    description: '  Warm LED desk lamp for studying.  ',
    category: '3',
    retailPrice: '',
    askingPrice: '10.00',
    condition: 'Good',
    meetupLocation: '',
    ...overrides
});

test('toCreateListingCommand preserves a missing paid price for server validation', () => {
    const command = toCreateListingCommand(listingBody({ askingPrice: '' }), 7);

    assert.equal(command.isFree, false);
    assert.equal(command.price.asking, null);
    assert.equal(command.price.retail, 0);
    assert.equal(command.meetupLocation, 'Campus Center');
    assert.equal(command.title, 'Desk Lamp');
    assert.equal(command.description, 'Warm LED desk lamp for studying.');
});

test('toUpdateListingCommand maps Free only when the explicit switch is checked', () => {
    const command = toUpdateListingCommand(listingBody({
        isFree: '1',
        askingPrice: '125.00'
    }));

    assert.equal(command.isFree, true);
    assert.equal(command.price.asking, 0);
});
