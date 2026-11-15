import type DodoPayments from "dodopayments";

type PortalSdk = Pick<DodoPayments, "customers">;

export async function createBillingPortalSession(
  client: PortalSdk,
  input: { customerId: string; appUrl: string },
): Promise<string> {
  const session = await client.customers.customerPortal.create(input.customerId, {
    return_url: new URL("/dashboard/account/billing", input.appUrl).toString(),
    send_email: false,
  });
  return session.link;
}
