import {
  ArrowUpRight,
  Code2,
  Cpu,
  Shield,
  Terminal,
  Usb,
  Wifi,
} from "lucide-react";
import SectionLabel from "@/components/SectionLabel";

const features = [
  {
    icon: Terminal,
    code: "01 / TERMINAL",
    title: "Integrated terminal",
    text: "A command-line workspace built into the Android app for interacting with your Linux environment.",
  },
  {
    icon: Cpu,
    code: "02 / LINUX CORE",
    title: "User-Mode Linux",
    text: "Run a Linux environment through UML, without needing to root your Android device.",
  },
  {
    icon: Usb,
    code: "03 / USB",
    title: "USB passthrough",
    text: "Designed to connect supported USB devices to the guest environment through the USB/IP workflow.",
  },
  {
    icon: Wifi,
    code: "04 / CONNECTIVITY",
    title: "Wireless lab setup",
    text: "Explore supported USB wireless adapter workflows from a portable Android-based lab.",
  },
  {
    icon: Shield,
    code: "05 / ROOTLESS",
    title: "No root required",
    text: "Get started without unlocking your device or changing the Android system partition.",
  },
  {
    icon: Code2,
    code: "06 / OPEN SOURCE",
    title: "Built for exploration",
    text: "An open-source project for learning, experimentation, and portable Linux workflows.",
  },
] as const;

export default function Features() {
  return (
    <section className="section container" id="features">
      <div className="section-heading">
        <div>
          <SectionLabel>CAPABILITIES / 001</SectionLabel>
          <h2>
            A portable lab.
            <br />
            <span className="muted-heading">Powerful possibilities.</span>
          </h2>
        </div>
        <p>
          XMR Lab brings together the building blocks for a practical Linux
          workspace on Android.
        </p>
      </div>

      <div className="feature-grid">
        {features.map(({ icon: Icon, code, title, text }) => (
          <article className="feature-card" key={title}>
            <div className="feature-card-top">
              <Icon size={19} />
              <span>{code}</span>
            </div>
            <h3>{title}</h3>
            <p>{text}</p>
            <div className="feature-arrow">
              <ArrowUpRight size={15} />
            </div>
          </article>
        ))}
      </div>

      <p className="fine-print">
        Feature availability depends on device compatibility, supported
        hardware, and the current project build.
      </p>
    </section>
  );
}
