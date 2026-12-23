import { buildProfileLink, parseProfileLink } from "./profileLink";
import { buildQrMatrix, buildQrSvg } from "./qr";

const ID = "6b297ab6c5605dadf16b8b4d";

describe("profile link", () => {
  it("round-trips a user id and carries nothing else", () => {
    const link = buildProfileLink(ID);
    expect(link).toBe(`dentsocia://profile/${ID}`);
    expect(parseProfileLink(link)).toBe(ID);
  });

  it("rejects foreign schemes and malformed ids", () => {
    expect(parseProfileLink("https://evil.example/profile/" + ID)).toBeNull();
    expect(parseProfileLink("dentsocia://profile/not-an-id")).toBeNull();
    expect(parseProfileLink(null)).toBeNull();
  });
});

describe("qr", () => {
  it("builds a square matrix with finder patterns and an svg path", () => {
    const { size, dark } = buildQrMatrix(buildProfileLink(ID));
    expect(size).toBeGreaterThanOrEqual(21);
    expect(dark).toHaveLength(size);
    expect(dark[0]![0]).toBe(true); // sol üst bulucu desen köşesi
    const svg = buildQrSvg(buildProfileLink(ID));
    expect(svg).toContain("<svg");
    expect(svg).toContain("<path");
  });
});
