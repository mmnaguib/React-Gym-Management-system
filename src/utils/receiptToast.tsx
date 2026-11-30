import { toast } from "react-toastify";
import { printPaymentReceipt, printSaleReceipt } from "./receiptUtils";

// رسالة نجاح فيها زرار "اطبع الإيصال" — بعد أي عملية فيها فلوس
export const toastWithReceipt = (
  message: string,
  id: number | null | undefined,
  kind: "payment" | "sale" = "payment",
) => {
  if (!id) {
    toast.success(message);
    return;
  }
  toast.success(
    <div>
      <div>{message}</div>
      <button
        type="button"
        onClick={() =>
          kind === "sale" ? printSaleReceipt(id) : printPaymentReceipt(id)
        }
        style={{
          marginTop: 6,
          border: "1px solid currentColor",
          background: "transparent",
          color: "inherit",
          borderRadius: 6,
          padding: "3px 10px",
          cursor: "pointer",
          fontWeight: 700,
        }}
      >
        🧾 اطبع إيصال الاستلام
      </button>
    </div>,
    { autoClose: 9000 },
  );
};
