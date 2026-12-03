export type Level = "Entry-IT担当基礎" | "Standard-現場切り分け";

export type Domain =
  | "IP_ROUTING"
  | "DNS_DHCP"
  | "L2_WIFI_PHYSICAL"
  | "VPN_FIREWALL_PROXY"
  | "AUTH_ENDPOINT_PERIPHERAL"
  | "SECURITY";

export type NodeKind =
  | "client"
  | "server"
  | "l2switch"
  | "l3switch"
  | "router"
  | "firewall"
  | "proxy"
  | "vpnGateway"
  | "accessPoint"
  | "dnsServer"
  | "dhcpServer"
  | "authServer"
  | "printer"
  | "fileServer"
  | "internet"
  | "cloudService";

export type LinkType =
  | "ethernet"
  | "trunk"
  | "wifi"
  | "vpnTunnel"
  | "wan"
  | "logical";

export interface ScenarioNode {
  id: string;
  label: string;
  kind: NodeKind;
  segment: string;
  specs?: Record<string, string>;
}

export interface ScenarioEdge {
  id: string;
  source: string;
  target: string;
  linkType: LinkType;
  notes?: string;
}

export interface Choice {
  id: string;
  label: string;
  isOptimal: boolean;
  impactWarning?: string;
  explanation: string;
}

export interface Step {
  stepNumber: number;
  title: string;
  symptomObserved: string;
  affectedNodeIds: string[];
  affectedEdgeIds: string[];
  checkPrompt: string;
  choices: Choice[];
  /** 「くわしい解説」：このステップで使う用語やしくみの説明。正解したあとに表示する。 */
  detail?: string;
  keyTakeaway: string;
}

export interface Scenario {
  id: string;
  title: string;
  level: Level;
  domains: Domain[];
  overview: string;
  nodes: ScenarioNode[];
  edges: ScenarioEdge[];
  steps: Step[];
}

export interface ScenarioIndexEntry {
  id: string;
  title: string;
  level: Level;
  domains: Domain[];
  file: string;
}

export const LEVELS: readonly Level[] = ["Entry-IT担当基礎", "Standard-現場切り分け"];

export const DOMAINS: readonly Domain[] = [
  "IP_ROUTING",
  "DNS_DHCP",
  "L2_WIFI_PHYSICAL",
  "VPN_FIREWALL_PROXY",
  "AUTH_ENDPOINT_PERIPHERAL",
  "SECURITY",
];

export const NODE_KINDS: readonly NodeKind[] = [
  "client",
  "server",
  "l2switch",
  "l3switch",
  "router",
  "firewall",
  "proxy",
  "vpnGateway",
  "accessPoint",
  "dnsServer",
  "dhcpServer",
  "authServer",
  "printer",
  "fileServer",
  "internet",
  "cloudService",
];

export const LINK_TYPES: readonly LinkType[] = [
  "ethernet",
  "trunk",
  "wifi",
  "vpnTunnel",
  "wan",
  "logical",
];

export const DOMAIN_LABELS: Record<Domain, string> = {
  IP_ROUTING: "IP・ルーティング",
  DNS_DHCP: "DNS・DHCP",
  L2_WIFI_PHYSICAL: "L2・無線・物理",
  VPN_FIREWALL_PROXY: "VPN・FW・プロキシ",
  AUTH_ENDPOINT_PERIPHERAL: "認証・端末・周辺機器",
  SECURITY: "セキュリティ",
};
