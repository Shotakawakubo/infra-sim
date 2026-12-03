import { describe, expect, it } from "vitest";
import { GLOSSARY } from "../data/glossary";
import { DOMAINS } from "../types/scenario";
import { GLOSSARY_PATTERNS, findTermIds, splitByTerms } from "./glossaryMatch";

const ids = (text: string) => splitByTerms(text, GLOSSARY_PATTERNS).filter((s) => s.termId).map((s) => s.termId);

describe("用語集のデータ", () => {
  it("ID が重複せず、URL に使える形になっている", () => {
    const seen = new Set<string>();
    for (const t of GLOSSARY) {
      expect(t.id).toMatch(/^[a-z0-9-]+$/);
      expect(seen.has(t.id)).toBe(false);
      seen.add(t.id);
    }
  });

  it("同じ書き方が、2つの用語に登録されていない", () => {
    const owner = new Map<string, string>();
    for (const t of GLOSSARY) {
      for (const w of [t.term, ...(t.aliases ?? [])]) {
        expect(owner.get(w), `「${w}」が ${owner.get(w)} と ${t.id} の両方にある`).toBeUndefined();
        owner.set(w, t.id);
      }
    }
  });

  it("すべての用語に、領域・短い説明・くわしい説明がある", () => {
    for (const t of GLOSSARY) {
      expect(DOMAINS).toContain(t.domain);
      expect(t.short.length).toBeGreaterThan(5);
      expect(t.body.length).toBeGreaterThan(t.short.length);
    }
  });
});

describe("本文からの用語の見つけ方", () => {
  it("長い書き方を優先する", () => {
    expect(ids("コアL3スイッチの設定")).toEqual(["l3switch"]);
    expect(ids("VPNゲートウェイが止まった")).toEqual(["vpn-gateway"]);
  });

  it("同じ用語に印を付けるのは、最初の1回だけ", () => {
    const segs = splitByTerms("DNSを確かめます。DNSが止まると困ります。", GLOSSARY_PATTERNS);
    expect(segs.filter((s) => s.termId === "dns")).toHaveLength(1);
    expect(segs.map((s) => s.text).join("")).toBe("DNSを確かめます。DNSが止まると困ります。");
  });

  it("別の単語の一部には反応しない", () => {
    expect(ids("mapping の設定")).toEqual([]);
    expect(ids("「社内ネットワーク」グループに追加")).toEqual([]);
    expect(ids("リリースの予定")).toEqual([]);
  });

  it("文章に出てくる用語をすべて集められる", () => {
    const found = findTermIds("ping と tracert で確かめ、DHCP のスコープを広げます。", GLOSSARY_PATTERNS);
    expect([...found].sort()).toEqual(["dhcp", "dhcp-scope", "ping", "tracert"]);
  });
});
