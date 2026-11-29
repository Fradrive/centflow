import { Suspense } from "react";
import App from "@/components/App";

// A app depende da data de hoje e do armazenamento do telemóvel: corre só no cliente
export default function Home() {
  return (
    <Suspense fallback={null}>
      <App />
    </Suspense>
  );
}
