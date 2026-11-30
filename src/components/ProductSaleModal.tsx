import { useEffect, useMemo, useState } from "react";
import { toastWithReceipt } from "../utils/receiptToast";
import { toast } from "react-toastify";
import { Plus, Trash2, X } from "lucide-react";
import ProductServices, { IProduct } from "../services/ProductServices";
import { methodOptions } from "../utils/Paymentutils";
import "../assets/css/captain.css";
import "../assets/css/products.css";

interface Props {
  onClose: () => void;
  onDone?: () => void;
  // لو الصفحة محمّلة المنتجات أصلًا نستخدمها، وإلا المودال يحملها بنفسه
  products?: IProduct[];
}

interface CartLine {
  productId: number;
  name: string;
  salePrice: number;
  quantity: number;
  available: number;
}

const num = (n: number) => n.toLocaleString("ar-EG");

/** عملية بيع منتجات (من صفحة المنتجات أو من صفحة المدفوعات) */
const ProductSaleModal = ({ onClose, onDone, products: given }: Props) => {
  const [products, setProducts] = useState<IProduct[]>(given ?? []);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [pickProductId, setPickProductId] = useState<number | "">("");
  const [pickQty, setPickQty] = useState("1");
  const [method, setMethod] = useState("Cash");
  const [notes, setNotes] = useState("");
  const [selling, setSelling] = useState(false);

  useEffect(() => {
    if (given) return;
    ProductServices.getAll()
      .then(setProducts)
      .catch(() => toast.error("تعذر تحميل المنتجات"));
  }, [given]);

  const addToCart = () => {
    if (!pickProductId) return toast.error("اختار منتج");
    const qty = Number(pickQty);
    if (!qty || qty <= 0 || !Number.isInteger(qty))
      return toast.error("اكتب كمية صحيحة");

    const product = products.find((p) => p.id === pickProductId);
    if (!product) return;

    const already = cart.find((i) => i.productId === product.id)?.quantity ?? 0;
    if (already + qty > product.avaliableQuantity)
      return toast.error(
        `المتاح من ${product.name} ${num(product.avaliableQuantity)} بس`,
      );

    setCart((prev) =>
      prev.some((i) => i.productId === product.id)
        ? prev.map((i) =>
            i.productId === product.id
              ? { ...i, quantity: i.quantity + qty }
              : i,
          )
        : [
            ...prev,
            {
              productId: product.id,
              name: product.name,
              salePrice: product.salePrice,
              quantity: qty,
              available: product.avaliableQuantity,
            },
          ],
    );
    setPickProductId("");
    setPickQty("1");
  };

  const total = useMemo(
    () => cart.reduce((sum, i) => sum + i.salePrice * i.quantity, 0),
    [cart],
  );

  const confirm = async () => {
    if (cart.length === 0) return toast.error("أضف منتج واحد على الأقل");
    setSelling(true);
    try {
      const res = await ProductServices.sell(
        cart.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        method,
        notes.trim() || undefined,
      );
      toastWithReceipt(res.message ?? "تمت عملية البيع بنجاح", res.saleId, "sale");
      onDone?.();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "تعذر إتمام عملية البيع");
    } finally {
      setSelling(false);
    }
  };

  return (
    <div className="capModalOverlay" onClick={onClose}>
      <div
        className="capModal prodSellModal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="capModalHeader">
          <h3>عملية بيع منتجات</h3>
          <button type="button" onClick={onClose} aria-label="إغلاق">
            <X size={18} />
          </button>
        </div>

        <div className="prodPickRow">
          <select
            value={pickProductId}
            onChange={(e) => setPickProductId(Number(e.target.value) || "")}
          >
            <option value="">اختار منتج...</option>
            {products.map((p) => (
              <option
                key={p.id}
                value={p.id}
                disabled={p.avaliableQuantity <= 0}
              >
                {p.name} — متاح {num(p.avaliableQuantity)} (
                {num(p.salePrice)} ج.م)
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            step={1}
            className="prodQtyInput"
            value={pickQty}
            onChange={(e) => setPickQty(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addToCart()}
          />
          <button type="button" className="capAddBtn sm" onClick={addToCart}>
            <Plus size={16} />
            إضافة
          </button>
        </div>

        {cart.length === 0 ? (
          <p className="capEmpty" style={{ margin: "18px 0" }}>
            لسه مفيش منتجات مضافة للعملية
          </p>
        ) : (
          <div className="capTableWrap" style={{ marginTop: 14 }}>
            <table className="capTable">
              <thead>
                <tr>
                  <th>المنتج</th>
                  <th>الكمية</th>
                  <th>السعر</th>
                  <th>الإجمالي</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {cart.map((i) => (
                  <tr key={i.productId}>
                    <td className="capTableName">{i.name}</td>
                    <td className="capTableMuted">{num(i.quantity)}</td>
                    <td className="capTableMuted">{num(i.salePrice)} ج.م</td>
                    <td className="capTableName">
                      {num(i.salePrice * i.quantity)} ج.م
                    </td>
                    <td>
                      <button
                        type="button"
                        className="capIconBtn danger"
                        aria-label={`حذف ${i.name}`}
                        onClick={() =>
                          setCart((prev) =>
                            prev.filter((x) => x.productId !== i.productId),
                          )
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="prodMethodRow">
          <span className="prodMethodLabel">طريقة الدفع</span>
          <div className="prodMethodChips">
            {methodOptions.map((m) => (
              <button
                type="button"
                key={m.value}
                className={method === m.value ? "active" : ""}
                onClick={() => setMethod(m.value)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          className="prodNotesInput"
          placeholder="ملاحظة (اختياري) — مثلًا اسم العميل"
          value={notes}
          maxLength={200}
          onChange={(e) => setNotes(e.target.value)}
        />

        <div className="prodTotalRow">
          <span>الإجمالي</span>
          <strong>{num(total)} ج.م</strong>
        </div>

        <div className="capSaveRow">
          <button type="button" className="capSaveBtn" onClick={onClose}>
            إلغاء
          </button>
          <button
            type="button"
            className="capPublishBtn"
            disabled={selling || cart.length === 0}
            onClick={confirm}
          >
            {selling ? "جاري التنفيذ..." : `تأكيد البيع — ${num(total)} ج.م`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductSaleModal;
