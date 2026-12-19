import { useEffect, useState, type FormEvent } from "react";
import { addDevice, fetchMyDevices } from "../services/authService";
import type { DeviceDataType } from "../types/deviceDataType";
import envConfig from "../configs/envConfig";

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
          <p className="muted-heading">Loading…</p>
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
  const [model, setModel] = useState("");
  const [buildNumber, setBuildNumber] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [trxId, setTrxId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Add a device</h2>
        <p className="muted-heading">
          Open the XMR Lab app once on the device (even before activation) to
          see its <strong>Device ID</strong> on the Activation screen, or find
          the Model and Build number under Settings → About tablet.
        </p>

        <div className="pay-box">
          <div className="pay-box-amount">৳400</div>
          <div>
            {envConfig.bkashNumber ? (
              <>
                Send this amount via bKash "Send Money" to{" "}
                <strong className="cyan">{envConfig.bkashNumber}</strong>, then enter
                the transaction ID below.
              </>
            ) : (
              <span className="form-error">
                VITE_BKASH_NUMBER is not configured for this build — the bKash
                number can't be shown.
              </span>
            )}
          </div>
        </div>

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
            bKash transaction ID
            <input value={trxId} onChange={(e) => setTrxId(e.target.value)} required placeholder="e.g. 8N7K2XXXXX" />
          </label>

          {error && <p className="form-error">{error}</p>}

          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Submitting…" : "Add device"}
            </button>
            <button type="button" className="btn-ghost" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
