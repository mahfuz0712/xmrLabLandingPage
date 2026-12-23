import { useEffect, useRef, useState, type FormEvent } from "react";
import { addDevice, fetchMyDevices } from "../services/authService";
import type { DeviceDataType } from "../types/deviceDataType";
import envConfig from "../configs/envConfig";
import bkashLogo from "../assets/bkashLogo.jpg";
import upayLogo from "../assets/upayLogo.png";
import Loading from "@/components/Loading";

const STATUS_LABEL: Record<DeviceDataType["status"], string> = {
  pending: "Pending review",
  approved: "Added",
  rejected: "Rejected",
};

export default function Devices() {
  const [devices, setDevices] = useState<DeviceDataType[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  async function load() {
    setDevices(null);
    setError(null);
    try {
      setDevices(await fetchMyDevices());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load devices");
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <section className="container account-page">
      <div className="account-card">
        <div className="devices-header">
          <div>
            <div className="section-label">
              <span />
              MY DEVICES
            </div>
            <h1>Registered devices</h1>
          </div>
          <button className="btn-primary" onClick={() => setShowModal(true)}>
            + Add new device
          </button>
        </div>

        {error && <p className="form-error">{error}</p>}

        {devices === null ? (
          !error && <Loading label="Loading your devices..." />
        ) : devices.length === 0 ? (
          <p className="muted-heading">
            No devices yet. Add the tablet or phone you'll install XMR Lab on.
          </p>
        ) : (
          <div
            className="table-scroll"
            role="region"
            aria-label="Registered devices"
            tabIndex={0}
          >
            <table className="device-table">
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Build number</th>
                  <th>Device ID</th>
                  <th>bKash trx ID</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((d) => (
                  <tr key={d._id}>
                    <td>{d.model}</td>
                    <td className="mono">{d.buildNumber}</td>
                    <td className="mono">{d.deviceId}</td>
                    <td className="mono">{d.bkashTransactionId}</td>
                    <td>
                      <span className={`badge badge-${d.status}`}>{STATUS_LABEL[d.status]}</span>
                      {d.status === "rejected" && d.rejectionReason && (
                        <div className="rejection-reason">{d.rejectionReason}</div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <AddDeviceModal
          onClose={() => setShowModal(false)}
          onAdded={() => {
            setShowModal(false);
            load();
          }}
        />
      )}
    </section>
  );
}

function AddDeviceModal({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [instructionLanguage, setInstructionLanguage] = useState<"bn" | "en">(
    "bn"
  );
  const modalRef = useRef<HTMLDivElement>(null);
  const [paymentMethod, setPaymentMethod] = useState<"bkash" | "upay">("bkash");
  const [model, setModel] = useState("");
  const [buildNumber, setBuildNumber] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [trxId, setTrxId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    modalRef.current?.scrollTo({ top: 0 });
  }, [step]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await addDevice({
        model: model.trim(),
        buildNumber: buildNumber.trim(),
        deviceId: deviceId.trim(),
        bkashTransactionId: trxId.trim(),
      });
      onAdded();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add device");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        ref={modalRef}
        className="modal add-device-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="add-device-title">
          <div>
            <p className="device-step-count">Step {step} of 3</p>
            <h2>
              {step === 1
                ? "Add a device"
                : step === 2
                  ? instructionLanguage === "bn"
                    ? "পেমেন্ট"
                    : "Payment"
                  : "Device information"}
            </h2>
          </div>
          {step < 3 && (
            <div className="language-toggle" aria-label="Instruction language">
              <button
                type="button"
                className={instructionLanguage === "bn" ? "active" : ""}
                aria-pressed={instructionLanguage === "bn"}
                onClick={() => setInstructionLanguage("bn")}
              >
                বাংলা
              </button>
              <button
                type="button"
                className={instructionLanguage === "en" ? "active" : ""}
                aria-pressed={instructionLanguage === "en"}
                onClick={() => setInstructionLanguage("en")}
              >
                English
              </button>
            </div>
          )}
        </div>

        {step === 1 && (
          <>
            <ActivationInstructions language={instructionLanguage} />

            <div className="form-actions device-step-actions">
              <button type="button" className="btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setStep(2)}
              >
                Continue
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="payment-section">
              <h3>
                {instructionLanguage === "bn"
                  ? "পেমেন্ট পদ্ধতি নির্বাচন করুন"
                  : "Choose a payment method"}
              </h3>
              <div className="payment-layout">
                <div className="payment-method-options">
                  <div className="payment-methods">
                    <button
                      type="button"
                      className={
                        paymentMethod === "bkash"
                          ? "payment-method selected"
                          : "payment-method"
                      }
                      aria-pressed={paymentMethod === "bkash"}
                      onClick={() => setPaymentMethod("bkash")}
                    >
                      <img src={bkashLogo} alt="" />
                      <span>bKash</span>
                    </button>
                    <button
                      type="button"
                      className="payment-method disabled"
                      disabled
                      aria-label="Upay — coming soon"
                    >
                      <img src={upayLogo} alt="" />
                      <span>
                        Upay <small>Coming soon</small>
                      </span>
                    </button>
                  </div>

                  {paymentMethod === "bkash" && (
                    <div className="pay-box">
                      <div className="pay-box-amount">৳400</div>
                      <div>
                        {envConfig.bkashNumber ? (
                          instructionLanguage === "bn" ? (
                            <>
                              bKash <strong>Send Money</strong> ব্যবহার করে{" "}
                              <strong className="cyan">
                                {envConfig.bkashNumber}
                              </strong>{" "}
                              নম্বরে ৪০০ টাকা পাঠান অথবা Bangla QR স্ক্যান করুন।
                              পরের ধাপে transaction ID লিখুন।
                            </>
                          ) : (
                            <>
                              Send ৳400 using bKash <strong>Send Money</strong>{" "}
                              to{" "}
                              <strong className="cyan">
                                {envConfig.bkashNumber}
                              </strong>{" "}
                              or scan the Bangla QR. Enter the transaction ID in
                              the next step.
                            </>
                          )
                        ) : (
                          <span className="form-error">
                            {instructionLanguage === "bn"
                              ? "এই build-এ bKash নম্বর সেট করা নেই—পেমেন্ট করতে Bangla QR স্ক্যান করুন।"
                              : "VITE_BKASH_NUMBER is not configured for this build — you can scan the Bangla QR to pay."}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  <h4 className="payment-warning-title">
                    {instructionLanguage === "bn"
                      ? "গুরুত্বপূর্ণ পেমেন্ট সতর্কতা"
                      : "Important payment warnings"}
                  </h4>
                  <ul
                    className="payment-warning-list"
                    lang={instructionLanguage}
                  >
                    {activationInstructions[
                      instructionLanguage
                    ].paymentStepWarnings.map((warning) => (
                      <li key={warning}>{warning}</li>
                    ))}
                  </ul>
                </div>

                {paymentMethod === "bkash" && (
                  <div className="payment-qr">
                    <img
                      src="/banglaQR.jpg"
                      alt={
                        instructionLanguage === "bn"
                          ? "৳৪০০ অ্যাক্টিভেশন ফি দেওয়ার Bangla QR কোড"
                          : "Bangla QR code for the ৳400 activation fee"
                      }
                    />
                    <span>
                      {instructionLanguage === "bn"
                        ? "৳৪০০ দিতে স্ক্যান করুন"
                        : "Scan to pay ৳400"}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="form-actions device-step-actions">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setStep(1)}
              >
                Back
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setStep(3)}
              >
                Continue
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <p className="muted-heading device-info-help">
              Open the XMR Lab app on the device to find its{" "}
              <strong>Device ID</strong> on the Activation screen. Find the
              model and build number under Settings → About tablet.
            </p>

            <form className="account-form" onSubmit={handleSubmit}>
              <label>
                Model number
                <input value={model} onChange={(e) => setModel(e.target.value)} required placeholder="e.g. Lenovo TB-X505X" />
              </label>
              <label>
                Build number
                <input value={buildNumber} onChange={(e) => setBuildNumber(e.target.value)} required placeholder="Settings → About tablet" />
              </label>
              <label>
                Device ID
                <input value={deviceId} onChange={(e) => setDeviceId(e.target.value)} required placeholder="Shown in the XMR Lab app" />
              </label>
              <label>
                Payment transaction ID
                <input
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value)}
                  required
                  placeholder="e.g. 8N7K2XXXXX"
                />
              </label>

              {error && <p className="form-error">{error}</p>}

              <div className="form-actions device-step-actions">
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setStep(2)}
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={submitting}
                >
                  {submitting ? <Loading inline label="Submitting..." /> : "Submit"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

const activationInstructions = {
  bn: {
    intro:
      "আপনার Android ফোন বা ট্যাবলেটে XMR Lab অ্যাপ সক্রিয় করতে একটি XMR ID অথবা Google Account প্রয়োজন। XMR ID তৈরি সম্পূর্ণ বিনামূল্যে। তবে XMR Lab অ্যাপটি বিনামূল্যের নয়; প্রতি ডিভাইস সক্রিয়করণের ফি ৪০০ টাকা।",
    xmrTitle: "XMR ID দিয়ে সক্রিয়করণ",
    xmrSteps: [
      "আপনার নাম ও ইমেইল ঠিকানা দিয়ে একটি XMR ID তৈরি করুন। ইমেইল ঠিকানাটি Gmail হওয়া বাধ্যতামূলক নয়।",
      "একই XMR ID দিয়ে আপনার Android ডিভাইসের XMR Lab অ্যাপে লগ ইন করুন।",
      "এই ওয়েবসাইটে একই XMR ID দিয়ে লগ ইন করে My Account → My Devices → Add new device নির্বাচন করুন।",
      "ডিভাইসের Model number, Build number ও Device ID লিখুন। Device ID অ্যাপের Activation পর্দায় পাবেন।",
      "bKash Send Money অথবা Bangla QR-এর মাধ্যমে ৪০০ টাকা পাঠিয়ে পেমেন্টের transaction ID ফর্মে লিখে জমা দিন।",
      "২৪ ঘণ্টার মধ্যে আপনার আবেদন যাচাই করা হবে। যাচাইয়ের জন্য আপনার সঙ্গে ফোনে যোগাযোগ করা হতে পারে। অনুমোদনের পর ডিভাইসটি সক্রিয় হবে।",
    ],
    googleTitle: "Google Account দিয়ে সক্রিয়করণ",
    googleSteps: [
      "আপনার Android ডিভাইসে যে Google Account-টি ব্যবহার করছেন, ওয়েবসাইটে Sign in with Google নির্বাচন করে সেই একই অ্যাকাউন্টে লগ ইন করুন।",
      "My Account → My Devices → Add new device নির্বাচন করে ডিভাইসের Model number, Build number ও Device ID লিখুন।",
      "Android ডিভাইসের XMR Lab অ্যাপেও Sign in with Google নির্বাচন করে একই Google Account দিয়ে লগ ইন করুন।",
      "bKash Send Money অথবা Bangla QR-এর মাধ্যমে ৪০০ টাকা পাঠিয়ে পেমেন্টের transaction ID ফর্মে লিখে জমা দিন। যাচাই ও সক্রিয়করণের প্রক্রিয়া একই।",
    ],
    paymentStepWarnings: [
      "bKash Send Money অথবা Bangla QR ব্যবহার করে ৪০০ টাকা পাঠান। Cash Out, Pay Bill বা Make Payment ব্যবহার করবেন না। ভুল পদ্ধতিতে টাকা পাঠালে XMR Electronics LTD সেই অর্থের ক্ষতির জন্য দায়ী থাকবে না।",
      "ফর্মে Transaction ID লেখার আগে bKash অ্যাপের transaction details-এর সঙ্গে মিলিয়ে নিন। bKash অ্যাপ থেকে Send Money করলে transaction-এর স্ক্রিনশট সংরক্ষণ করুন। USSD দিয়ে Send Money করলে bKash থেকে পাওয়া নিশ্চিতকরণ SMS সংরক্ষণ করুন।",
      "একটি XMR ID বা Google Account দিয়ে একাধিক ডিভাইস সক্রিয় করা যাবে না। প্রতিটি ডিভাইসের জন্য আলাদা করে ৪০০ টাকার activation fee দিতে হবে।",
    ],
    warning:
      "একটি ডিভাইস কেবল একটি XMR ID অথবা একটি Google Account দিয়ে সক্রিয় করা যাবে। একই ডিভাইসে একাধিক XMR ID বা Google Account ব্যবহার করে সক্রিয় করার চেষ্টা করলে অ্যাকাউন্ট নিষিদ্ধ বা ডিভাইসটি কালোতালিকাভুক্ত হতে পারে। সক্রিয়করণ প্রক্রিয়াটি স্বয়ংক্রিয়ভাবে নিয়ন্ত্রিত; প্রতারণামূলকভাবে এটি এড়ানো সম্ভব নয়।",
    paymentWarning:
      "শুধু Send Money অথবা Bangla QR ব্যবহার করুন। Cash Out, Make Payment বা Pay Bill গ্রহণযোগ্য নয়। ভুল পদ্ধতিতে অর্থ পাঠানোর কারণে কোনো আর্থিক ক্ষতি হলে XMR Electronics LTD তার জন্য দায়ী থাকবে না।",
  },
  en: {
    intro:
      "To activate XMR Lab on your Android phone or tablet, you need either an XMR ID or a Google Account. Creating an XMR ID is completely free. The XMR Lab app is not free; activation costs ৳400 per device.",
    xmrTitle: "Activate with an XMR ID",
    xmrSteps: [
      "Create an XMR ID using your name and email address. The email address does not have to be a Gmail address.",
      "Sign in to the XMR Lab app on your Android device using that same XMR ID.",
      "Sign in to this website with the same XMR ID and select My Account → My Devices → Add new device.",
      "Enter the device's model number, build number, and Device ID. You can find the Device ID on the app's Activation screen.",
      "Send ৳400 using bKash Send Money or the Bangla QR, then enter the payment transaction ID in the form and submit it.",
      "Your application will be reviewed within 24 hours. We may contact you by phone for verification. The device will be activated after approval.",
    ],
    googleTitle: "Activate with a Google Account",
    googleSteps: [
      "On this website, select Sign in with Google and sign in with the same Google Account that is signed in on your Android device.",
      "Select My Account → My Devices → Add new device and enter the device's model number, build number, and Device ID.",
      "In the XMR Lab app on your Android device, select Sign in with Google and sign in with that same Google Account.",
      "Send ৳400 using bKash Send Money or the Bangla QR, then enter the payment transaction ID in the form and submit it. The review and activation process is the same.",
    ],
    paymentStepWarnings: [
      "Send ৳400 using bKash Send Money or the Bangla QR. Do not use Cash Out, Pay Bill, or Make Payment. XMR Electronics LTD is not responsible for losses caused by using an incorrect payment method.",
      "Always verify the transaction ID against the bKash transaction details before entering it in the form. If you use the bKash app, save a screenshot of the Send Money transaction. If you use USSD, save the confirmation SMS from bKash.",
      "One XMR ID or Google Account cannot be used to activate multiple devices. A separate ৳400 activation fee is required for each device.",
    ],
    warning:
      "A device can be activated with only one XMR ID or one Google Account. Attempting to activate the same device with multiple XMR IDs or Google Accounts may result in an account ban or the device being blacklisted. Activation is controlled by the software; attempts to bypass the process will not work.",
    paymentWarning:
      "Use Send Money or the Bangla QR only. Cash Out, Make Payment, and Pay Bill are not accepted. XMR Electronics LTD is not responsible for losses caused by sending money using an incorrect method.",
  },
};

function ActivationInstructions({ language }: { language: "bn" | "en" }) {
  const copy = activationInstructions[language];

  return (
    <div
      className={language === "bn" ? "activation-instructions bangla" : "activation-instructions"}
      lang={language}
    >
      <p>{copy.intro}</p>
      <h3>{copy.xmrTitle}</h3>
      <ol>
        {copy.xmrSteps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <h3>{copy.googleTitle}</h3>
      <ol>
        {copy.googleSteps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <p className="activation-warning">{copy.warning}</p>
      <p className="activation-payment-warning">{copy.paymentWarning}</p>
    </div>
  );
}
