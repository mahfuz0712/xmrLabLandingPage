import { useState } from "react";
import { ChevronLeft, ChevronRight, Cpu, Terminal, Usb } from "lucide-react";
import SectionLabel from "@/components/SectionLabel";

const slides = [
  {
    name: "Home dashboard",
    tag: "01 / OVERVIEW",
    description: "Your Linux workspace, one tap away.",
    visual: "home",
  },
  {
    name: "Terminal",
    tag: "02 / COMMAND LINE",
    description: "A focused terminal experience on Android.",
    visual: "terminal",
  },
  {
    name: "USB devices",
    tag: "03 / HARDWARE",
    description: "Manage supported USB device workflows.",
    visual: "usb",
  },
];

function ScreenshotMock({
  visual,
}: {
  visual: (typeof slides)[number]["visual"];
}) {
  return (
    <div className={`device-screen ${visual}`}>
      <div className="mock-status">
        <span>9:41</span>
        <span>◌ ◌ ▰</span>
      </div>

      {visual === "home" && (
        <>
          <div className="mock-brand">
            <b>
              XMR<span> LAB</span>
            </b>
            <small>LINUX ENVIRONMENT</small>
          </div>
          <div className="mock-welcome">
            Welcome back
            <span>YOUR WORKSPACE IS READY</span>
          </div>
          <div className="mock-launch">
            <div>
              <Terminal />
              <b>Terminal</b>
              <small>Open command line</small>
            </div>
            <div>
              <Cpu />
              <b>Linux</b>
              <small>Manage environment</small>
            </div>
          </div>
          <div className="mock-panel">
            <small>ENVIRONMENT STATUS</small>
            <strong>
              <i /> READY TO START
            </strong>
            <span>UML · ANDROID · ROOTLESS</span>
          </div>
        </>
      )}

      {visual === "terminal" && (
        <>
          <div className="mock-terminal-head">
            <Terminal size={16} /> TERMINAL <span>•••</span>
          </div>
          <div className="terminal-lines">
            <p>
              <b>user@xmr</b>:~$ uname -a
            </p>
            <p className="terminal-dim">Linux xmr-lab 6.x.x UML</p>
            <p>
              <b>user@xmr</b>:~$ ls
            </p>
            <p className="terminal-cyan">
              home&nbsp;&nbsp; usr&nbsp;&nbsp; etc&nbsp;&nbsp; var
            </p>
            <p>
              <b>user@xmr</b>:~$ <i className="cursor" />
            </p>
          </div>
          <div className="mock-terminal-foot">
            SESSION ACTIVE <span>LOCAL SHELL</span>
          </div>
        </>
      )}

      {visual === "usb" && (
        <>
          <div className="mock-brand">
            <b>
              DEVICE<span> MANAGER</span>
            </b>
            <small>USB CONNECTION</small>
          </div>
          <div className="mock-usb">
            <Usb />
            <div>
              <b>USB DEVICE</b>
              <small>External hardware</small>
            </div>
            <span className="mock-tag">DETECTED</span>
          </div>
          <div className="mock-panel">
            <small>CONNECTION MODE</small>
            <strong>USB / IP WORKFLOW</strong>
            <span>DEVICE SUPPORT MAY VARY</span>
          </div>
          <div className="mock-usb-note">
            Connect a supported device to begin.
          </div>
        </>
      )}
    </div>
  );
}

export default function Screenshots() {
  const [active, setActive] = useState(0);
  const slide = slides[active];

  const prev = () => setActive((active + slides.length - 1) % slides.length);
  const next = () => setActive((active + 1) % slides.length);

  return (
    <section className="section screenshot-section" id="screenshots">
      <div className="container">
        <div className="section-heading">
          <div>
            <SectionLabel>INTERFACE / 002</SectionLabel>
            <h2>
              Inside the <span className="cyan">lab.</span>
            </h2>
          </div>
          <p>
            A preview of the XMR Lab experience. Replace these illustrative
            previews with actual app screenshots when available.
          </p>
        </div>

        <div className="showcase">
          <div className="showcase-info">
            <span className="slide-count">
              0{active + 1} <i>/ 0{slides.length}</i>
            </span>
            <h3>{slide.name}</h3>
            <p>{slide.description}</p>

            <div className="slider-controls">
              <button onClick={prev} aria-label="Previous screenshot">
                <ChevronLeft />
              </button>
              <button onClick={next} aria-label="Next screenshot">
                <ChevronRight />
              </button>
            </div>

            <div className="slider-dots">
              {slides.map((s, i) => (
                <button
                  key={s.name}
                  className={i === active ? "active" : ""}
                  onClick={() => setActive(i)}
                  aria-label={`Show ${s.name}`}
                />
              ))}
            </div>
          </div>

          <div className="showcase-visual">
            <div className="screen-frame">
              <div className="screen-frame-bar">
                <span />
                <span />
                <span />
                <b>{slide.tag}</b>
              </div>
              <ScreenshotMock visual={slide.visual} />
            </div>
            <div className="screen-caption">
              XMR LAB / UI PREVIEW
              <span>ILLUSTRATIVE MOCKUP</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
