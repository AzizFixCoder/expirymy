import { useRef } from "react";
import type { ChangeEvent } from "react";
import { Icon, Button, SectionHead } from "../components/ui";
import { selectAllOnFocus } from "../components/inputBehaviors";
import { emptyRow, type Row, type ScanState } from "../lib/rows";

export function AddPage({
  kitchen,
  importMode,
  setImportMode,
  rows,
  setRows,
  fileName,
  scan,
  handleReceipt,
  askCloudNow,
  saveAll,
  navigate,
}: {
  kitchen: string;
  importMode: string;
  setImportMode: (m: string) => void;
  rows: Row[];
  setRows: React.Dispatch<React.SetStateAction<Row[]>>;
  fileName: string;
  scan: ScanState;
  handleReceipt: (e: ChangeEvent<HTMLInputElement>) => void;
  askCloudNow: () => void;
  saveAll: () => void;
  navigate: (path: string) => void;
}) {
  const uploadRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">A WELL-STOCKED START</div>
          <h1>
            A little more goodness<span className="heading-dot">.</span>
          </h1>

        </div>
        <button className="text-button" onClick={() => navigate("/inventory")}>
          Back to stock <Icon name="arrow" size={18} />
        </button>
      </div>
      <div className="import-container">
        <div className="segmented-control">
          {["Scan receipt", "Manual entry"].map((mode) => (
            <button
              className={importMode === mode ? "selected" : ""}
              onClick={() => setImportMode(mode)}
              key={mode}
            >
              <Icon name={mode === "Scan receipt" ? "camera" : "edit"} size={19} />
              {mode}
            </button>
          ))}
        </div>
        {importMode === "Scan receipt" && (
          <div className="upload-box">
            <span className="upload-icon">
              <Icon name="camera" size={32} />
            </span>
            <h2>A receipt is all you need</h2>
            <p>Snap a clear, flat photo. We’ll read it and list your groceries below.</p>
            <input
              ref={uploadRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={handleReceipt}
            />
            {scan.status === "scanning" ? (
              <div className="scan-progress" role="status" aria-live="polite">
                <div className="scan-bar">
                  <span style={{ width: `${scan.percent}%` }} />
                </div>
                <span>
                  {scan.stage}… {scan.percent}%
                </span>
              </div>
            ) : (
              <Button variant="outline" onClick={() => uploadRef.current?.click()}>
                <Icon name="upload" size={18} />
                {fileName ? "Scan another receipt" : "Scan receipt"}
              </Button>
            )}
            {fileName && <p className="file-name">{fileName}</p>}
            {scan.status === "done" && (
              <div className={`scan-summary ${scan.quality.level}`} role="status">
                <p>
                  {scan.source === "cloud" && "Read by the cloud reader. "}
                  Found <strong>{scan.found}</strong> items · recognised <strong>{scan.matched}</strong>
                  .
                  {scan.total !== null &&
                    ` Prices add up to the receipt total (RM ${scan.total.toFixed(2)}).`}
                </p>
                {scan.quality.reasons.length > 0 && (
                  <ul>
                    {scan.quality.reasons.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            {scan.status === "error" && (
              <p className="scan-error" role="alert">
                {scan.message}
              </p>
            )}
            {(scan.status === "done" || scan.status === "error") && (
              <>
                {scan.cloudNote && <p className="scan-note">{scan.cloudNote}</p>}
                {scan.canAskCloud && (
                  <div className="cloud-offer">
                    <Button variant="outline" onClick={askCloudNow}>
                      <Icon name="search" size={17} />
                      Ask cloud AI to double-check
                    </Button>
                    <span className="small-note">
                      Sends this photo to Google Gemini to read. ExpiryMY doesn’t keep it.
                    </span>
                  </div>
                )}
              </>
            )}
            <span className="small-note">
              JPG or PNG · Read on your device. The photo is only sent to the cloud if you ask.
            </span>
          </div>
        )}
        <section className="review-section">
          <SectionHead
            title={importMode === "Manual entry" ? "Add your items" : "Review your items"}
          />
          {rows.map((row, i) => (
            <div className="entry-card" key={i}>
              <div className="entry-heading">
                <strong>
                  Item {i + 1}
                  {row.ai &&
                    (row.ai.learned ? (
                      <span className="ai-badge">Learned from you</span>
                    ) : row.unknown ? (
                      <span className="ai-badge check">Please check</span>
                    ) : (
                      <span className="ai-badge">
                        AI · {Math.round(row.ai.confidence * 100)}% match
                      </span>
                    ))}
                </strong>
                {rows.length > 1 && (
                  <button
                    className="text-button danger-text"
                    onClick={() => setRows((rs) => rs.filter((_, idx) => idx !== i))}
                  >
                    <Icon name="trash" size={16} />
                    Remove
                  </button>
                )}
              </div>
              <div className="entry-fields">
                {(
                  [
                    {
                      key: "name",
                      label: "Item name",
                      type: "text",
                      placeholder: "e.g. Susu segar",
                    },
                    { key: "qty", label: "Quantity", type: "text", placeholder: "1" },
                    { key: "unit", label: "Unit", type: "text", placeholder: "pcs, ml, g" },
                    {
                      key: "cost",
                      label: "Cost (RM)",
                      type: "text",
                      placeholder: "0.00",
                    },
                  ] as const
                ).map((field) => (
                  <label key={field.key}>
                    {field.label}
                    <input
                      type={field.type}
                      inputMode={field.key === "name" || field.key === "unit" ? "text" : "decimal"}
                      onFocus={selectAllOnFocus}
                      autoCapitalize="off"
                      autoCorrect="off"
                      spellCheck={false}
                      placeholder={field.placeholder}
                      min={field.key === "qty" ? "0.01" : "0"}
                      step="any"
                      value={row[field.key]}
                      onChange={(e) =>
                        setRows((rs) =>
                          rs.map((r, idx) => (idx === i ? { ...r, [field.key]: e.target.value } : r)),
                        )
                      }
                    />
                  </label>
                ))}
                <label>
                  Expiry date
                  <input
                    type="date"
                    disabled={row.unknown}
                    value={row.date}
                    onChange={(e) =>
                      setRows((rs) =>
                        rs.map((r, idx) => (idx === i ? { ...r, date: e.target.value } : r)),
                      )
                    }
                  />
                </label>
              </div>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={row.unknown}
                  onChange={(e) =>
                    setRows((rs) =>
                      rs.map((r, idx) => (idx === i ? { ...r, unknown: e.target.checked } : r)),
                    )
                  }
                />
                Review later (unknown date)
              </label>
              {row.ai && <p className="receipt-raw">From receipt: “{row.ai.raw}”</p>}
              <p className="small-note">
                {row.ai?.shelfDays && !row.unknown
                  ? `Estimated date: ${row.ai.storage} items like this usually last about ${row.ai.shelfDays} days. Please check the date on the pack.`
                  : "Not sure? That’s okay. Tick “Review later” and set it when you can."}
              </p>
            </div>
          ))}
          <Button variant="outline" onClick={() => setRows((rs) => [...rs, emptyRow()])}>
            <Icon name="plus" size={18} />
            Add another item
          </Button>
        </section>
        <div className="save-bar">
          <span>
            {rows.length} {rows.length === 1 ? "item" : "items"} to add to {kitchen}
          </span>
          <Button onClick={saveAll}>
            <Icon name="check" size={19} />
            Save all items
          </Button>
        </div>
      </div>
    </>
  );
}
