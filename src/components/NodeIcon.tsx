import type { NodeKind } from "../types/scenario";

export const KIND_LABELS: Record<NodeKind, string> = {
  client: "クライアント",
  server: "サーバー",
  l2switch: "L2スイッチ",
  l3switch: "L3スイッチ",
  router: "ルーター",
  firewall: "ファイアウォール",
  proxy: "プロキシ",
  vpnGateway: "VPNゲートウェイ",
  accessPoint: "無線AP",
  dnsServer: "DNSサーバー",
  dhcpServer: "DHCPサーバー",
  authServer: "認証サーバー",
  printer: "プリンタ",
  fileServer: "ファイルサーバー",
  internet: "インターネット",
  cloudService: "クラウド",
};

/** 24x24 の線画アイコン。x,y は左上。 */
export function NodeIcon({ kind, x, y }: { kind: NodeKind; x: number; y: number }) {
  return (
    <g
      transform={`translate(${x},${y})`}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {glyph(kind)}
    </g>
  );
}

function serverRack(tag?: string) {
  return (
    <>
      <rect x="4" y="3" width="16" height="7" rx="1.5" />
      <rect x="4" y="13" width="16" height="7" rx="1.5" />
      <circle cx="7.5" cy="6.5" r="0.6" fill="currentColor" />
      <circle cx="7.5" cy="16.5" r="0.6" fill="currentColor" />
      {tag && (
        <text x="15" y="18.6" fontSize="6.5" textAnchor="middle" stroke="none" fill="currentColor" fontWeight="700">
          {tag}
        </text>
      )}
    </>
  );
}

function glyph(kind: NodeKind) {
  switch (kind) {
    case "client":
      return (
        <>
          <rect x="3" y="4" width="18" height="12" rx="1.5" />
          <path d="M9 20h6M12 16v4" />
        </>
      );
    case "server":
      return serverRack();
    case "dnsServer":
      return serverRack("D");
    case "dhcpServer":
      return serverRack("H");
    case "authServer":
      return serverRack("A");
    case "fileServer":
      return (
        <>
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <path d="M7 12h10M7 15h6" />
        </>
      );
    case "l2switch":
      return (
        <>
          <rect x="2.5" y="8" width="19" height="8" rx="1.5" />
          <path d="M6 12h.01M9 12h.01M12 12h.01M15 12h.01M18 12h.01" strokeWidth={2.4} />
        </>
      );
    case "l3switch":
      return (
        <>
          <rect x="2.5" y="8" width="19" height="8" rx="1.5" />
          <path d="M6 12h6M9.5 10l2.5 2-2.5 2M18 12h-4" />
          <path d="M12 4v4M12 16v4" />
        </>
      );
    case "router":
      return (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M8 9.5h7m-2-2 2 2-2 2M16 14.5H9m2-2-2 2 2 2" />
        </>
      );
    case "firewall":
      return (
        <>
          <rect x="3" y="5" width="18" height="14" rx="1" />
          <path d="M3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19" />
        </>
      );
    case "proxy":
      return (
        <>
          <circle cx="5" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
          <rect x="9" y="8" width="6" height="8" rx="1" />
          <path d="M7 12h2M15 12h2" />
        </>
      );
    case "vpnGateway":
      return (
        <>
          <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />
          <rect x="9" y="11" width="6" height="5" rx="0.8" />
          <path d="M10 11V9.5a2 2 0 0 1 4 0V11" />
        </>
      );
    case "accessPoint":
      return (
        <>
          <path d="M5 9a10 10 0 0 1 14 0M8 12a6 6 0 0 1 8 0" />
          <circle cx="12" cy="15" r="1" fill="currentColor" />
          <rect x="6" y="18" width="12" height="3" rx="1" />
        </>
      );
    case "printer":
      return (
        <>
          <path d="M7 9V3h10v6" />
          <rect x="3" y="9" width="18" height="8" rx="1.5" />
          <rect x="7" y="14" width="10" height="7" />
        </>
      );
    case "internet":
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" />
        </>
      );
    case "cloudService":
      return <path d="M7 18h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z" />;
  }
}
