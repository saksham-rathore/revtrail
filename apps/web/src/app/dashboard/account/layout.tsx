import { AccountFrame } from "@/components/dashboard/account/account-frame";

export default function AccountLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AccountFrame>{children}</AccountFrame>;
}
