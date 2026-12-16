import { HospitalReceiveView } from "../hospital/HospitalReceiveView";

interface ReceivePageProps {
  onNavigate: (path: string) => void;
}

export function ReceivePage({ onNavigate }: ReceivePageProps) {
  return <HospitalReceiveView onNavigate={onNavigate} />;
}
