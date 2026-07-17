import assert from 'node:assert/strict';
import test from 'node:test';
import { createCaseController } from '../../src/interfaces/web/controllers/caseController.js';
import { createEvidenceUploadMiddleware } from '../../src/interfaces/web/routes/caseRoutes.js';

const createRequest = ({ accept = null } = {}) => {
    const flashes = [];
    return {
        flashes,
        req: {
            originalUrl: '/support/cases/77/evidence/4/delete',
            params: { caseId: '77', attachmentId: '4' },
            user: { id: 3, role: 'student' },
            get(name) {
                if (name.toLowerCase() === 'accept') return accept;
                if (name.toLowerCase() === 'x-requested-with') return null;
                return null;
            },
            flash(type, message) {
                flashes.push({ type, message });
            }
        }
    };
};

test('student support landing leaves the case detail pane unselected', async () => {
    const cases = [{ id: 11, reference: 'UC-2026-000011' }];
    let detailRequested = false;
    const controller = createCaseController({
        caseUseCases: {
            async listMyCases() {
                return { ok: true, value: { cases } };
            },
            async getMyCase() {
                detailRequested = true;
                return { ok: true, value: { case: cases[0] } };
            }
        }
    });
    const renderCalls = [];
    const req = {
        params: {},
        query: {},
        user: { id: 3, role: 'student' },
        flash() {}
    };
    const res = {
        render(view, data) {
            renderCalls.push({ view, data });
        },
        redirect() {
            assert.fail('The landing route should render without redirecting.');
        }
    };

    await controller.getMyCases(req, res);

    assert.equal(detailRequested, false);
    assert.equal(renderCalls.length, 1);
    assert.equal(renderCalls[0].view, 'student/cases/index');
    assert.equal(renderCalls[0].data.selectedCase, null);
    assert.deepEqual(renderCalls[0].data.cases, cases);
});

test('student support case route loads the requested case detail', async () => {
    const cases = [{ id: 11, reference: 'UC-2026-000011' }];
    const selectedCase = { ...cases[0], subject: 'Requested case' };
    const controller = createCaseController({
        caseUseCases: {
            async listMyCases() {
                return { ok: true, value: { cases } };
            },
            async getMyCase(caseId) {
                assert.equal(caseId, '11');
                return { ok: true, value: { case: selectedCase } };
            }
        }
    });
    const renderCalls = [];
    const req = {
        params: { caseId: '11' },
        query: {},
        user: { id: 3, role: 'student' },
        flash() {}
    };
    const res = {
        render(view, data) {
            renderCalls.push({ view, data });
        },
        redirect() {
            assert.fail('A valid case route should render without redirecting.');
        }
    };

    await controller.getMyCases(req, res);

    assert.equal(renderCalls.length, 1);
    assert.equal(renderCalls[0].data.selectedCase, selectedCase);
});

test('student evidence upload returns rendered row fragments without redirecting', async () => {
    const attachment = {
        id: 9,
        uploadedBy: 3,
        originalFilename: 'campus-meetup.png',
        storageStatus: 'active'
    };
    const controller = createCaseController({
        caseUseCases: {
            async addAttachment() {
                return { ok: true, value: { attachment } };
            }
        }
    });
    const { req, flashes } = createRequest({ accept: 'application/json' });
    req.originalUrl = '/support/cases/77/evidence';
    req.file = { originalname: attachment.originalFilename };
    const response = { statusCode: null, payload: null, redirects: [] };
    const res = {
        render(view, data, callback) {
            assert.equal(data.attachment.id, attachment.id);
            callback(null, view.endsWith('_evidence-row') ? '<li data-evidence-item="9"></li>' : '<div id="removeEvidenceModal9"></div>');
        },
        status(code) {
            response.statusCode = code;
            return this;
        },
        json(payload) {
            response.payload = payload;
            return payload;
        },
        redirect(target) {
            response.redirects.push(target);
        }
    };

    await controller.postAttachment(req, res);

    assert.equal(response.statusCode, 201);
    assert.deepEqual(response.payload, {
        ok: true,
        message: 'Private evidence uploaded. Awaiting Support confirmation.',
        attachmentId: 9,
        rowHtml: '<li data-evidence-item="9"></li>',
        modalHtml: '<div id="removeEvidenceModal9"></div>'
    });
    assert.deepEqual(response.redirects, []);
    assert.deepEqual(flashes, []);
});

test('student evidence upload returns an inline application error without flashing or redirecting', async () => {
    const controller = createCaseController({
        caseUseCases: {
            async addAttachment() {
                return { ok: false, error: { message: 'A case can have up to five private attachments.' } };
            }
        }
    });
    const { req, flashes } = createRequest({ accept: 'application/json' });
    req.originalUrl = '/support/cases/77/evidence';
    const response = { statusCode: null, payload: null, redirects: [] };
    const res = {
        status(code) {
            response.statusCode = code;
            return this;
        },
        json(payload) {
            response.payload = payload;
            return payload;
        },
        redirect(target) {
            response.redirects.push(target);
        }
    };

    await controller.postAttachment(req, res);

    assert.equal(response.statusCode, 400);
    assert.deepEqual(response.payload, { ok: false, message: 'A case can have up to five private attachments.' });
    assert.deepEqual(response.redirects, []);
    assert.deepEqual(flashes, []);
});

test('student evidence upload preserves the flash and redirect fallback', async () => {
    const attachment = {
        id: 9,
        uploadedBy: 3,
        originalFilename: 'campus-meetup.png',
        storageStatus: 'active'
    };
    const controller = createCaseController({
        caseUseCases: {
            async addAttachment() {
                return { ok: true, value: { attachment } };
            }
        }
    });
    const { req, flashes } = createRequest();
    req.originalUrl = '/support/cases/77/evidence';
    const redirects = [];
    const res = {
        redirect(target) {
            redirects.push(target);
        }
    };

    await controller.postAttachment(req, res);

    assert.deepEqual(flashes, [{ type: 'success_msg', message: 'Private evidence uploaded. Awaiting Support confirmation.' }]);
    assert.deepEqual(redirects, ['/support/cases/77']);
});

test('evidence upload middleware returns file-size errors as JSON for enhanced requests', () => {
    const upload = {
        single(fieldName) {
            assert.equal(fieldName, 'evidence');
            return (req, res, callback) => callback({ code: 'LIMIT_FILE_SIZE' });
        }
    };
    const middleware = createEvidenceUploadMiddleware(upload);
    const { req, flashes } = createRequest({ accept: 'application/json' });
    req.originalUrl = '/support/cases/77/evidence';
    const response = { statusCode: null, payload: null };
    const res = {
        status(code) {
            response.statusCode = code;
            return this;
        },
        json(payload) {
            response.payload = payload;
            return payload;
        }
    };

    middleware(req, res, () => assert.fail('Invalid evidence must not continue to the controller.'));

    assert.equal(response.statusCode, 413);
    assert.deepEqual(response.payload, { ok: false, message: 'Evidence files must be 5 MB or smaller.' });
    assert.deepEqual(flashes, []);
});

test('student evidence removal returns JSON for progressively enhanced requests', async () => {
    const controller = createCaseController({
        caseUseCases: {
            async deleteAttachment() {
                return { ok: true };
            }
        }
    });
    const { req, flashes } = createRequest({ accept: 'application/json' });
    const response = { statusCode: null, payload: null, redirects: [] };
    const res = {
        status(code) {
            response.statusCode = code;
            return this;
        },
        json(payload) {
            response.payload = payload;
            return payload;
        },
        redirect(target) {
            response.redirects.push(target);
        }
    };

    await controller.postDeleteAttachment(req, res);

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.payload, { ok: true, message: 'Private evidence removed.' });
    assert.deepEqual(response.redirects, []);
    assert.deepEqual(flashes, []);
});

test('student evidence removal preserves the POST redirect fallback', async () => {
    const controller = createCaseController({
        caseUseCases: {
            async deleteAttachment() {
                return { ok: true };
            }
        }
    });
    const { req, flashes } = createRequest();
    const redirects = [];
    const res = {
        redirect(target) {
            redirects.push(target);
        }
    };

    await controller.postDeleteAttachment(req, res);

    assert.deepEqual(flashes, [{ type: 'success_msg', message: 'Private evidence removed.' }]);
    assert.deepEqual(redirects, ['/support/cases/77']);
});

test('student evidence removal returns an inline error payload without flashing or redirecting', async () => {
    const controller = createCaseController({
        caseUseCases: {
            async deleteAttachment() {
                return { ok: false, error: { message: 'Support already confirmed this evidence.' } };
            }
        }
    });
    const { req, flashes } = createRequest({ accept: 'application/json' });
    const response = { statusCode: null, payload: null, redirects: [] };
    const res = {
        status(code) {
            response.statusCode = code;
            return this;
        },
        json(payload) {
            response.payload = payload;
            return payload;
        },
        redirect(target) {
            response.redirects.push(target);
        }
    };

    await controller.postDeleteAttachment(req, res);

    assert.equal(response.statusCode, 400);
    assert.deepEqual(response.payload, { ok: false, message: 'Support already confirmed this evidence.' });
    assert.deepEqual(response.redirects, []);
    assert.deepEqual(flashes, []);
});

test('student report withdrawal flashes success and returns to the selected case', async () => {
    const controller = createCaseController({
        caseUseCases: {
            async withdrawReport(caseId, user) {
                assert.equal(caseId, '77');
                assert.equal(user.id, 3);
                return { ok: true };
            }
        }
    });
    const { req, flashes } = createRequest();
    const redirects = [];
    const res = {
        redirect(target) {
            redirects.push(target);
        }
    };

    await controller.postWithdraw(req, res);

    assert.deepEqual(flashes, [{ type: 'success_msg', message: 'Report withdrawn.' }]);
    assert.deepEqual(redirects, ['/support/cases/77']);
});
