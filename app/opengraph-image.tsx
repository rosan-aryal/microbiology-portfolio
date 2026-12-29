import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { profile } from "@/content/profile";

export const dynamic = "force-static";
export const alt = `${profile.name}, microbiology. A streaked blood agar plate.`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const asset = (name: string) => readFile(join(process.cwd(), "assets", name));
// Read once, outside the function, so the picture is made at build time.
const [bold, extended, plate] = await Promise.all([
  asset("archivo-bold.ttf"),
  asset("archivo-bold-ext.ttf"),
  asset("plate.png"),
]);

export default function ShareImage() {
  const longest = Math.max(...profile.name.split(/\s+/).map((word) => word.length));

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          background: "#e4ebec",
          color: "#1c1315",
          fontFamily: "Archivo, Archivo Extended",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            width: 610,
            paddingLeft: 70,
          }}
        >
          <div
            style={{
              fontSize: Math.min(136, Math.floor(540 / (longest * 0.6))),
              letterSpacing: "-0.04em",
              lineHeight: 0.95,
            }}
          >
            {profile.name}
          </div>
          <div style={{ fontSize: 40, marginTop: 28, color: "#8c1822" }}>Microbiology</div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt=""
          src={`data:image/png;base64,${plate.toString("base64")}`}
          width={760}
          height={760}
          style={{ position: "absolute", left: 610, top: -65 }}
        />
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Archivo", data: bold, weight: 700 },
        { name: "Archivo Extended", data: extended, weight: 700 },
      ],
    },
  );
}
