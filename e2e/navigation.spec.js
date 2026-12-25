import { expect, PASSWORD, seedSession, test } from './fixtures';

const heading = (page, name) => page.getByRole('heading', { name, exact: true });
const mainNav = (page) => page.getByRole('navigation');

// Pages without /services/:service: it crashes in useGetData, also before the upgrade.
const PUBLIC_PAGES = [
    { path: '/', title: 'Services We Provide' },
    { path: '/allServices', title: 'Services We Provide' },
    { path: '/workers', title: 'All Available Workers' },
    { path: '/workers/toLet', title: 'All Available toLet' },
    { path: '/contactUs', title: 'Contact Us' },
    { path: '/login', title: 'Sign In' },
    { path: '/register', title: 'Sign Up' },
    { path: '/no/such/page', title: '404' }
];

test.describe('public pages', () => {
    PUBLIC_PAGES.forEach(({ path, title }) => {
        test(`direct load of ${path}`, async ({ page }) => {
            await page.goto(path);
            await expect(heading(page, title)).toBeVisible();
        });
    });

    test('header links and browser history', async ({ page }) => {
        await page.goto('/');
        await mainNav(page).getByRole('link', { name: 'Services' }).click();
        await expect(page).toHaveURL('/allServices');
        await expect(heading(page, 'Electrician Service')).toBeVisible();

        await mainNav(page).getByRole('link', { name: 'Workers' }).click();
        await expect(page).toHaveURL('/workers');
        await expect(heading(page, 'Rahim')).toBeVisible();

        await mainNav(page).getByRole('link', { name: 'Contact Us' }).click();
        await expect(page).toHaveURL('/contactUs');
        await expect(page.getByPlaceholder('Message')).toBeVisible();

        await page.goBack();
        await expect(page).toHaveURL('/workers');
        await expect(heading(page, 'Rahim')).toBeVisible();
        await page.goForward();
        await expect(page).toHaveURL('/contactUs');
        await expect(page.getByPlaceholder('Message')).toBeVisible();

        await mainNav(page).getByRole('link', { name: 'Home' }).click();
        await expect(page).toHaveURL('/');
        await expect(heading(page, 'Why Choose Us')).toBeVisible();
    });

    test('mobile menu', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/');
        const workers = mainNav(page).getByRole('link', { name: 'Workers' });
        await expect(workers).toBeHidden();
        await page.getByRole('button', { name: 'Open main menu' }).click();
        await workers.click();
        await expect(page).toHaveURL('/workers');
        await expect(heading(page, 'All Available Workers')).toBeVisible();
    });

    test('home banner slider and its link', async ({ page }) => {
        await page.goto('/');
        const slide = page.locator('.slick-active').first();
        await expect(slide).toContainText('Help You Find the perfect Service');
        // The second arrow of the banner has only an icon.
        await page.locator('button:has(.fa-angle-right)').first().click();
        await expect(slide).toContainText('Find the Perfect worker for you');
        await slide.getByRole('link', { name: 'Workers' }).click();
        await expect(page).toHaveURL('/workers');
        await expect(heading(page, 'All Available Workers')).toBeVisible();
    });

    test('scroll shows the animated sections of the home page', async ({ page }) => {
        await page.goto('/');
        const section = page.locator('[data-aos="fade-up-left"]');
        await expect(section).toHaveCSS('opacity', '0');
        await section.scrollIntoViewIfNeeded();
        await expect(section).toHaveCSS('opacity', '1');
        await expect(heading(page, 'Clients Feedback')).toBeVisible();
    });

    test('404 page leads back to the home page', async ({ page }) => {
        await page.goto('/no/such/page');
        await page.getByRole('button', { name: 'Home Page' }).click();
        await expect(page).toHaveURL('/');
        await expect(heading(page, 'Services We Provide')).toBeVisible();
    });
});

test.describe('workers page', () => {
    test('filter and clear', async ({ page }) => {
        await page.goto('/workers');
        await expect(heading(page, 'Salma')).toBeVisible();
        await page.getByRole('button', { name: 'Top Workers' }).click();
        await expect(heading(page, 'Salma')).toBeHidden();
        await expect(heading(page, 'Rahim')).toBeVisible();
        await page.getByRole('button', { name: 'Clear Filter & Search' }).click();
        await expect(heading(page, 'Salma')).toBeVisible();
    });

    test('search for one worker', async ({ page }) => {
        await page.goto('/workers');
        await expect(heading(page, 'Rahim')).toBeVisible();
        await page.getByRole('combobox').click();
        await page.getByRole('option', { name: 'Tareq' }).click();
        await page.getByRole('button', { name: 'Search', exact: true }).click();
        await expect(heading(page, 'Rahim')).toBeHidden();
        await expect(heading(page, 'Tareq')).toBeVisible();
    });

    test('details dialog opens and closes', async ({ page }) => {
        await page.goto('/workers');
        await page.getByRole('button', { name: 'Details' }).first().click();
        const title = heading(page, 'About electrician Rahim');
        await expect(title).toBeVisible();
        await page.getByRole('button', { name: 'Close' }).click();
        await expect(title).toBeHidden();
    });
});

test.describe('login and register', () => {
    test('header Log In link, then the register page and back', async ({ page }) => {
        await page.goto('/');
        await page.getByRole('link', { name: 'Log In' }).click();
        await expect(page).toHaveURL('/login');
        await page.getByRole('button', { name: 'sign up' }).click();
        await expect(page).toHaveURL('/register');
        await expect(heading(page, 'Sign Up')).toBeVisible();
        await page.getByRole('button', { name: 'sign in' }).click();
        await expect(page).toHaveURL('/login');
        await page.getByRole('button', { name: 'Urban Services' }).click();
        await expect(page).toHaveURL('/');
    });

    test('empty login form is not sent', async ({ page }) => {
        await page.goto('/login');
        await page.getByRole('button', { name: 'Sign In' }).click();
        await expect(page.locator('input[name="email"]:invalid')).toBeFocused();
        await expect(page).toHaveURL('/login');
    });

    test('register rejects two different passwords', async ({ page }) => {
        await page.goto('/register');
        await page.locator('input[name="name"]').fill('New User');
        await page.locator('input[name="email"]').fill('new@urban.test');
        await page.locator('input[name="password"]').fill('one');
        await page.locator('input[name="confirmPassword"]').fill('two');
        const dialog = page.waitForEvent('dialog');
        const click = page.getByRole('button', { name: 'Sign UP Now' }).click();
        const alert = await dialog;
        expect(alert.message()).toBe('Password does not matches');
        await alert.accept();
        await click;
        await expect(page).toHaveURL('/register');
    });

    test('wrong password shows the error', async ({ page, expectedErrors }) => {
        // Chromium logs the HTTP 400 answer of Firebase.
        expectedErrors.push(/the server responded with a status of 400/);
        await page.goto('/login');
        await page.locator('input[name="email"]').fill('user@urban.test');
        await page.locator('input[name="password"]').fill('wrong');
        await page.getByRole('button', { name: 'Sign In' }).click();
        await expect(page.getByText('auth/wrong-password')).toBeVisible();
    });

    test('login, user menu, dashboard, reload and logout', async ({ page }) => {
        await page.goto('/login');
        await page.locator('input[name="email"]').fill('worker@urban.test');
        await page.locator('input[name="password"]').fill(PASSWORD);
        await page.getByRole('button', { name: 'Sign In' }).click();
        await expect(page).toHaveURL('/');

        const userMenu = page.getByRole('button', { name: 'Open user menu' });
        await expect(userMenu).toContainText('Test worker');
        await userMenu.click();
        await expect(page.getByText('Logged In as worker')).toBeVisible();
        await page.getByRole('menuitem', { name: 'Dashboard' }).click();
        await expect(page).toHaveURL('/workerDashboard');
        await expect(heading(page, 'workerDashboard')).toBeVisible();

        await page.goto('/contactUs');
        await userMenu.click();
        await page.getByRole('menuitem', { name: 'Log out' }).click();
        await expect(page.getByRole('link', { name: 'Log In' })).toBeVisible();
    });
});

test.describe('protected pages', () => {
    test('/hire/:id without a login leads to the login page', async ({ page }) => {
        await page.goto('/hire/w1');
        await expect(page).toHaveURL('/login');
        await expect(heading(page, 'Sign In')).toBeVisible();
    });

    test('a worker cannot open the admin dashboard', async ({ page }) => {
        await seedSession(page, 'worker');
        await page.goto('/adminDashboard/customers');
        await expect(page).toHaveURL('/login');
    });
});

test.describe('user menu for each role', () => {
    ['user', 'worker', 'admin'].forEach((role) => {
        test(`${role}: keyboard use of the menu`, async ({ page }) => {
            await seedSession(page, role);
            await page.goto('/contactUs');
            const userMenu = page.getByRole('button', { name: 'Open user menu' });
            await expect(userMenu).toContainText(`Test ${role}`);
            await userMenu.press('Enter');
            await expect(page.getByText(`Logged In as ${role}`)).toBeVisible();
            await expect(page.getByRole('menuitem')).toHaveText(['Dashboard', 'Log out']);
            await page.keyboard.press('Escape');
            await expect(page.getByRole('menuitem')).toHaveCount(0);
        });
    });
});

test.describe('pages behind the login', () => {
    const openSidebar = (page) => page.locator('svg.cursor-pointer').click();
    const followSidebar = async (page, [first, ...rest]) => {
        if (!first) return;
        const { link, path, content } = first;
        await page
            .getByRole('complementary')
            .getByRole('link', { name: link, exact: true })
            .click();
        await expect(page).toHaveURL(path);
        await expect(content).toBeVisible();
        await followSidebar(page, rest);
    };
    const cell = (page, name) => page.getByRole('cell', { name, exact: true }).first();

    test('user dashboard', async ({ page }) => {
        // The start page /userDashboard crashes in useGetData, also before the upgrade.
        await seedSession(page, 'user');
        await page.goto('/userDashboard/hired');
        await openSidebar(page);
        await followSidebar(page, [
            {
                link: 'Request Pending',
                path: '/userDashboard/requestPending',
                content: cell(page, 'Salma')
            },
            {
                link: 'Became Worker',
                path: '/userDashboard/became-worker',
                content: heading(page, 'Became Worker')
            },
            {
                link: 'Post ToLet',
                path: '/userDashboard/post-toLet',
                content: heading(page, 'Post To-Let')
            },
            { link: 'Hired', path: '/userDashboard/hired', content: cell(page, 'Rahim') }
        ]);
        await page.getByRole('button', { name: 'Exit' }).click();
        await expect(page).toHaveURL('/');
    });

    test('worker dashboard', async ({ page }) => {
        await seedSession(page, 'worker');
        await page.goto('/workerDashboard');
        await openSidebar(page);
        await followSidebar(page, [
            {
                link: 'Current Works',
                path: '/workerDashboard/current-works',
                content: cell(page, 'Test User')
            },
            {
                link: 'All Works',
                path: '/workerDashboard/all-works',
                content: cell(page, 'Test User')
            },
            {
                link: 'Work Request',
                path: '/workerDashboard/work-request',
                content: cell(page, 'Test User')
            }
        ]);
    });

    test('admin dashboard', async ({ page, expectedErrors }) => {
        // AdminAllBookings calls then() on the result of setState, also before the upgrade.
        expectedErrors.push(/Cannot read properties of undefined \(reading 'then'\)/);
        await seedSession(page, 'admin');
        await page.goto('/adminDashboard');
        await expect(heading(page, 'Employee Busy')).toBeVisible();
        await openSidebar(page);
        await followSidebar(page, [
            {
                link: 'Make Admin',
                path: '/adminDashboard/make-admin',
                content: page.getByPlaceholder('email')
            },
            {
                link: 'Customers',
                path: '/adminDashboard/customers',
                content: cell(page, 'worker@urban.test')
            },
            {
                link: 'Worker Requests',
                path: '/adminDashboard/worker-requests',
                content: cell(page, 'Applicant')
            },
            {
                link: 'Available Workers',
                path: '/adminDashboard/available-workers',
                content: cell(page, 'Rahim')
            },
            {
                link: 'Busy Workers',
                path: '/adminDashboard/busy-workers',
                content: cell(page, 'Salma')
            }
        ]);
    });

    ['post-toLet', 'add-worker', 'add-service'].forEach((name) => {
        test(`admin form ${name}`, async ({ page }) => {
            await seedSession(page, 'admin');
            await page.goto(`/adminDashboard/${name}`);
            await expect(page.getByRole('combobox').first()).toBeVisible();
        });
    });

    test('admin list of to-lets', async ({ page }) => {
        await seedSession(page, 'admin');
        await page.goto('/adminDashboard/workers/toLets');
        await expect(cell(page, 'Nadia')).toBeVisible();
    });

    test('a user sends a contact message', async ({ page }) => {
        await seedSession(page, 'user');
        await page.goto('/contactUs');
        await page.getByPlaceholder('Name').fill('Test User');
        await page.getByPlaceholder('Email').fill('user@urban.test');
        await page.getByPlaceholder('Message').fill('Hello');
        await page.getByRole('button', { name: 'Send' }).click();
        await expect(page.getByText('Message Sent Successfully')).toBeVisible();
    });
});

test.describe('role-based API authorization', () => {
    const ADMIN_PATHS = [
        '/users',
        '/allWorkers',
        '/applications',
        '/allToLets',
        '/allHiredWorkers'
    ];

    test('guest page loads send no admin or unauthorized requests', async ({
        page,
        apiRequests
    }) => {
        await page.goto('/');
        await expect(heading(page, 'Services We Provide')).toBeVisible();
        await page.goto('/workers');
        await expect(heading(page, 'Rahim')).toBeVisible();
        await page.goto('/contactUs');
        await expect(heading(page, 'Contact Us')).toBeVisible();

        const adminCalls = apiRequests.filter((req) => ADMIN_PATHS.includes(req.pathname));
        expect(adminCalls).toEqual([]);
        const unauthorizedCalls = apiRequests.filter(
            (req) => req.status === 401 || req.status === 403
        );
        expect(unauthorizedCalls).toEqual([]);
    });

    test('user sees hired data with Bearer token and sends no admin requests', async ({
        page,
        apiRequests
    }) => {
        await seedSession(page, 'user');
        await page.goto('/userDashboard/hired');
        await expect(page.getByRole('cell', { name: 'Rahim', exact: true }).first()).toBeVisible();

        const hiredCall = apiRequests.find((req) => req.pathname === '/hired');
        expect(hiredCall).toMatchObject({ hasAuth: true, status: 200 });
        const adminCalls = apiRequests.filter((req) => ADMIN_PATHS.includes(req.pathname));
        expect(adminCalls).toEqual([]);
    });

    test('worker sees assigned works with Bearer token and sends no admin requests', async ({
        page,
        apiRequests
    }) => {
        await seedSession(page, 'worker');
        await page.goto('/workerDashboard/current-works');
        await expect(
            page.getByRole('cell', { name: 'Test User', exact: true }).first()
        ).toBeVisible();

        const workCall = apiRequests.find((req) => req.pathname === '/work');
        expect(workCall).toMatchObject({ hasAuth: true, status: 200 });
        const adminCalls = apiRequests.filter((req) => ADMIN_PATHS.includes(req.pathname));
        expect(adminCalls).toEqual([]);
    });

    test('admin sees customers, workers, applications and to-lets with Bearer token', async ({
        page,
        apiRequests
    }) => {
        await seedSession(page, 'admin');
        await page.goto('/adminDashboard/customers');
        await expect(
            page.getByRole('cell', { name: 'worker@urban.test', exact: true }).first()
        ).toBeVisible();

        ['/users', '/allWorkers', '/applications', '/allToLets'].forEach((pathname) => {
            expect(apiRequests.find((req) => req.pathname === pathname)).toMatchObject({
                hasAuth: true,
                status: 200
            });
        });
    });

    test('register sends POST /users with a Bearer token', async ({ page, apiRequests }) => {
        await page.goto('/register');
        await page.locator('input[name="name"]').fill('Brand New');
        await page.locator('input[name="email"]').fill('brandnew@urban.test');
        await page.locator('input[name="password"]').fill(PASSWORD);
        await page.locator('input[name="confirmPassword"]').fill(PASSWORD);
        await page.getByRole('button', { name: 'Sign UP Now' }).click();
        await expect(page).toHaveURL('/');
        await expect
            .poll(() =>
                apiRequests.find((req) => req.method === 'POST' && req.pathname === '/users')
            )
            .toMatchObject({ hasAuth: true, status: 200 });
    });
});
