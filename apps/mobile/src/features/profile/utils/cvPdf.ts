import { generatePDF } from "react-native-html-to-pdf";
import type { CaseItem } from "../../../services/caseApi";
import type { UserProfile } from "../../../services/profileApi";
import { buildProfileLink } from "./profileLink";
import { buildQrSvg } from "./qr";

function esc(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function buildCvHtml(profile: UserProfile, cases: CaseItem[]): string {
  const name = esc(profile.showcase.displayName || profile.email);
  const subtitle = esc(
    [profile.showcase.title, profile.showcase.city, profile.career.experienceYears != null ? `${profile.career.experienceYears} yıl` : ""]
      .filter(Boolean)
      .join(" · "),
  );
  const experience = profile.career.experience
    .map((e) => `<li><b>${esc(e.workplace)}</b><br/>${esc(e.title)} · ${e.startYear} – ${e.endYear ?? "bugün"}</li>`)
    .join("");
  const education = (profile.career.education ?? [])
    .map((e) => `<li><b>${esc(e.institution)}</b><br/>${esc(e.program)}${e.graduationYear ? ` · ${e.graduationYear}` : ""}</li>`)
    .join("");
  const caseCells = cases
    .map((item) => {
      const image = item.images.find((i) => i.stage === "after") ?? item.images[0];
      return image ? `<div class="case"><img src="${esc(image.url)}"/><div>${esc(item.title)}</div></div>` : "";
    })
    .join("");

  return `<!doctype html><html><head><meta charset="utf-8"/><style>
    body{font-family:-apple-system,Helvetica,Arial,sans-serif;color:#0C0A14;margin:0;padding:36px}
    h1{font-size:26px;margin:0}.sub{color:#4E4D5A;margin-top:4px;font-size:13px}
    .badge{display:inline-block;margin-top:8px;padding:3px 10px;border-radius:999px;background:#E8ECFA;color:#1B3A9E;font-size:11px;font-weight:700}
    h2{font-size:11px;letter-spacing:1px;color:#4E4D5A;margin:24px 0 8px}
    ul{list-style:none;padding:0;margin:0}li{margin-bottom:10px;font-size:13px;line-height:1.35}
    .cases{display:flex;gap:10px}.case{flex:1;font-size:11px}.case img{width:100%;height:120px;object-fit:cover;border-radius:8px}
    .head{display:flex;justify-content:space-between;align-items:flex-start}.qr{text-align:center;font-size:9px;color:#4E4D5A;width:110px}
  </style></head><body>
    <div class="head"><div><h1>${name}</h1><div class="sub">${subtitle}</div>${
      profile.kycLevel >= 1 ? '<div class="badge">Belgeli · dentsocia</div>' : ""
    }</div><div class="qr">${buildQrSvg(buildProfileLink(profile.id), 96)}<div>Karekod profiline götürür</div></div></div>
    ${experience ? `<h2>DENEYİM</h2><ul>${experience}</ul>` : ""}
    ${education ? `<h2>EĞİTİM</h2><ul>${education}</ul>` : ""}
    ${caseCells ? `<h2>ÖNE ÇIKAN VAKALAR</h2><div class="cases">${caseCells}</div>` : ""}
  </body></html>`;
}

export async function createCvPdf(profile: UserProfile, cases: CaseItem[]): Promise<string> {
  const safeName = (profile.showcase.displayName || "CV").replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "") || "CV";
  const result = await generatePDF({
    html: buildCvHtml(profile, cases),
    fileName: `${safeName}_CV`,
    directory: "Documents",
    width: 595,
    height: 842,
  });
  if (!result.filePath) throw new Error("PDF oluşturulamadı");
  return result.filePath;
}
