import Link from "next/link";
import Image from "next/image";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ChartNoAxesColumn,
  ScanEye,
  ScanLine,
  Layers,
  ShieldCheck,
} from "lucide-react";
import engraving from "./eye.webp";
import Navigation from "./navigation";
import Workspace from "./workspace";
import Guide from "./guide";
import Planning from "./planning";

const features = [
  { title: "Single & dual eye", detail: "Review one or both eyes", href: "#workspace", icon: ScanLine },
  { title: "Grad-CAM heatmaps", detail: "See where the model focused", href: "#workflow", icon: Layers },
  {
    title: "District planning",
    detail: "Explore screening capacity",
    href: "#planning",
    icon: ChartNoAxesColumn,
  },
];

function EyePlate() {
  return (
    <div className="plate" aria-hidden="true">
      <div className="dial">
        <i />
        <i />
        <b />
        <b />
      </div>
      <span className="cross nw" />
      <span className="cross ne" />
      <span className="cross se" />
      <span className="cross sw" />
      {/* Map ink density to the same two endpoints as the interface. Applies only to the engraving. */}
      <svg className="ink-filters" width="0" height="0" focusable="false">
        <filter id="day-print" colorInterpolationFilters="sRGB">
          <feComponentTransfer>
            <feFuncG type="linear" slope="1.02" />
          </feComponentTransfer>
          <feColorMatrix values="0 .52549 0 0 .47451  0 .89804 0 0 .04314  0 .78824 0 0 .07451  0 0 0 1 0" />
        </filter>
        <filter id="night-print" colorInterpolationFilters="sRGB">
          <feComponentTransfer>
            <feFuncG type="linear" slope="1.02" />
          </feComponentTransfer>
          <feColorMatrix values="0 -.52549 0 0 1  0 -.89804 0 0 .94118  0 -.78824 0 0 .86275  0 0 0 1 0" />
        </filter>
      </svg>
      <Image
        className="engraving"
        src={engraving}
        alt=""
        unoptimized
        loading="eager"
        fetchPriority="high"
        decoding="async"
      />
      <div className="ticks" />
    </div>
  );
}

export default function Home() {
  return (
    <>
      <script
        id="retinascope-website-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "RetinaScope AI",
            alternateName: "RetinaScope",
            url: "https://retina-scope-final.vercel.app/",
          }),
        }}
      />
      <a className="skip" href="#workspace">
        Skip to screening workspace
      </a>
      <Navigation />
      <main>
        <section id="home" className="hero wrap" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="kicker">
              <span /> AI-assisted eye care
            </p>
            <h1 id="hero-title">
              Retinal screening,
              <br />
              <em>made clear.</em>
            </h1>
            <p className="intro">
              Screen for diabetic retinopathy from fundus photographs. Compare both eyes and explore the
              regions behind each prediction.
            </p>
            <div className="hero-actions">
              <a className="btn primary" href="#workspace">
                Start screening <ArrowDown size={18} />
              </a>
              <Link className="link" href="/methodology">
                Methodology <ArrowUpRight size={17} />
              </Link>
            </div>
            <p className="research">
              <ShieldCheck size={16} />
              Research prototype · Professional review required
            </p>
          </div>
          <EyePlate />
        </section>
        <nav className="features inverted" aria-label="Platform features" id="platform">
          <div className="wrap feature-inner">
            {features.map(({ title, detail, href, icon: Icon }) => (
              <a href={href} key={title}>
                <Icon size={35} strokeWidth={1.3} />
                <div>
                  <strong>{title}</strong>
                  <span>{detail}</span>
                </div>
                <ArrowUpRight size={19} className="corner" />
              </a>
            ))}
          </div>
        </nav>
        <Workspace />
        <Guide />
        <Planning />
      </main>
      <footer id="about" className="inverted">
        <div className="wrap">
          <div className="footer-links">
            <a className="brand" href="#home">
              <ScanEye size={29} />
              RetinaScope<sup>AI</sup>
            </a>
            <a href="#workspace">Screening</a>
            <Link href="/methodology">Methodology</Link>
            <a href="https://github.com/Harshit0717-cpu/retinaScope-Final">
              GitHub <ArrowUpRight size={15} />
            </a>
            <a href="#home" aria-label="Back to top" className="circle">
              <ArrowUp size={18} />
            </a>
          </div>
          <p>
            RetinaScope AI is a Team Shadow research prototype. Screening results and heatmaps require review
            by a qualified eye-care professional. This tool cannot diagnose disease or replace an eye exam.
          </p>
        </div>
      </footer>
    </>
  );
}
