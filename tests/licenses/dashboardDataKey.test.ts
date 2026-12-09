import assert from "node:assert/strict"
import test, { mock } from "node:test"
import { createLicenseDashboardDataKey, fetchLicenseDashboard } from "../../src/lib/licenses/client"

test("modal routes share the data key of the page beneath them", () => {
    const customerKey = createLicenseDashboardDataKey("/de/licenses/customer/1")
    assert.equal(createLicenseDashboardDataKey("/de/licenses/customer/1/edit"), customerKey)

    const licenseKey = createLicenseDashboardDataKey("/de/licenses/customer/1/license/2")
    for (const modal of ["edit", "billing", "upgrade"]) {
        assert.equal(createLicenseDashboardDataKey(`/de/licenses/customer/1/license/2/${modal}`), licenseKey)
    }
})

test("the data key changes only with the view, customer, or license", () => {
    const dashboard = createLicenseDashboardDataKey("/de/licenses")
    const customer = createLicenseDashboardDataKey("/de/licenses/customer/1")
    const otherCustomer = createLicenseDashboardDataKey("/de/licenses/customer/3")
    const license = createLicenseDashboardDataKey("/de/licenses/customer/1/license/2")
    const otherLicense = createLicenseDashboardDataKey("/de/licenses/customer/1/license/4")

    assert.equal(new Set([dashboard, customer, otherCustomer, license, otherLicense]).size, 5)
    assert.equal(createLicenseDashboardDataKey("/en/licenses/customer/1"), customer)
    assert.equal(createLicenseDashboardDataKey(`/de/licenses/customer/${encodeURIComponent("gid://crater/Customer/1")}`), customer)
})

test("the dashboard request carries exactly the scope of the data key", async () => {
    const requestedUrls: string[] = []
    const fetchMock = mock.method(globalThis, "fetch", async (url: unknown) => {
        requestedUrls.push(String(url))
        return Response.json({ customers: [], licenses: [] })
    })
    try {
        await fetchLicenseDashboard(createLicenseDashboardDataKey("/de/licenses/customer/1/license/2/billing"), { origin: "https://example.test" })
        await fetchLicenseDashboard(createLicenseDashboardDataKey("/de/licenses"), { origin: "https://example.test" })
        await fetchLicenseDashboard(createLicenseDashboardDataKey("/de/licenses/customer/1"), {
            origin: "https://example.test",
            pagination: { cursor: "abc", resource: "licenses" },
        })
        await fetchLicenseDashboard(createLicenseDashboardDataKey("/de/licenses/customer/1"), { includeNavigation: false, origin: "https://example.test" })
    } finally {
        fetchMock.mock.restore()
    }

    const [license, dashboard, customerPage, customerWithoutNavigation] = requestedUrls.map((url) => new URL(url))
    assert.equal(license.pathname, "/api/crater/licenses")
    assert.deepEqual(Object.fromEntries(license.searchParams), {
        view: "license",
        customerId: "gid://crater/Customer/1",
        licenseId: "gid://crater/Subscription/2",
    })
    assert.equal(dashboard.search, "")
    assert.deepEqual(Object.fromEntries(customerPage.searchParams), {
        view: "customer",
        customerId: "gid://crater/Customer/1",
        licenseAfter: "abc",
        includeNavigation: "false",
    })
    assert.deepEqual(Object.fromEntries(customerWithoutNavigation.searchParams), {
        view: "customer",
        customerId: "gid://crater/Customer/1",
        includeNavigation: "false",
    })
})
