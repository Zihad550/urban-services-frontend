import { test as base, expect } from '@playwright/test';

const API_ORIGIN = 'http://api.test';
const API_KEY = 'fake-api-key';
const PASSWORD = 'secret-password';
const CORS = {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': '*'
};
const IMAGE =
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="#8aa"/></svg>';

const worker = (id, name, category, skill, workingStatus) => ({
    _id: id,
    name,
    category,
    skill,
    workingStatus,
    src: 'https://i.ibb.co/fake/worker.jpg',
    location: 'Dhaka',
    experience: '3 years',
    email: `${name.toLowerCase()}@workers.test`,
    phone: '01700000000'
});

const WORKERS = [
    worker('w1', 'Rahim', 'electrician', 'expert', 'Free'),
    worker('w2', 'Salma', 'plumber', 'intermediate', 'Busy'),
    worker('w3', 'Tareq', 'chef', 'beginner', 'Free')
];

const TO_LETS = [
    {
        _id: 't1',
        name: 'Nadia',
        category: 'toLet',
        houseCategory: 'Family house',
        location: 'Sylhet',
        rent: '9000',
        email: 'nadia@owners.test',
        phone: '01800000000',
        src: 'https://i.ibb.co/fake/house.jpg',
        applicationStatus: 'Approved'
    }
];

const HIRED = [
    {
        _id: 'h1',
        workerName: 'Rahim',
        workerEmail: 'rahim@workers.test',
        workerPhone: '01700000000',
        workerCategory: 'electrician',
        workerLocation: 'Dhaka',
        customerName: 'Test User',
        customerEmail: 'user@urban.test',
        customerPhone: '01900000000',
        cost: '500',
        workingStatus: 'Working',
        workingProgress: '0%'
    },
    {
        _id: 'h2',
        workerName: 'Salma',
        workerEmail: 'salma@workers.test',
        workerPhone: '01700000000',
        workerCategory: 'plumber',
        workerLocation: 'Dhaka',
        customerName: 'Test User',
        customerEmail: 'user@urban.test',
        customerPhone: '01900000000',
        cost: '700',
        workingStatus: 'Pending',
        workingProgress: '0%'
    }
];

// One account for each role. The email selects the role.
const ACCOUNTS = ['user', 'worker', 'admin'].map((role) => ({
    _id: role,
    role,
    email: `${role}@urban.test`,
    displayName: `Test ${role}`
}));

const base64Url = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

const idToken = (email) => {
    const now = Math.floor(Date.now() / 1000);
    const payload = { sub: email, user_id: email, email, iat: now, exp: now + 3600 };
    return `${base64Url({ alg: 'none' })}.${base64Url(payload)}.fake-signature`;
};

const authUser = (email) => ({
    localId: email,
    email,
    displayName: ACCOUNTS.find((account) => account.email === email)?.displayName || 'New User',
    emailVerified: true,
    providerUserInfo: [],
    createdAt: '1700000000000',
    lastLoginAt: '1700000000000'
});

const parseToken = (request) => {
    const header = request.headers().authorization;
    if (!header || !header.startsWith('Bearer ')) return null;
    const token = header.slice('Bearer '.length).trim();
    const parts = token.split('.');
    if (parts.length !== 3 || parts[2] !== 'fake-signature') return null;
    try {
        const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
        if (!payload?.email) return null;
        const account = ACCOUNTS.find((item) => item.email === payload.email);
        return { email: payload.email, role: account?.role };
    } catch {
        return null;
    }
};

// Answers of the Firebase Auth REST API
const firebaseResponse = (url, body) => {
    if (url.pathname.endsWith('/accounts:signInWithPassword')) {
        if (body.password !== PASSWORD) {
            return { status: 400, json: { error: { code: 400, message: 'INVALID_PASSWORD' } } };
        }
        const session = {
            idToken: idToken(body.email),
            refreshToken: `refresh-${body.email}`,
            expiresIn: '3600'
        };
        return { status: 200, json: { ...authUser(body.email), ...session } };
    }
    if (url.pathname.endsWith('/accounts:signUp')) {
        const session = {
            idToken: idToken(body.email),
            refreshToken: `refresh-${body.email}`,
            expiresIn: '3600'
        };
        return { status: 200, json: { ...authUser(body.email), ...session } };
    }
    if (url.pathname.endsWith('/accounts:update')) {
        const { email } = JSON.parse(Buffer.from(body.idToken.split('.')[1], 'base64url'));
        return { status: 200, json: { ...authUser(email), displayName: body.displayName } };
    }
    if (url.pathname.endsWith('/accounts:lookup')) {
        const { email } = JSON.parse(Buffer.from(body.idToken.split('.')[1], 'base64url'));
        return { status: 200, json: { users: [authUser(email)] } };
    }
    return null;
};

const findWorkers = (role, filter) =>
    [...WORKERS, ...TO_LETS].filter(
        (item) =>
            (role === 'undefined' ? item.category !== 'toLet' : item.category === role) &&
            (role !== 'toLet' || item.applicationStatus === 'Approved') &&
            (!filter || item.skill === filter || item.workingStatus === filter)
    );

const unauthorized = { status: 401, json: { message: 'Unauthorized' } };
const forbidden = { status: 403, json: { message: 'Forbidden' } };

// Answers of urban-services-server (enforces Bearer token and role/owner checks)
const apiResponse = (request, { pathname, searchParams }) => {
    const method = request.method();
    const [, resource, id] = decodeURIComponent(pathname).split('/');

    // Public GET routes
    if (method === 'GET' && resource === 'workers' && !id) {
        return {
            status: 200,
            json: findWorkers(searchParams.get('role'), searchParams.get('filter'))
        };
    }
    if (method === 'GET' && resource === 'worker' && id) {
        const found = WORKERS.find((item) => item._id === id) || null;
        return { status: 200, json: found };
    }
    if (method === 'GET' && resource === 'services' && id) {
        return { status: 200, json: [] };
    }

    // All remaining routes require a valid Firebase ID token
    const caller = parseToken(request);
    if (!caller) return unauthorized;

    const isAdmin = caller.role === 'admin';
    const isOwnerOrAdmin = (email) => isAdmin || caller.email === email;

    if (method === 'POST' && resource === 'messages') {
        if (caller.role !== 'user') return forbidden;
        return { status: 200, json: { insertedId: 'm1' } };
    }
    if ((method === 'POST' || method === 'PUT') && resource === 'users' && !id) {
        const body = request.postDataJSON();
        if (body?.email && body.email !== caller.email) return forbidden;
        return { status: 200, json: { acknowledged: true, insertedId: 'u-new' } };
    }
    if (method === 'PUT' && resource === 'users' && id === 'admin') {
        return isAdmin ? { status: 200, json: { modifiedCount: 1 } } : forbidden;
    }
    if (method !== 'GET') return undefined;

    switch (resource) {
        case 'users':
            if (id) {
                if (!isOwnerOrAdmin(id)) return forbidden;
                return {
                    status: 200,
                    json: ACCOUNTS.find((account) => account.email === id) || null
                };
            }
            return isAdmin ? { status: 200, json: ACCOUNTS } : forbidden;
        case 'workers':
            return isAdmin
                ? { status: 200, json: WORKERS.filter((item) => item.category === id) }
                : forbidden;
        case 'allWorkers':
            return isAdmin ? { status: 200, json: [...WORKERS, ...TO_LETS] } : forbidden;
        case 'allToLets':
            return isAdmin ? { status: 200, json: TO_LETS } : forbidden;
        case 'toLets':
            if (searchParams.get('status') === 'Pending') {
                return isAdmin ? { status: 200, json: [] } : forbidden;
            }
            if (!isOwnerOrAdmin(searchParams.get('email'))) return forbidden;
            return {
                status: 200,
                json: TO_LETS.filter((item) => item.email === searchParams.get('email'))
            };
        case 'hired':
            if (!isOwnerOrAdmin(searchParams.get('email'))) return forbidden;
            return {
                status: 200,
                json: HIRED.filter((item) => item.customerEmail === searchParams.get('email'))
            };
        case 'allHiredWorkers':
            return isAdmin ? { status: 200, json: HIRED } : forbidden;
        case 'work':
            if (!isOwnerOrAdmin(searchParams.get('email'))) return forbidden;
            return {
                status: 200,
                json: searchParams.get('email') === 'worker@urban.test' ? HIRED : []
            };
        case 'applications':
            return isAdmin
                ? {
                      status: 200,
                      json: [
                          {
                              ...WORKERS[2],
                              _id: 'a1',
                              name: 'Applicant',
                              applicationStatus: 'applied'
                          }
                      ]
                  }
                : forbidden;
        case 'messages':
            return isAdmin ? { status: 200, json: [] } : forbidden;
        default:
            return undefined;
    }
};

const mockNetwork = async (context, appOrigin, unexpected, apiRequests) => {
    await context.route('**/*', async (route) => {
        const request = route.request();
        const url = new URL(request.url());

        if (url.origin === appOrigin) return route.continue();
        if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });

        if (url.origin === API_ORIGIN) {
            const response = apiResponse(request, url);
            if (response !== undefined) {
                if (apiRequests) {
                    apiRequests.push({
                        method: request.method(),
                        pathname: url.pathname,
                        search: url.search,
                        hasAuth: Boolean(request.headers().authorization?.startsWith('Bearer ')),
                        status: response.status
                    });
                }
                return route.fulfill({ headers: CORS, ...response });
            }
        }
        if (url.hostname === 'identitytoolkit.googleapis.com') {
            const response = firebaseResponse(url, request.postDataJSON());
            if (response) return route.fulfill({ headers: CORS, ...response });
        }
        if (url.hostname === 'i.ibb.co') {
            return route.fulfill({ contentType: 'image/svg+xml', body: IMAGE });
        }
        // Third-party tags in index.html: the Font Awesome kit and the Lobster font
        if (url.hostname === 'kit.fontawesome.com') {
            return route.fulfill({ headers: CORS, contentType: 'text/javascript', body: '' });
        }
        if (url.hostname === 'fonts.googleapis.com') {
            return route.fulfill({ contentType: 'text/css', body: '' });
        }

        unexpected.push(`request without a mock: ${request.method()} ${url}`);
        return route.abort();
    });
};

// Put a Firebase session in the browser storage, as after an earlier login.
const seedSession = async (page, role) => {
    const email = `${role}@urban.test`;
    const user = {
        uid: email,
        email,
        emailVerified: true,
        displayName: `Test ${role}`,
        isAnonymous: false,
        providerData: [],
        stsTokenManager: {
            refreshToken: `refresh-${email}`,
            accessToken: idToken(email),
            expirationTime: Date.now() + 3600 * 1000
        },
        createdAt: '1700000000000',
        lastLoginAt: '1700000000000',
        apiKey: API_KEY,
        appName: '[DEFAULT]'
    };
    await page.addInitScript(
        ([key, value]) => localStorage.setItem(key, value),
        [`firebase:authUser:${API_KEY}:[DEFAULT]`, JSON.stringify(user)]
    );
};

const test = base.extend({
    apiRequests: async ({ context }, provide) => {
        const requests = [];
        await provide(requests);
    },
    // A test adds a RegExp here for each browser error that it expects.
    expectedErrors: [
        async ({ context, page, baseURL, apiRequests }, provide) => {
            const expected = [];
            const errors = [];
            page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
            page.on('console', (message) => {
                if (message.type() === 'error') errors.push(`console.error: ${message.text()}`);
            });
            await mockNetwork(context, new URL(baseURL).origin, errors, apiRequests);
            await provide(expected);
            const isExpected = (error) => expected.some((pattern) => pattern.test(error));
            expect(errors.filter((error) => !isExpected(error))).toEqual([]);
        },
        { auto: true }
    ]
});

export { expect, mockNetwork, PASSWORD, seedSession, test };
