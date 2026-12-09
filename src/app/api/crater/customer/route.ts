import { CRATER_ERROR_FIELDS, craterJson, runCraterResourceMutation, withCraterSession } from "@/lib/crater/api.server"
import { prepareCustomerPaymentMethodRemoval } from "@/lib/crater/customerPaymentMethods.server"
import { readCustomerCreateRequest, readCustomerDeleteRequest, readCustomerUpdateRequest } from "@/lib/crater/customer/requests.server"
import { CUSTOMER_FIELDS, loadCurrentCustomer, normalizeCustomer } from "@/lib/crater/customer/customerList.server"
import type { Mutation, MutationCustomersCreateArgs, MutationCustomersDeleteArgs, MutationCustomersUpdateArgs } from "@code0-tech/crater-graphql-types"
import { gql, type TypedDocumentNode } from "@apollo/client"

export const runtime = "nodejs"

type CustomersCreateData = Pick<Mutation, "customersCreate">
type CustomersCreateVariables = MutationCustomersCreateArgs
type CustomersUpdateData = Pick<Mutation, "customersUpdate">
type CustomersUpdateVariables = MutationCustomersUpdateArgs
type CustomersDeleteData = Pick<Mutation, "customersDelete">
type CustomersDeleteVariables = MutationCustomersDeleteArgs

const CUSTOMERS_CREATE: TypedDocumentNode<CustomersCreateData, CustomersCreateVariables> = gql`
    mutation CustomersCreate($input: CustomersCreateInput!) {
        customersCreate(input: $input) {
            customer {
                ...CustomerFields
            }
            errors {
                ...CraterErrorFields
            }
        }
    }
    ${CUSTOMER_FIELDS}
    ${CRATER_ERROR_FIELDS}
`

const CUSTOMERS_UPDATE: TypedDocumentNode<CustomersUpdateData, CustomersUpdateVariables> = gql`
    mutation CustomersUpdate($input: CustomersUpdateInput!) {
        customersUpdate(input: $input) {
            customer {
                ...CustomerFields
            }
            errors {
                ...CraterErrorFields
            }
        }
    }
    ${CUSTOMER_FIELDS}
    ${CRATER_ERROR_FIELDS}
`

// Only the id is selected: the customer no longer exists once the payload is built, so nothing beyond it is read back.
const CUSTOMERS_DELETE: TypedDocumentNode<CustomersDeleteData, CustomersDeleteVariables> = gql`
    mutation CustomersDelete($input: CustomersDeleteInput!) {
        customersDelete(input: $input) {
            customer {
                id
            }
            errors {
                ...CraterErrorFields
            }
        }
    }
    ${CRATER_ERROR_FIELDS}
`

export const GET = withCraterSession({ log: "Crater customer list error", error: "Could not load Crater customers.", rateLimit: "dashboard" }, async (_request, token) => {
    const current = await loadCurrentCustomer(token)
    if (!current) return craterJson({ error: "The Crater session has no authenticated user." }, 401)
    return craterJson({ customers: current.customer ? [current.customer] : [] })
})

export const POST = withCraterSession({ log: "Crater customer creation error", error: "Could not create Crater customer.", rateLimit: "customer" }, async (request, token) => {
    const parsed = await readCustomerCreateRequest(request)
    if (parsed.response) return parsed.response
    return runCraterResourceMutation(token, CUSTOMERS_CREATE, { input: parsed.data }, (data) => data.customersCreate, {
        rejectionMessage: "Crater could not create the customer.",
        selectResource: (payload) => payload.customer,
        missingResourceMessage: "Crater returned no customer.",
        respond: (customer) => craterJson(normalizeCustomer(customer), 201),
    })
})

export const PATCH = withCraterSession({ log: "Crater customer update error", error: "Could not update Crater customer.", rateLimit: "customer" }, async (request, token) => {
    const parsed = await readCustomerUpdateRequest(request)
    if (parsed.response) return parsed.response
    const { input, removePaymentMethodId } = parsed.data
    if (removePaymentMethodId !== undefined) {
        const removal = await prepareCustomerPaymentMethodRemoval(token, input.id, removePaymentMethodId)
        if (removal.response) return removal.response
        Object.assign(input, removal.input)
    }
    return runCraterResourceMutation(token, CUSTOMERS_UPDATE, { input }, (data) => data.customersUpdate, {
        rejectionMessage: "Crater could not update the customer.",
        selectResource: (payload) => payload.customer,
        missingResourceMessage: "Crater returned no updated customer.",
        respond: (customer) => craterJson(normalizeCustomer(customer)),
    })
})

// A Sagittarius user can only be deleted once no customer is linked to it, so the dashboard has to offer this.
export const DELETE = withCraterSession({ log: "Crater customer deletion error", error: "Could not delete Crater customer.", rateLimit: "customer" }, async (request, token) => {
    const parsed = await readCustomerDeleteRequest(request)
    if (parsed.response) return parsed.response
    return runCraterResourceMutation(token, CUSTOMERS_DELETE, { input: parsed.data }, (data) => data.customersDelete, {
        rejectionMessage: "Crater could not delete the customer.",
        selectResource: (payload) => payload.customer,
        missingResourceMessage: "Crater returned no deleted customer.",
        respond: (customer) => craterJson({ id: customer.id }),
    })
})
