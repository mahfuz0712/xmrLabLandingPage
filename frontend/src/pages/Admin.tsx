import { useEffect, useState } from "react";
import { approveDevice, fetchAllDevices, rejectDevice } from "../services/authService";
import type { DeviceDataType, DeviceStatus } from "../types/deviceDataType";
import Loading from "@/components/Loading";

const TABS: { label: string; value: DeviceStatus | "all" }[] = [
  { label: "Pending", value: "pending" },
  { label: "Added", value: "approved" },
  { label: "Rejected", value: "rejected" },
  { label: "All", value: "all" },
];

export default function Admin() {
  const [tab, setTab] = useState<DeviceStatus | "all">("pending");
  const [devices, setDevices] = useState<DeviceDataType[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    setDevices(null);
    setError(null);
    try {
      setDevices(await fetchAllDevices(tab === "all" ? undefined : tab));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load devices");
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  async function handleApprove(id: string) {
    setBusyId(id);
    try {
      await approveDevice(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not approve device");
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(id: string) {
    const reason = window.prompt("Reason for rejecting (optional)?") || "";
    setBusyId(id);
    try {
      await rejectDevice(id, reason);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reject device");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="container account-page">
      <div className="account-card">
        <div className="section-label">
          <span />
          ADMIN
        </div>
        <h1>All devices</h1>
        <p className="muted-heading">
          Check the bKash transaction ID against your SMS/app before approving — this is a manual review step.
        </p>

        <div className="admin-tabs">
          {TABS.map((t) => (
            <button
              key={t.value}
              className={tab === t.value ? "admin-tab active" : "admin-tab"}
              onClick={() => setTab(t.value)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {error && <p className="form-error">{error}</p>}

        {devices === null ? (
          !error && <Loading label="Loading devices..." />
        ) : devices.length === 0 ? (
          <p className="muted-heading">Nothing here.</p>
        ) : (
          <div
            className="table-scroll table-scroll-admin"
            role="region"
            aria-label="All registered devices"
            tabIndex={0}
          >
            <table className="device-table">
              <thead>
                <tr>
                  <th>Owner</th>
                  <th>Model</th>
                  <th>Build number</th>
                  <th>Device ID</th>
                  <th>bKash trx ID</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {devices.map((d) => {
                  const owner = typeof d.owner === "object" ? d.owner : null;
                  return (
                    <tr key={d._id}>
                      <td>
                        {owner?.name && <div>{owner.name}</div>}
                        <div className="muted-heading">{owner?.email || "—"}</div>
                      </td>
                      <td>{d.model}</td>
                      <td className="mono">{d.buildNumber}</td>
                      <td className="mono">{d.deviceId}</td>
                      <td className="mono">{d.bkashTransactionId}</td>
                      <td>৳{d.bkashAmount}</td>
                      <td>
                        <span className={`badge badge-${d.status}`}>{d.status}</span>
                      </td>
                      <td>
                        {d.status === "pending" && (
                          <div className="row-actions">
                            <button
                              className="btn-primary btn-small"
                              disabled={busyId === d._id}
                              onClick={() => handleApprove(d._id)}
                            >
                              {busyId === d._id ? (
                                <Loading inline label="Approving..." />
                              ) : (
                                "Approve"
                              )}
                            </button>
                            <button
                              className="btn-ghost btn-small"
                              disabled={busyId === d._id}
                              onClick={() => handleReject(d._id)}
                            >
                              {busyId === d._id ? (
                                <Loading inline label="Rejecting..." />
                              ) : (
                                "Reject"
                              )}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
