/**
 * 新人研修コース。章ごとに、取り組むシナリオと、覚えておきたい用語を決める。
 * シナリオは書いた順に取り組むのがおすすめ（前の章を終えていなくても進められる）。
 */
export interface CourseChapter {
  id: string;
  title: string;
  /** この章を終えたら、できるようになっていること */
  goals: string[];
  scenarioIds: string[];
  /** この章で覚える用語（用語集の ID）。用語クイズの出題範囲にもなる */
  termIds: string[];
}

export const COURSE_TITLE = "新人研修コース";

export const COURSE: CourseChapter[] = [
  {
    id: "ch1",
    title: "第1章 身近なトラブルから始める",
    goals: [
      "「誰が・いつから・どこで」困っているかを最初に確かめられる",
      "1人だけの問題か、みんなの問題かで、確かめる場所を変えられる",
      "サインイン・印刷・ケーブルなど、よくある問い合わせに落ち着いて答えられる",
    ],
    scenarioIds: [
      "auth-capslock-01",
      "printer-default-01",
      "l2-cable-unplugged-01",
      "wifi-password-changed-01",
      "folder-permission-01",
      "auth-mfa-newphone-01",
    ],
    termIds: ["caps-lock", "default-printer", "link-lamp", "ssid", "access-right", "mfa", "account-lock"],
  },
  {
    id: "ch2",
    title: "第2章 セキュリティの基本",
    goals: [
      "あやしいメールや画面に気づき、自分で判断せずに報告できる",
      "パスワードや管理者の権限を、頼まれても渡さない理由を説明できる",
      "紛失やウイルスの警告のとき、最初にすることを言える",
    ],
    scenarioIds: [
      "sec-phishing-mail-01",
      "sec-fake-warning-01",
      "sec-bank-change-mail-01",
      "sec-admin-password-01",
      "sec-lost-laptop-01",
      "sec-av-detected-01",
      "sec-public-link-01",
    ],
    termIds: ["phishing", "support-scam", "bec", "social-engineering", "least-privilege", "encryption", "mdm", "extension", "incident-response"],
  },
  {
    id: "ch3",
    title: "第3章 IPアドレスとネットワークの基礎",
    goals: [
      "ipconfig と ping で、PCの設定と、どこまで届くかを確かめられる",
      "IPアドレス・サブネットマスク・デフォルトゲートウェイの役割を説明できる",
      "「同じネットワークには届くが、別のネットワークには届かない」ときに疑う場所が分かる",
    ],
    scenarioIds: ["ip-gateway-01", "ip-subnet-mask-01", "ip-home-static-01", "ip-conflict-01", "ip-wan-down-01"],
    termIds: ["ip-address", "subnet", "default-gateway", "router", "l3switch", "ping", "ipconfig", "tracert", "apipa", "ip-conflict", "wan"],
  },
  {
    id: "ch4",
    title: "第4章 名前解決とアドレスの配布（DNS・DHCP）",
    goals: [
      "「IPでは届くのに名前では届かない」ときに DNS を疑える",
      "nslookup で名前が正しく引けているかを確かめられる",
      "DHCP でアドレスが配られるしくみと、配られないときの症状が分かる",
    ],
    scenarioIds: [
      "dns-name-resolution-01",
      "dns-url-typo-01",
      "dns-hosts-file-01",
      "dns-server-down-01",
      "dhcp-rogue-router-01",
      "dhcp-guest-pool-01",
    ],
    termIds: ["dns", "nslookup", "dns-cache", "hosts", "dhcp", "dhcp-scope", "dhcp-lease", "dhcp-reservation"],
  },
  {
    id: "ch5",
    title: "第5章 有線LANと無線LAN",
    goals: [
      "リンクランプやケーブル、つないでいるポートから、物理的な原因を確かめられる",
      "VLAN で、同じスイッチでも別のネットワークに分かれることを説明できる",
      "無線がつながらない・遅いときに、電波・SSID・周りの機器を順に確かめられる",
    ],
    scenarioIds: ["l2-port-vlan-01", "l2-cable-speed-01", "wifi-guest-ssid-01", "wifi-weak-signal-01", "wifi-microwave-01", "printer-after-outage-01"],
    termIds: ["l2switch", "vlan", "link-lamp", "access-point", "ssid", "wifi-band", "printer-driver"],
  },
  {
    id: "ch6",
    title: "第6章 VPN・ファイアウォール・プロキシ",
    goals: [
      "在宅勤務のトラブルを、自宅のネット・VPN・社内のどこの問題かに分けて考えられる",
      "ファイアウォールやプロキシが、通信を止めることがあると説明できる",
      "証明書の期限切れのように、全員に同時に起きる問題に気づける",
    ],
    scenarioIds: ["vpn-home-internet-01", "vpn-hotel-wifi-01", "vpn-cert-expired-01", "vpn-fw-rule-01", "proxy-blocked-share-01"],
    termIds: ["vpn", "vpn-gateway", "firewall", "proxy", "url-filter", "certificate", "captive-portal"],
  },
  {
    id: "ch7",
    title: "第7章 応用① 社内ネットワークの切り分け",
    goals: [
      "行きと帰りの経路の両方を確かめられる",
      "変更作業のあとに起きた問題を、変更内容から順に疑える",
      "ループや給電不足のように、ネットワーク全体に響く問題の止め方が分かる",
    ],
    scenarioIds: [
      "ip-return-route-02",
      "ip-new-floor-fw-02",
      "dhcp-scope-02",
      "dns-sync-migration-02",
      "wifi-trunk-vlan-02",
      "l2-loop-02",
      "l2-poe-budget-02",
    ],
    termIds: ["routing-table", "trunk", "loop", "broadcast-storm", "poe", "dhcp-scope"],
  },
  {
    id: "ch8",
    title: "第8章 応用② 外とのつながりと、セキュリティ事故",
    goals: [
      "VPN・プロキシ・ファイアウォールが重なった問題を、1つずつ切り分けられる",
      "認証の失敗が続くとき、時刻やロックなど複数の原因を考えられる",
      "セキュリティ事故のとき、被害を広げない行動と、報告の順番が分かる",
    ],
    scenarioIds: [
      "proxy-url-filter-02",
      "vpn-dns-name-02",
      "vpn-home-subnet-02",
      "fw-idle-timeout-02",
      "account-lockout-02",
      "pc-clock-skew-02",
      "sec-ransomware-02",
      "sec-vpn-vuln-02",
      "sec-password-spray-02",
    ],
    termIds: ["session-timeout", "keepalive", "time-sync", "ransomware", "backup", "vulnerability", "password-spray", "defense-in-depth"],
  },
];
