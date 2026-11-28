import Clarity from "@/components/Clarity";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Clarity />
    </>
  );
}
