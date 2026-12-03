import Image from "next/image";

type Tone = "active" | "muted" | "default";

const files: Record<string, string> = {
  dashboard: "imgIconsPackDashboard.svg",
  organisations: "imgLeadingIcon.svg",
  employees: "imgLeadingIcon1.svg",
  earnings: "imgLeadingIcon2.svg",
  funding: "imgLeadingIcon3.svg",
  transactions: "imgLeadingIcon4.svg",
  support: "imgLeadingIcon5.svg",
  policies: "imgLeadingIcon6.svg",
  integrations: "imgLeadingIcon7.svg",
  communications: "imgLeadingIcon8.svg",
  team: "imgLeadingIcon9.svg",
  audit: "imgLeadingIcon10.svg",
  settings: "imgLeadingIcon11.svg",
  search: "imgInternalIconSearch.svg",
  chevron: "imgOverviewChevronRight.svg",
  down: "imgIconsPackDown.svg",
  dot: "imgServiceIndicator.svg",
  fundingMark: "imgIconsPackFunding.svg",
  supportMark: "imgIconsPackSupport.svg",
  earningsMark: "imgIconsPackEarnings.svg",
  policiesMark: "imgIconsPackPolicies.svg",
  transactionsMark: "imgIconsPackTransactions.svg",
};

export function Icon({ name, tone = "default", size = 16, className = "" }: { name: keyof typeof files | string; tone?: Tone; size?: number; className?: string }) {
  const file = files[name] ?? files.dashboard;
  const folder = tone === "active" ? "active" : tone === "muted" ? "muted" : "";
  const src = folder ? `/icons/${folder}/${file}` : `/icons/${file}`;
  return <Image src={src} alt="" width={size} height={size} className={className} unoptimized />;
}

export function Wordmark() {
  return <Image src="/icons/imgInternalWordmark.svg" alt="Wageet" width={75} height={24} unoptimized />;
}
