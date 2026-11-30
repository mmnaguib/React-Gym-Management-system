import React, { useState, useEffect, useCallback } from "react";
import StaffServices, { ImportTraineesResult } from "../services/StaffServices";
import { downloadBlob } from "../utils/exportUtils";

const n = (v?: number) => (v ?? 0).toLocaleString("ar-EG");
// import "../assets/css/ImportTraineesModal.css";

export interface ImportTraineesModalProps {
  onSuccess?: (data: ImportTraineesResult) => void;
  buttonLabel?: string;
}

export const ImportTraineesModal: React.FC<ImportTraineesModalProps> = ({
  onSuccess,
  buttonLabel = "استيراد من Excel",
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<ImportTraineesResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [downloading, setDownloading] = useState(false);

  const downloadTemplate = async () => {
    setDownloading(true);
    try {
      const blob = await StaffServices.downloadImportTemplate();
      downloadBlob(blob, "trainees_import_template.xlsx");
    } catch {
      setErrorMsg("تعذر تحميل النموذج");
    } finally {
      setDownloading(false);
    }
  };

  const handleClose = useCallback(() => {
    if (loading) return;
    setIsOpen(false);
    setFile(null);
    setResult(null);
    setErrorMsg("");
  }, [loading]);

  const handleOpen = () => {
    setFile(null);
    setResult(null);
    setErrorMsg("");
    setIsOpen(true);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !loading) {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, loading, handleClose]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg("");
    setResult(null);

    const selectedFile = e.target.files?.[0] ?? null;
    if (!selectedFile) {
      setFile(null);
      return;
    }

    if (!selectedFile.name.toLowerCase().endsWith(".xlsx")) {
      setErrorMsg("يرجى اختيار ملف Excel بصيغة .xlsx فقط.");
      e.target.value = "";
      setFile(null);
      return;
    }

    setFile(selectedFile);
  };

  const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!file) {
      setErrorMsg("يرجى اختيار ملف أولاً.");
      return;
    }

    setLoading(true);
    setErrorMsg("");
    setResult(null);

    try {
      const data = await StaffServices.importTrainees(file);
      setResult(data);
      setFile(null);
      onSuccess?.(data);
    } catch (err: any) {
      const data = err?.response?.data;
      const serverMessage =
        (data?.message && data?.detail ? `${data.message} (${data.detail})` : data?.message) ||
        err?.message ||
        "تعذر استيراد البيانات، تأكد من الاتصال بالسيرفر.";
      setErrorMsg(serverMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* زرار فتح البوب أب */}
      <button
        type="button"
        onClick={handleOpen}
        className="memPrimaryBtn import-trigger-btn"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="import-trigger-icon"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 4v12m0 0l-4-4m4 4l4-4"
          />
        </svg>
        {buttonLabel}
      </button>

      {/* النافذة المنبثقة (Modal) */}
      {isOpen && (
        <div dir="rtl" className="import-modal-backdrop" onClick={handleClose}>
          <div
            className="import-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="import-modal-header">
              <h3 className="import-modal-title">
                استيراد بيانات الأعضاء والاشتراكات
              </h3>
              <button
                type="button"
                onClick={handleClose}
                disabled={loading}
                className="import-modal-close"
                aria-label="إغلاق"
              >
                &times;
              </button>
            </div>

            {/* Body */}
            <div className="import-modal-body">
              <div className="import-modal-top-bar">
                <p className="import-modal-desc">
                  ارفع ملف الإكسيل (<code>.xlsx</code>) المعبأ بالبيانات.
                </p>
                <button
                  type="button"
                  className="import-template-link"
                  onClick={downloadTemplate}
                  disabled={downloading}
                  style={{ background: "none", border: 0, cursor: "pointer" }}
                >
                  {downloading ? "جاري التحميل..." : "تحميل نموذج الإكسيل"}
                </button>
              </div>

              <form onSubmit={handleUpload} className="import-form">
                <div className="import-dropzone">
                  <input
                    type="file"
                    accept=".xlsx"
                    onChange={handleFileChange}
                    disabled={loading}
                    className="import-file-input"
                  />
                  {file && (
                    <p className="import-selected-file">
                      الملف المختار: <strong>{file.name}</strong>
                    </p>
                  )}
                </div>

                {/* رسالة الخطأ */}
                {errorMsg && (
                  <div className="import-alert-error">{errorMsg}</div>
                )}

                {/* نتيجة الاستيراد */}
                {result && (
                  <div className="import-alert-success">
                    <p className="import-result-message">{result.message}</p>

                    <div className="import-summary">
                      <div>
                        عملاء جدد<strong>{n(result.createdTrainees)}</strong>
                      </div>
                      <div>
                        عملاء اتحدثوا<strong>{n(result.updatedTrainees)}</strong>
                      </div>
                      <div>
                        اشتراكات<strong>{n(result.createdSubscriptions ?? result.importedCount)}</strong>
                      </div>
                      <div>
                        دفعات<strong>{n(result.createdPayments)}</strong>
                      </div>
                      <div>
                        إجمالي المدفوع<strong>{n(result.totalPaid)} ج.م</strong>
                      </div>
                      <div>
                        إجمالي المتبقي<strong>{n(result.totalRemaining)} ج.م</strong>
                      </div>
                      {!!result.skipped && (
                        <div>
                          مكرر واتخطّى<strong>{n(result.skipped)}</strong>
                        </div>
                      )}
                    </div>

                    {result.errors && result.errors.length > 0 && (
                      <div className="import-warnings-box">
                        <p className="import-warnings-title">
                          صفوف ما اتسجلتش ({n(result.errors.length)}):
                        </p>
                        <ul className="import-warnings-list">
                          {result.errors.map((err, index) => (
                            <li key={index}>{err}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {result.warnings && result.warnings.length > 0 && (
                      <div className="import-warnings-box">
                        <p className="import-warnings-title">
                          ملاحظات ({n(result.warnings.length)}):
                        </p>
                        <ul className="import-warnings-list">
                          {result.warnings.map((w, index) => (
                            <li key={index}>{w}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Footer Buttons */}
                <div className="import-modal-footer">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={loading}
                    className="import-btn-secondary"
                  >
                    إغلاق
                  </button>
                  <button
                    type="submit"
                    disabled={!file || loading}
                    className="import-btn-primary"
                  >
                    {loading ? "جاري الاستيراد..." : "بدء الاستيراد"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ImportTraineesModal;
