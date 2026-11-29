/* eslint-disable jsx-a11y/alt-text -- react-pdf's <Image> has no alt attribute */
import {
  Circle,
  Defs,
  Document,
  Image,
  Link,
  LinearGradient,
  Page,
  RadialGradient,
  Rect,
  Stop,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import { site } from "@/lib/site";
import type { Facilitator, Profile } from "@/lib/types";

/* ───────────────────────── Design tokens ───────────────────────── */

const C = {
  paper: "#FAF8F5",
  paper2: "#F2EEE8",
  ink: "#0E0F1A",
  inkSoft: "#45465A",
  muted: "#7B7C8E",
  line: "#E7E2DA",
  night: "#0B0B14",
  magenta: "#F73BF5",
  violet: "#9B55F5",
  blue: "#0A7CFF",
  white: "#FFFFFF",
};

const A4 = { w: 595.28, h: 841.89 };
const M = 48; // page margin
const CONTENT_W = A4.w - M * 2;

export type PdfImages = {
  photos: Map<string, Buffer>;
  logoOnDark: Buffer;
  logoOnLight: Buffer;
  mark: Buffer;
};

const s = StyleSheet.create({
  page: { backgroundColor: C.paper, color: C.ink, fontFamily: "Sans", fontSize: 10, paddingTop: M, paddingBottom: M + 18, paddingHorizontal: M },
  night: { backgroundColor: C.night, color: C.white, fontFamily: "Sans", padding: M },
  kicker: { fontFamily: "Mono", fontSize: 7.5, letterSpacing: 1.6, textTransform: "uppercase", color: C.muted },
  serif: { fontFamily: "Serif" },
  italic: { fontFamily: "Serif", fontStyle: "italic" },
  hairline: { height: 0.75, backgroundColor: C.line },
  footer: { position: "absolute", bottom: 26, left: M, right: M, flexDirection: "row", justifyContent: "space-between" },
});

/* ───────────────────────── Helpers ───────────────────────── */

/** The embedded fonts have no emoji glyphs, so strip them rather than print empty boxes. */
const clean = (t: string) =>
  t.replace(/[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}‍️]/gu, "").replace(/\s{2,}/g, " ").trim();

const pad = (n: number) => String(n).padStart(2, "0");

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

function GradientBar({ width, height = 3 }: { width: number; height?: number }) {
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id="bar" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={C.magenta} />
          <Stop offset="0.45" stopColor={C.violet} />
          <Stop offset="1" stopColor={C.blue} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width={width} height={height} fill="url(#bar)" />
    </Svg>
  );
}

/** A 4:5 portrait: the photo, or initials on the brand gradient. */
function Photo({ img, name, width, radius = 4 }: { img?: Buffer; name: string; width: number; radius?: number }) {
  const height = width * 1.25;
  if (img) {
    return <Image src={{ data: img, format: "jpg" }} style={{ width, height, borderRadius: radius, objectFit: "cover" }} />;
  }
  return (
    <View style={{ width, height, borderRadius: radius, overflow: "hidden", position: "relative" }}>
      <Svg width={width} height={height} style={{ position: "absolute", top: 0, left: 0 }}>
        <Defs>
          <LinearGradient id="mono" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={C.magenta} />
            <Stop offset="1" stopColor={C.blue} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width={width} height={height} fill="url(#mono)" />
      </Svg>
      <View style={{ position: "absolute", top: 0, left: 0, width, height, alignItems: "center", justifyContent: "center" }}>
        <Text style={[s.italic, { color: C.white, fontSize: width * 0.3 }]}>{initials(name)}</Text>
      </View>
    </View>
  );
}

function Footer() {
  return (
    <View style={s.footer} fixed>
      <Text style={s.kicker}>
        {site.title} · {site.year}
      </Text>
      <Text style={s.kicker} render={({ pageNumber }) => `— ${pageNumber} —`} />
    </View>
  );
}

function SectionTitle({ index, label, lead, accent }: { index: string; label: string; lead: string; accent: string }) {
  return (
    <View style={{ marginBottom: 26 }}>
      <Text style={s.kicker}>
        <Text style={{ color: C.violet }}>{index}</Text> — {label}
      </Text>
      <Text style={[s.serif, { fontSize: 38, lineHeight: 1, marginTop: 10, color: C.ink }]}>
        {lead}
        <Text style={[s.italic, { color: C.violet }]}>{accent}</Text>
      </Text>
      <View style={{ marginTop: 14 }}>
        <GradientBar width={64} height={2.5} />
      </View>
    </View>
  );
}

/* ───────────────────────── Pages ───────────────────────── */

function CoverPage({ images }: { images: PdfImages }) {
  return (
    <Page size="A4" style={[s.night, { padding: 0 }]}>
      {/* Soft glow behind everything. `fixed` keeps it out of the page flow. */}
      <Svg width={A4.w} height={A4.h} style={{ position: "absolute", top: 0, left: 0 }} fixed>
        <Defs>
          <RadialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={C.violet} stopOpacity={0.55} />
            <Stop offset="1" stopColor={C.violet} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="glow2" cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={C.blue} stopOpacity={0.35} />
            <Stop offset="1" stopColor={C.blue} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={A4.w * 0.92} cy={A4.h * 0.12} r={300} fill="url(#glow)" />
        <Circle cx={A4.w * 0.05} cy={A4.h * 0.95} r={260} fill="url(#glow2)" />
      </Svg>

      <View style={{ position: "absolute", top: 0, left: 0, width: A4.w, height: A4.h, padding: M }}>
      <Image src={{ data: images.logoOnDark, format: "png" }} style={{ width: 170 }} />

      <View style={{ flexGrow: 1, justifyContent: "flex-end" }}>
        <Text style={[s.kicker, { color: "#A9A8B8" }]}>The Yearbook · Vol. 01</Text>
        <Text style={[s.serif, { fontSize: 74, lineHeight: 0.95, marginTop: 18 }]}>The November</Text>
        <Text style={[s.italic, { fontSize: 74, lineHeight: 1, color: C.violet }]}>Cohort</Text>
        <View style={{ marginTop: 26 }}>
          <GradientBar width={140} height={3} />
        </View>
        <Text style={{ marginTop: 22, fontSize: 13, color: "#D4D2DE" }}>
          {site.programme} · {site.cohort}
        </Text>
      </View>

      <View style={{ marginTop: 70, flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={[s.kicker, { color: "#A9A8B8" }]}>{site.school}</Text>
        <Text style={[s.kicker, { color: "#A9A8B8" }]}>Class of {site.year}</Text>
      </View>
      </View>
    </Page>
  );
}

function FacultyPages({ facilitators, images, index }: { facilitators: Facilitator[]; images: PdfImages; index: string }) {
  const single = facilitators.length === 1;
  const photoW = single ? 210 : 150;
  return (
    <Page size="A4" style={s.page} wrap>
      <SectionTitle index={index} label="The Faculty" lead={single ? "The person who " : "The people who "} accent="taught us" />
      {facilitators.map((f, i) => (
        <View
          key={f.id}
          wrap={false}
          style={{ flexDirection: "row", gap: 24, paddingVertical: 20, borderTopWidth: i === 0 ? 0 : 0.75, borderTopColor: C.line }}
        >
          <Photo img={images.photos.get(`f:${f.id}`)} name={f.fullName} width={photoW} />
          <View style={{ flex: 1 }}>
            <Text style={[s.kicker, { color: C.violet }]}>{clean(f.role)}</Text>
            <Text style={[s.serif, { fontSize: single ? 34 : 26, lineHeight: 1.05, marginTop: 6 }]}>{clean(f.fullName)}</Text>
            {f.note ? (
              <View style={{ marginTop: 14, borderLeftWidth: 2, borderLeftColor: C.violet, paddingLeft: 12 }}>
                <Text style={[s.italic, { fontSize: single ? 17 : 14, lineHeight: 1.3, color: C.ink }]}>“{clean(f.note)}”</Text>
              </View>
            ) : null}
            {f.bio ? (
              <Text style={{ marginTop: 14, fontSize: 9.5, lineHeight: 1.6, color: C.inkSoft }}>{clean(f.bio)}</Text>
            ) : null}
            {f.linkedin ? (
              <Link src={f.linkedin} style={{ marginTop: 10, fontFamily: "Mono", fontSize: 7.5, color: C.violet, textDecoration: "none" }}>
                {f.linkedin.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
              </Link>
            ) : null}
          </View>
        </View>
      ))}
      <Footer />
    </Page>
  );
}

const GRID_COLS = 4;
const GRID_PER_PAGE = 12;
const GRID_GAP = 14;
const GRID_W = (CONTENT_W - GRID_GAP * (GRID_COLS - 1)) / GRID_COLS;

function ClassGridPages({ profiles, images, index }: { profiles: Profile[]; images: PdfImages; index: string }) {
  const pages: Profile[][] = [];
  for (let i = 0; i < profiles.length; i += GRID_PER_PAGE) pages.push(profiles.slice(i, i + GRID_PER_PAGE));
  return (
    <>
      {pages.map((chunk, pageIdx) => (
        <Page key={pageIdx} size="A4" style={s.page}>
          {pageIdx === 0 ? (
            <SectionTitle index={index} label="The Class" lead="Meet the class of " accent={`November ’${site.year.slice(2)}`} />
          ) : (
            <Text style={[s.kicker, { marginBottom: 20 }]}>The Class — continued</Text>
          )}
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: GRID_GAP, rowGap: 18 }}>
            {chunk.map((p, i) => {
              const n = pageIdx * GRID_PER_PAGE + i + 1;
              return (
                <View key={p.id} style={{ width: GRID_W }}>
                  <Photo img={images.photos.get(p.id)} name={p.fullName} width={GRID_W} radius={3} />
                  <Text style={[s.kicker, { fontSize: 6.5, marginTop: 6 }]}>
                    No. {pad(n)}
                    {p.location ? ` · ${clean(p.location)}` : ""}
                  </Text>
                  <Text style={[s.serif, { fontSize: 13, lineHeight: 1.1, marginTop: 2 }]}>{clean(p.fullName)}</Text>
                </View>
              );
            })}
          </View>
          <Footer />
        </Page>
      ))}
    </>
  );
}

function ProfilePage({ p, number, images }: { p: Profile; number: number; images: PdfImages }) {
  const details = [
    ["Most likely to", p.mostLikelyTo.replace(/^most likely to\s*/i, "")],
    ["Go-to AI tool", p.favoriteTool],
    ["Favourite cohort memory", p.memory],
    ["Fun fact", p.funFact],
  ].filter(([, v]) => v);
  const links = [p.linkedin, p.github, p.website].filter(Boolean);
  const meta = [p.preferredName && `Call me ${clean(p.preferredName)}`, p.location && `Based in ${clean(p.location)}`]
    .filter(Boolean)
    .join("   ·   ");

  return (
    <Page size="A4" style={s.page}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
        <Text style={s.kicker}>No. {pad(number)}</Text>
        <Text style={s.kicker}>{site.cohort}</Text>
      </View>
      <View style={s.hairline} />

      <View style={{ flexDirection: "row", gap: 26, marginTop: 24 }}>
        <View style={{ backgroundColor: C.white, padding: 6, borderRadius: 5, borderWidth: 0.75, borderColor: C.line }}>
          <Photo img={images.photos.get(p.id)} name={p.fullName} width={196} radius={3} />
        </View>
        <View style={{ flex: 1, justifyContent: "flex-end" }}>
          {p.headline ? <Text style={[s.kicker, { color: C.violet }]}>{clean(p.headline)}</Text> : null}
          <Text style={[s.serif, { fontSize: 40, lineHeight: 1, marginTop: 8 }]}>{clean(p.fullName)}</Text>
          {meta ? <Text style={{ marginTop: 10, fontSize: 10, color: C.inkSoft }}>{meta}</Text> : null}
          {p.quote ? (
            <View style={{ marginTop: 22, borderLeftWidth: 2, borderLeftColor: C.violet, paddingLeft: 14 }}>
              <Text style={[s.serif, { fontSize: 30, lineHeight: 0.6, color: C.violet }]}>“</Text>
              <Text style={[s.italic, { fontSize: 17, lineHeight: 1.25 }]}>{clean(p.quote)}</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={{ marginTop: 30 }}>
        <Text style={s.kicker}>The story</Text>
        <Text style={{ marginTop: 10, fontSize: 10.5, lineHeight: 1.65, color: C.inkSoft }}>{clean(p.bio)}</Text>
      </View>

      {details.length > 0 && (
        <View style={{ marginTop: 26, flexDirection: "row", flexWrap: "wrap", borderTopWidth: 0.75, borderTopColor: C.line }}>
          {details.map(([label, value]) => (
            <View key={label} style={{ width: "50%", paddingTop: 14, paddingBottom: 14, paddingRight: 16, borderBottomWidth: 0.75, borderBottomColor: C.line }}>
              <Text style={s.kicker}>{label}</Text>
              <Text style={[s.serif, { fontSize: 14, lineHeight: 1.25, marginTop: 5 }]}>{clean(value)}</Text>
            </View>
          ))}
        </View>
      )}

      {links.length > 0 && (
        <View style={{ marginTop: 18, flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
          {links.map((href) => (
            <Link key={href} src={href} style={{ fontFamily: "Mono", fontSize: 7.5, color: C.violet, textDecoration: "none" }}>
              {href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
            </Link>
          ))}
        </View>
      )}

      <Footer />
    </Page>
  );
}

function WallPages({ profiles, index }: { profiles: Profile[]; index: string }) {
  const quotes = profiles.filter((p) => p.quote);
  if (!quotes.length) return null;
  return (
    <Page size="A4" style={s.page} wrap>
      <SectionTitle index={index} label="The Wall" lead="In their " accent="own words" />
      {quotes.map((p) => (
        <View key={p.id} wrap={false} style={{ paddingVertical: 12, borderBottomWidth: 0.75, borderBottomColor: C.line }}>
          <Text style={[s.italic, { fontSize: 15, lineHeight: 1.3 }]}>
            <Text style={{ color: C.violet }}>“</Text>
            {clean(p.quote)}
            <Text style={{ color: C.violet }}>”</Text>
          </Text>
          <Text style={[s.kicker, { marginTop: 6 }]}>— {clean(p.fullName)}</Text>
        </View>
      ))}
      <Footer />
    </Page>
  );
}

function BackCover({ images }: { images: PdfImages }) {
  return (
    <Page size="A4" style={[s.night, { alignItems: "center", justifyContent: "center" }]} wrap={false}>
      <Image src={{ data: images.mark, format: "png" }} style={{ width: 90 }} />
      <Text style={[s.italic, { fontSize: 26, marginTop: 30 }]}>Made by the class, for the class.</Text>
      <View style={{ marginTop: 20 }}>
        <GradientBar width={80} height={2.5} />
      </View>
      <Text style={[s.kicker, { color: "#A9A8B8", marginTop: 20 }]}>
        {site.school} · {site.programme} · {site.cohort}
      </Text>
    </Page>
  );
}

/* ───────────────────────── Document ───────────────────────── */

export function YearbookDocument({
  profiles,
  facilitators,
  images,
}: {
  profiles: Profile[];
  facilitators: Facilitator[];
  images: PdfImages;
}) {
  let n = 0;
  const next = () => pad(++n);
  const facultyIndex = facilitators.length ? next() : "";
  const classIndex = next();
  const wallIndex = next();

  return (
    <Document
      title={`${site.title} — ${site.school} Yearbook ${site.year}`}
      author={site.school}
      subject={`${site.programme} · ${site.cohort}`}
      creator={`${site.title} Yearbook`}
      producer={`${site.title} Yearbook`}
    >
      <CoverPage images={images} />
      {facilitators.length > 0 && <FacultyPages facilitators={facilitators} images={images} index={facultyIndex} />}
      {profiles.length > 0 && <ClassGridPages profiles={profiles} images={images} index={classIndex} />}
      {profiles.map((p, i) => (
        <ProfilePage key={p.id} p={p} number={i + 1} images={images} />
      ))}
      <WallPages profiles={profiles} index={wallIndex} />
      <BackCover images={images} />
    </Document>
  );
}
