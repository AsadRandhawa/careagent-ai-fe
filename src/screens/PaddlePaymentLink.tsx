import * as React from "react";
import { openPaddleTransaction } from "../paddle";

interface PaddlePaymentLinkProps {
  transactionId: string;
}

export const PaddlePaymentLink = ({ transactionId }: PaddlePaymentLinkProps) => {
  const [error, setError] = React.useState("");
  const [opened, setOpened] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    openPaddleTransaction(transactionId)
      .then(() => {
        if (active) setOpened(true);
      })
      .catch(err => {
        if (active) {
          setError(err instanceof Error ? err.message : "Paddle checkout could not be opened.");
        }
      });
    return () => {
      active = false;
    };
  }, [transactionId]);

  return (
    <main className="min-h-screen bg-bg flex items-center justify-center p-6">
      <section className="max-w-md w-full rounded-2xl border border-border-faint bg-surface p-8 text-center shadow-xl">
        <h1 className="text-xl font-black text-text-primary">Secure Paddle checkout</h1>
        <p className="mt-3 text-sm text-text-muted" role={error ? "alert" : "status"}>
          {error
            ? `Unable to open checkout: ${error}`
            : opened
              ? "Checkout is open in the secure Paddle window."
              : "Opening your secure checkout..."}
        </p>
        {error && (
          <a href="/" className="mt-6 inline-block text-sm font-semibold text-brand hover:underline">
            Return to CareAgent
          </a>
        )}
      </section>
    </main>
  );
};
