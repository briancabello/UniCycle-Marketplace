import assert from 'node:assert/strict';
import test from 'node:test';
import { isCampusEmailAddress } from '../../src/domain/users/userRules.js';

test('campus email classification accepts only well-formed addresses ending in .edu', () => {
    assert.equal(isCampusEmailAddress('student@university.edu'), true);
    assert.equal(isCampusEmailAddress(' Student@dept.university.edu '), true);

    assert.equal(isCampusEmailAddress('student@campus.local'), false);
    assert.equal(isCampusEmailAddress('student@company.com'), false);
    assert.equal(isCampusEmailAddress('student@university.edu.example.com'), false);
    assert.equal(isCampusEmailAddress('not-an-email.edu'), false);
    assert.equal(isCampusEmailAddress('student@.edu'), false);
    assert.equal(isCampusEmailAddress('student@university..edu'), false);
    assert.equal(isCampusEmailAddress(null), false);
});
