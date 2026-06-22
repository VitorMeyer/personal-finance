import { NewAccountClient } from "@/components/accounts/NewAccountClient";

export default function NewSettingsAccountPage() {
  return (
    <main className="page">
      <div className="formPage">
        <h1>Nova conta</h1>
        <NewAccountClient />
      </div>
    </main>
  );
}
