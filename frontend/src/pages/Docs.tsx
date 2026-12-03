import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Code2,
  Github,
  Shield,
  Wifi,
  Zap,
} from "lucide-react";
import SectionLabel from "@/components/SectionLabel";
import { GITHUB_URL, RELEASES_URL } from "@/lib/site";

export default function Docs() {
  const [selected, setSelected] = useState("overview");

  const topics = [
    { id: "overview", name: "Overview" },
    { id: "requirements", name: "Requirements" },
    { id: "install", name: "Installation" },
    { id: "terminal", name: "Using the terminal" },
    { id: "wifi", name: "Wi-Fi adapters" },
    { id: "driver-install", name: "Install Wi-Fi drivers" },
    { id: "driver-build", name: "Build drivers from source" },
    { id: "usb", name: "USB passthrough" },
    { id: "troubleshooting", name: "Troubleshooting" },
  ];

  const currentIndex = topics.findIndex((t) => t.id === selected);
  const current = topics[currentIndex];
  const nextTopic = topics[(currentIndex + 1) % topics.length];

  const supported = [
    ["Atheros AR9271 / AR7010", "ath9k_htc", "2.4 GHz / Dual"],
    ["Atheros AR9170", "carl9170", "Dual-band"],
    ["Realtek RTL8188CUS", "rtl8xxxu", "2.4 GHz"],
    ["Realtek RTL8192CU / EU", "rtl8xxxu / rtl8192cu", "2.4 GHz"],
    ["Realtek RTL8812AU", "rtw88_8812au", "Dual-band"],
    ["Realtek RTL8821CU", "rtw88_8821cu", "Dual-band"],
    ["Realtek RTL8822BU / CU", "rtw88_8822bu / rtw88_8822cu", "Dual-band"],
    ["Realtek RTL8814AU", "rtw88_8814au", "Dual-band"],
    ["MediaTek MT7601U", "mt7601u", "2.4 GHz"],
    ["MediaTek MT7610U", "mt76x0u", "Dual-band"],
    ["MediaTek MT7612U", "mt76x2u", "Dual-band"],
    ["MediaTek MT7663U", "mt7663u", "Dual-band"],
    ["MediaTek MT7921U / MT7925U", "mt7921u / mt7925u", "Dual-band"],
    ["Ralink RT5370 / RT3070", "rt2800usb", "2.4 GHz"],
    ["Ralink RT3572 / RT5572", "rt2800usb", "Dual-band"],
    ["ZyDAS ZD1211", "zd1211rw", "2.4 GHz"],
    ["Intersil P54 USB", "p54usb", "Depends on device"],
  ];

  const renderContent = () => {
    switch (selected) {
      case "overview":
        return (
          <>
            <h2>Welcome to XMR Lab</h2>
            <p>
              XMR Lab is an Android-based Linux environment powered by User-Mode
              Linux and a Linux guest system. It provides a portable
              command-line workspace without requiring root access on your
              Android device.
            </p>
            <div className="docs-callout">
              <Zap size={17} />
              <p>
                <b>Rootless by design.</b>
                <br />
                USB devices are passed from Android into the Linux guest, where
                the guest kernel handles their drivers.
              </p>
            </div>
          </>
        );

      case "requirements":
        return (
          <>
            <h2>Before you begin</h2>
            <p>Make sure your device meets the current release requirements.</p>
            <ul className="docs-list">
              <li>Android 7.0 (API 24) or newer</li>
              <li>64-bit ARM device (arm64-v8a)</li>
              <li>Enough free storage for the Linux environment</li>
              <li>USB OTG support for external USB adapters</li>
            </ul>
            <p>
              Requirements may change between releases. Check the release notes
              before installing.
            </p>
          </>
        );

      case "install":
        return (
          <>
            <h2>Install XMR Lab</h2>
            <ol className="docs-list ordered">
              <li>
                Visit the{" "}
                <a href={RELEASES_URL} target="_blank" rel="noreferrer">
                  GitHub Releases
                </a>{" "}
                page.
              </li>
              <li>Download the latest APK.</li>
              <li>Install the APK on your Android device.</li>
              <li>Open XMR Lab and complete the initial setup.</li>
            </ol>
          </>
        );

      case "terminal":
        return (
          <>
            <h2>Using the terminal</h2>
            <p>
              Open the integrated terminal to access the Linux guest
              environment. You can use standard Linux commands and install
              supported packages through APT.
            </p>
            <pre className="docs-code">
              <code>{`whoami
uname -a
ip addr
iw dev
lsusb`}</code>
            </pre>
          </>
        );

      case "wifi":
        return (
          <>
            <h2>Supported Wi-Fi adapters</h2>
            <p>
              XMR Lab supports selected USB Wi-Fi adapters through its Linux
              guest kernel. Compatibility depends on the exact chipset, hardware
              revision, kernel driver and firmware.
            </p>

            <h3>Recommended adapters</h3>

            <div className="docs-adapter-list">
              {[
                {
                  name: "TP-Link TL-WN722N V1",
                  chipset: "Atheros AR9271",
                  driver: "ath9k_htc",
                  band: "2.4 GHz",
                  status: "Recommended",
                  note: "Only hardware revision V1. V2 and V3 use different chipsets.",
                },
                {
                  name: "Alfa AWUS036NHA",
                  chipset: "Atheros AR9271",
                  driver: "ath9k_htc",
                  band: "2.4 GHz",
                  status: "Recommended",
                  note: "A well-known AR9271-based reference adapter.",
                },
                {
                  name: "Alfa AWUS036NH",
                  chipset: "Ralink RT3070 family",
                  driver: "rt2800usb",
                  band: "2.4 GHz",
                  status: "Expected",
                  note: "Verify the exact hardware revision and USB ID.",
                },
                {
                  name: "Alfa AWUS036ACM",
                  chipset: "MediaTek MT7612U",
                  driver: "mt76x2u",
                  band: "2.4 / 5 GHz",
                  status: "Expected",
                  note: "Dual-band adapter with mainline Linux driver support.",
                },
              ].map((adapter) => (
                <div className="docs-adapter-card" key={adapter.name}>
                  <div className="docs-adapter-heading">
                    <div>
                      <h4>{adapter.name}</h4>
                      <span>{adapter.chipset}</span>
                    </div>
                    <span
                      className={`adapter-status ${
                        adapter.status === "Recommended"
                          ? "recommended"
                          : "expected"
                      }`}
                    >
                      {adapter.status}
                    </span>
                  </div>

                  <div className="docs-adapter-meta">
                    <span>
                      DRIVER <code>{adapter.driver}</code>
                    </span>
                    <span>
                      BAND <b>{adapter.band}</b>
                    </span>
                  </div>

                  <p>{adapter.note}</p>
                </div>
              ))}
            </div>

            <h3>Other compatible chipset families</h3>

            <div className="docs-table-wrap">
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Adapter model / family</th>
                    <th>Chipset</th>
                    <th>Driver</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>TP-Link TL-WN722N V2/V3</td>
                    <td>RTL8188EUS</td>
                    <td>rtl8xxxu</td>
                  </tr>
                  <tr>
                    <td>Alfa AWUS036ACH</td>
                    <td>RTL8812AU</td>
                    <td>rtw88 / external</td>
                  </tr>
                  <tr>
                    <td>Alfa AWUS036ACU</td>
                    <td>RTL8812AU family</td>
                    <td>External driver</td>
                  </tr>
                  <tr>
                    <td>ASUS USB-AC56</td>
                    <td>RTL8812AU family</td>
                    <td>External driver</td>
                  </tr>
                  <tr>
                    <td>TP-Link Archer T4U V3</td>
                    <td>RTL8812BU family</td>
                    <td>External driver</td>
                  </tr>
                  <tr>
                    <td>TP-Link Archer T2U Plus</td>
                    <td>RTL8821AU family</td>
                    <td>External driver</td>
                  </tr>
                  <tr>
                    <td>D-Link DWA-131</td>
                    <td>Revision dependent</td>
                    <td>rtl8xxxu / external</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="docs-callout">
              <Wifi size={17} />
              <p>
                <b>Check the hardware revision before buying.</b>
                <br />
                Adapter names alone do not guarantee chipset compatibility.
                Different hardware revisions can use completely different
                chipsets and drivers.
              </p>
            </div>

            <h3>How to identify your adapter</h3>
            <pre className="docs-code">
              <code>{`lsusb
lsusb -t
dmesg | tail -n 60
iw dev`}</code>
            </pre>

            <p>
              Use the USB Vendor ID, Product ID and actual chipset to identify
              the correct driver. Monitor mode and packet injection support must
              be verified separately.
            </p>
          </>
        );

      case "driver-install":
        return (
          <>
            <h2>Install a Wi-Fi driver</h2>
            <p>
              If your adapter is detected but no wireless interface appears, its
              driver or firmware may be missing.
            </p>

            <h3>Step 1 — Identify the chipset</h3>
            <p>
              Connect the adapter and run these commands in the Linux guest
              terminal:
            </p>
            <pre className="docs-code">
              <code>{`lsusb
dmesg | tail -n 60
lsusb -t
iw dev`}</code>
            </pre>

            <p>
              Find the USB vendor ID, product ID, and chipset. Do not select a
              driver using the adapter's marketing name alone.
            </p>

            <h3>Step 2 — Install firmware</h3>
            <p>
              Update the package list and install the firmware package matching
              your chipset:
            </p>
            <pre className="docs-code">
              <code>{`sudo apt update

# Realtek firmware
sudo apt install firmware-realtek

# Atheros firmware
sudo apt install firmware-atheros firmware-ath9k-htc

# MediaTek firmware
sudo apt install firmware-mediatek

# Regulatory database
sudo apt install wireless-regdb`}</code>
            </pre>

            <p>
              Install only the firmware package relevant to your adapter. Some
              drivers require firmware files even when the kernel driver itself
              is already present.
            </p>

            <h3>Step 3 — Install an additional driver package</h3>
            <p>
              XMR Lab's image build system includes optional out-of-tree driver
              packages. When the matching package is available in the guest's
              configured APT repository, install it with:
            </p>
            <pre className="docs-code">
              <code>{`sudo apt update
sudo apt install stryker-driver-rtl8812au`}</code>
            </pre>

            <p>Other optional driver package names include:</p>
            <pre className="docs-code">
              <code>{`stryker-driver-rtl8812au
stryker-driver-rtl8821cu
stryker-driver-rtl88x2bu
stryker-driver-rtl8192eu
stryker-driver-rtl8814au`}</code>
            </pre>

            <p>
              These are the optional driver targets defined by the project's
              driver build list. A package must first be built and published for
              your guest kernel version before APT can install it.
            </p>

            <h3>Step 4 — Reload and verify</h3>
            <pre className="docs-code">
              <code>{`sudo depmod -a
sudo modprobe DRIVER_NAME

iw dev
ip link
dmesg | tail -n 60`}</code>
            </pre>

            <div className="docs-callout">
              <Shield size={17} />
              <p>
                <b>Important:</b> Never force-load a module built for a
                different kernel version. An incompatible module can fail with
                an invalid module format error.
              </p>
            </div>
          </>
        );

      case "driver-build":
        return (
          <>
            <h2>Build a driver from source</h2>
            <p>
              If your adapter is not covered by the built-in drivers or
              available optional packages, you may need to compile an
              out-of-tree Linux kernel module.
            </p>

            <div className="docs-callout">
              <Code2 size={17} />
              <p>
                <b>Build for the guest kernel, not Android.</b>
                <br />
                XMR Lab passes the USB adapter into its Linux guest. Compile the
                driver for the exact XMR Lab guest kernel and architecture. An
                Android kernel module is not a substitute.
              </p>
            </div>

            <h3>Build environment</h3>
            <p>
              Use a Linux build machine with the required cross compiler and
              kernel build dependencies:
            </p>
            <pre className="docs-code">
              <code>{`sudo apt update
sudo apt install git make gcc-aarch64-linux-gnu \\
  dpkg-dev bc flex bison libssl-dev`}</code>
            </pre>

            <h3>Step 1 — Get the XMR Lab source</h3>
            <pre className="docs-code">
              <code>{`git clone https://github.com/mahfuz0712/XMR-Lab.git
cd XMR-Lab`}</code>
            </pre>

            <h3>Step 2 — Build the matching guest kernel</h3>
            <p>
              The driver must match the kernel build tree, kernel configuration,
              architecture, and toolchain used by the guest image.
            </p>
            <pre className="docs-code">
              <code>{`images/kernel/build-vm.sh`}</code>
            </pre>

            <h3>Step 3 — Build an existing optional driver</h3>
            <p>
              The repository provides a driver build helper and a driver list.
              For example:
            </p>
            <pre className="docs-code">
              <code>{`images/drivers/add-driver.sh rtl8812au`}</code>
            </pre>

            <p>Build other configured targets by using their names:</p>
            <pre className="docs-code">
              <code>{`images/drivers/add-driver.sh rtl8821cu
images/drivers/add-driver.sh rtl88x2bu
images/drivers/add-driver.sh rtl8192eu
images/drivers/add-driver.sh rtl8814au`}</code>
            </pre>

            <h3>Step 4 — Add a new driver source</h3>
            <p>
              To add another driver, first find a maintained source repository
              for the exact chipset. Add its repository URL, branch, and source
              directory to:
            </p>
            <pre className="docs-code">
              <code>{`images/drivers/drivers.list`}</code>
            </pre>

            <p>Each entry follows this format:</p>
            <pre className="docs-code">
              <code>{`driver-name | git-repository-url | branch | source-subdirectory`}</code>
            </pre>

            <p>Then build it using the helper:</p>
            <pre className="docs-code">
              <code>{`images/drivers/add-driver.sh driver-name`}</code>
            </pre>

            <h3>Step 5 — Package and install</h3>
            <p>
              The helper compiles the module for ARM64, packages the resulting
              kernel module and any supplied firmware into a Debian package, and
              writes it under the build output's driver directory.
            </p>
            <pre className="docs-code">
              <code>{`find out -type f -name '*.deb'`}</code>
            </pre>

            <p>
              Transfer the generated package into the guest and install it using
              dpkg:
            </p>
            <pre className="docs-code">
              <code>{`sudo dpkg -i ./stryker-driver-NAME_VERSION_arm64.deb
sudo depmod -a
sudo modprobe DRIVER_NAME`}</code>
            </pre>

            <div className="docs-callout">
              <Shield size={17} />
              <p>
                <b>Kernel compatibility is mandatory.</b>
                <br />
                The module must be built against the exact guest kernel build
                tree. Matching only the kernel version string or using generic
                headers is not sufficient.
              </p>
            </div>

            <p>
              Driver source repositories have their own dependencies, kernel
              compatibility limits, and licenses. Review the source project's
              README and license before building or distributing a driver.
            </p>
          </>
        );

      case "usb":
        return (
          <>
            <h2>USB passthrough</h2>
            <p>
              XMR Lab transfers supported USB devices from Android into the
              Linux guest. The guest kernel then enumerates the device and binds
              the appropriate driver.
            </p>
            <ol className="docs-list ordered">
              <li>Connect a supported USB adapter using OTG.</li>
              <li>Grant XMR Lab the requested USB permission.</li>
              <li>Start the USB passthrough workflow.</li>
              <li>Check the guest terminal using lsusb and iw dev.</li>
            </ol>
            <p>
              A USB device can appear in lsusb even when no kernel driver is
              available. USB detection and Wi-Fi interface creation are two
              separate stages.
            </p>
          </>
        );

      case "troubleshooting":
        return (
          <>
            <h2>Troubleshooting</h2>
            <h3>Adapter appears in lsusb but no wlan interface</h3>
            <pre className="docs-code">
              <code>{`lsusb
iw dev
dmesg | grep -iE 'usb|firmware|wlan|wifi'`}</code>
            </pre>

            <p>
              Check whether the correct driver is enabled and whether the
              required firmware file exists.
            </p>

            <h3>Firmware loading failed</h3>
            <p>
              Install the firmware package corresponding to the chipset. Check
              the exact missing firmware filename in dmesg.
            </p>

            <h3>Invalid module format</h3>
            <p>
              The driver module was likely compiled for a different kernel build
              or configuration. Rebuild it using the matching guest kernel build
              tree.
            </p>

            <h3>USB device is not detected</h3>
            <p>
              Check OTG support, USB permissions, adapter power requirements,
              cable quality, and passthrough status.
            </p>

            <a
              className="button button-ghost docs-issue"
              href={`${GITHUB_URL}/issues`}
              target="_blank"
              rel="noreferrer"
            >
              <Github size={16} /> Report an issue
              <ArrowUpRight size={14} />
            </a>
          </>
        );

      default:
        return null;
    }
  };

  return (
    <main className="docs-page container">
      <div className="docs-top">
        <SectionLabel>KNOWLEDGE BASE / 004</SectionLabel>
        <h1>
          Project <span className="cyan">documentation.</span>
        </h1>
        <p>Guides, compatibility information, and driver development.</p>
      </div>

      <div className="docs-layout">
        <aside className="docs-sidebar">
          <span>DOCUMENTATION</span>

          {topics.map((topic, index) => (
            <button
              key={topic.id}
              className={selected === topic.id ? "selected" : ""}
              onClick={() => setSelected(topic.id)}
            >
              <span>{topic.name}</span>
              <small>0{index + 1}</small>
            </button>
          ))}

          <div className="docs-help">
            <BookOpen size={18} />
            <b>Need more help?</b>
            <p>
              Visit the project repository for source code and issue tracking.
            </p>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              GitHub repository <ArrowUpRight size={13} />
            </a>
          </div>
        </aside>

        <article className="docs-content">
          <div className="docs-breadcrumb">
            XMR LAB <span>/</span> DOCUMENTATION <span>/</span>
            {current.name.toUpperCase()}
          </div>

          <span className="docs-number">DOC / 0{currentIndex + 1}</span>

          {renderContent()}

          <div className="docs-bottom">
            <span>KEEP EXPLORING</span>
            <button onClick={() => setSelected(nextTopic.id)}>
              Next: {nextTopic.name}
              <ArrowRight size={15} />
            </button>
          </div>
        </article>
      </div>
    </main>
  );
}
