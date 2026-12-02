import { describe, expect, it } from "vitest";
import { emptyStore } from "./progressStore";
import { recommendScenarios, weakDomains } from "./weakDomains";
import type { ScenarioIndexEntry } from "../types/scenario";

function stats(entries: Partial<Record<string, [number, number]>>) {
  const s = emptyStore();
  for (const [d, v] of Object.entries(entries)) {
    if (v) s.domainStats[d as keyof typeof s.domainStats] = { answered: v[0], correctFirstTry: v[1] };
  }
  return s;
}

describe("weakDomains", () => {
  it("5ステップ以上かつ70%未満のみ、低い順に最大3件", () => {
    const s = stats({
      IP_ROUTING: [10, 3], // 30%
      DNS_DHCP: [4, 0], // 回答不足
      L2_WIFI_PHYSICAL: [5, 3], // 60%
      VPN_FIREWALL_PROXY: [10, 7], // 70% ちょうど → 苦手ではない
      AUTH_ENDPOINT_PERIPHERAL: [6, 1], // 17%
    });
    expect(weakDomains(s.domainStats).map((d) => d.domain)).toEqual([
      "AUTH_ENDPOINT_PERIPHERAL",
      "IP_ROUTING",
      "L2_WIFI_PHYSICAL",
    ]);
  });

  it("3件を超えたら切る", () => {
    const s = stats({
      IP_ROUTING: [5, 0],
      DNS_DHCP: [5, 1],
      L2_WIFI_PHYSICAL: [5, 2],
      VPN_FIREWALL_PROXY: [5, 3],
    });
    expect(weakDomains(s.domainStats)).toHaveLength(3);
  });
});

describe("recommendScenarios", () => {
  const idx: ScenarioIndexEntry[] = [
    { id: "a", title: "a", level: "Entry-IT担当基礎", domains: ["DNS_DHCP"], file: "a.json" },
    { id: "b", title: "b", level: "Entry-IT担当基礎", domains: ["IP_ROUTING"], file: "b.json" },
  ];
  it("苦手がなければ未着手を返す", () => {
    expect(recommendScenarios(idx, emptyStore()).map((e) => e.id)).toEqual(["a", "b"]);
  });
  it("苦手領域を含むシナリオだけを返す", () => {
    const s = stats({ IP_ROUTING: [5, 1] });
    expect(recommendScenarios(idx, s).map((e) => e.id)).toEqual(["b"]);
  });
});
