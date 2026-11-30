import { FormEvent, useEffect, useMemo, useState } from "react";
import { canEdit } from "../utils/Auth";
import { toast } from "react-toastify";
import { Plus, Pencil, Package, ShoppingCart, X } from "lucide-react";
import ProductServices, { IProduct } from "../services/ProductServices";
import ProductSaleModal from "../components/ProductSaleModal";
import "../assets/css/captain.css";
import "../assets/css/machines.css";
import "../assets/css/products.css";

interface ProductForm {
  name: string;
  purchasePrice: string;
  salePrice: string;
  avaliableQuantity: string;
  minStock: string;
}

const emptyForm = (): ProductForm => ({
  name: "",
  purchasePrice: "",
  salePrice: "",
  avaliableQuantity: "0",
  minStock: "0",
});

const num = (n: number) => n.toLocaleString("ar-EG");

const Products = () => {
  // ViewOnly = بيع بس من غير إضافة/تعديل المنتجات
  const canManage = canEdit("Products");
  const [products, setProducts] = useState<IProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm());
  const [saving, setSaving] = useState(false);

  const [showSellModal, setShowSellModal] = useState(false);

  const load = () => {
    setLoading(true);
    ProductServices.getAll()
      .then(setProducts)
      .catch(() => toast.error("تعذر تحميل المنتجات"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm());
    setShowModal(true);
  };

  const openEditModal = (p: IProduct) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      purchasePrice: String(p.purchasePrice),
      salePrice: String(p.salePrice),
      avaliableQuantity: String(p.avaliableQuantity),
      minStock: String(p.minStock ?? 0),
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error("اكتب اسم المنتج");
    setSaving(true);
    try {
      const data = {
        name: form.name,
        purchasePrice: Number(form.purchasePrice),
        salePrice: Number(form.salePrice),
        avaliableQuantity: Number(form.avaliableQuantity),
        minStock: Number(form.minStock),
      };
      const res = editingId
        ? await ProductServices.update(editingId, data)
        : await ProductServices.create(data);
      toast.success(
        res.message ?? (editingId ? "تم تعديل المنتج" : "تم إضافة المنتج"),
      );
      setShowModal(false);
      load();
    } catch {
      toast.error("تعذر حفظ المنتج");
    } finally {
      setSaving(false);
    }
  };

  const openSellModal = () => setShowSellModal(true);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.name.toLowerCase().includes(q));
  }, [products, search]);

  const stats = useMemo(() => {
    const lowStock = products.filter(
      (p) => p.avaliableQuantity <= (p.minStock ?? 0),
    ).length;
    const stockValue = products.reduce(
      (sum, p) => sum + p.purchasePrice * p.avaliableQuantity,
      0,
    );
    return { total: products.length, lowStock, stockValue };
  }, [products]);

  return (
    <div className="capPage">
      <div className="capHeader">
        <div>
          <h1 className="capTitle">المنتجات والمخزون</h1>
          <p className="capSub">
            المنتجات المتاحة للبيع في الجيم ومتابعة الكميات
          </p>
        </div>
        <div className="salActions">
          <button
            type="button"
            className="capAddBtn outline"
            onClick={openSellModal}
          >
            <ShoppingCart size={18} />
            بيع
          </button>
          {canManage && (
          <button type="button" className="capAddBtn" onClick={openAddModal}>
            <Plus size={18} />
            إضافة منتج
          </button>
          )}
        </div>
      </div>

      <div className="capStatsRow">
        <div className="capStatCard">
          <span className="capStatLabel">عدد المنتجات</span>
          <span className="capStatNum">{num(stats.total)}</span>
        </div>
        <div className="capStatCard">
          <span className="capStatLabel">منتجات قاربت على النفاد</span>
          <span className="capStatNum warn">{num(stats.lowStock)}</span>
        </div>
        <div className="capStatCard">
          <span className="capStatLabel">قيمة المخزون الحالي</span>
          <span className="capStatNum">{num(stats.stockValue)} ج.م</span>
        </div>
      </div>

      <div className="capFiltersRow">
        <input
          type="text"
          placeholder="بحث باسم المنتج..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <p className="capEmpty">جاري التحميل...</p>
      ) : rows.length === 0 ? (
        <div className="capEmptyCard">
          <Package size={28} />
          <p className="capEmpty">مفيش منتجات مطابقة</p>
        </div>
      ) : (
        <div className="capTableWrap">
          <table className="capTable">
            <thead>
              <tr>
                <th>اسم المنتج</th>
                <th>سعر الشراء</th>
                <th>سعر البيع</th>
                <th>الكمية المتاحة</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const low = p.avaliableQuantity <= (p.minStock ?? 0);
                return (
                  <tr key={p.id}>
                    <td className="capTableName">{p.name}</td>
                    <td className="capTableMuted">
                      {num(p.purchasePrice)} ج.م
                    </td>
                    <td className="capTableName">{num(p.salePrice)} ج.م</td>
                    <td>
                      <span className={`capPill ${low ? "danger" : "ok"}`}>
                        {num(p.avaliableQuantity)} {low && "— قارب على النفاد"}
                      </span>
                    </td>
                    <td>
                      {canManage && (
                      <button
                        type="button"
                        className="capIconBtn"
                        onClick={() => openEditModal(p)}
                      >
                        <Pencil size={16} />
                      </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* مودال إضافة / تعديل منتج */}
      {showModal && (
        <div className="capModalOverlay" onClick={() => setShowModal(false)}>
          <form
            className="capModal machModal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
          >
            <div className="capModalHeader">
              <h3>{editingId ? "تعديل منتج" : "منتج جديد"}</h3>
              <button type="button" onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="machFormBody">
              <label className="machLabel">
                اسم المنتج
                <input
                  value={form.name}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, name: e.target.value }))
                  }
                />
              </label>

              <div className="machRow2">
                <label className="machLabel">
                  سعر الشراء
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.purchasePrice}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, purchasePrice: e.target.value }))
                    }
                  />
                </label>
                <label className="machLabel">
                  سعر البيع
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.salePrice}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, salePrice: e.target.value }))
                    }
                  />
                </label>
              </div>

              <div className="machRow2">
                <label className="machLabel">
                  الكمية المتاحة
                  <input
                    type="number"
                    min={0}
                    value={form.avaliableQuantity}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        avaliableQuantity: e.target.value,
                      }))
                    }
                  />
                </label>
                <label className="machLabel">
                  حد التنبيه (الحد الأدنى)
                  <input
                    type="number"
                    min={0}
                    value={form.minStock}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, minStock: e.target.value }))
                    }
                  />
                </label>
              </div>
            </div>

            <div className="capSaveRow">
              <button type="submit" className="capPublishBtn" disabled={saving}>
                {saving ? "جاري الحفظ..." : "حفظ"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* مودال البيع (مشترك مع صفحة المدفوعات) */}
      {showSellModal && (
        <ProductSaleModal
          products={products}
          onClose={() => setShowSellModal(false)}
          onDone={load}
        />
      )}
    </div>
  );
};

export default Products;
