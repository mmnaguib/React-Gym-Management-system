import { FormEvent, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { X, Plus, Minus, Banknote, Eye, Check } from "lucide-react";
import SalaryServices, {
  Adjustment,
  Employee,
  Salary,
} from "../services/SalaryServeice";
import "../assets/css/captain.css";
import "../assets/css/salary.css";

const SalaryManagement = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7),
  );

  const [loading, setLoading] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(
    null,
  );

  const [adjustments, setAdjustments] = useState<Adjustment[]>([]);
  const [salary, setSalary] = useState<Salary | null>(null);

  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  const [adjustmentType, setAdjustmentType] = useState("Bouns");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");

  const [actionLoading, setActionLoading] = useState(false);

  const monthDate = `${selectedMonth}-01`;

  const formatMoney = (value: number) =>
    new Intl.NumberFormat("ar-EG", {
      style: "currency",
      currency: "EGP",
      maximumFractionDigits: 2,
    }).format(value || 0);

  const formatMonth = (month: string) => {
    const [year, m] = month.split("-");
    return `${m}/${year}`;
  };

  const loadEmployees = async () => {
    try {
      setLoading(true);
      const data = await SalaryServices.getStaffWithSalary();
      setEmployees(data);
    } catch (error) {
      console.error(error);
      toast.error("حدث خطأ أثناء تحميل الموظفين");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadEmployeeDetails = async (employee: Employee) => {
    try {
      setSelectedEmployee(employee);
      setShowDetailsModal(true);
      setSalary(null);

      const [adjustmentsData, salaryData] = await Promise.all([
        SalaryServices.getAdjustments(employee.id, monthDate),
        SalaryServices.calculateSalary(employee.id, monthDate),
      ]);

      setAdjustments(adjustmentsData);
      setSalary(salaryData);
    } catch (error) {
      console.error(error);
      toast.error("حدث خطأ أثناء تحميل تفاصيل الراتب");
    }
  };

  const openAdjustmentModal = (employee: Employee, type: string) => {
    setSelectedEmployee(employee);
    setAdjustmentType(type);
    setAmount("");
    setReason("");
    setShowAdjustmentModal(true);
  };

  const handleAddAdjustment = async (e: FormEvent) => {
    e.preventDefault();

    if (!selectedEmployee || !amount || Number(amount) <= 0 || !reason.trim()) {
      toast.error("من فضلك أدخل المبلغ والسبب بشكل صحيح");
      return;
    }

    try {
      setActionLoading(true);

      await SalaryServices.addAdjustment({
        employeeId: selectedEmployee.id,
        type: adjustmentType,
        amount: Number(amount),
        reason: reason.trim(),
        month: monthDate,
      });

      setShowAdjustmentModal(false);
      setAmount("");
      setReason("");

      toast.success("تمت إضافة التعديل بنجاح");

      if (showDetailsModal) {
        await loadEmployeeDetails(selectedEmployee);
      }
    } catch (error) {
      console.error(error);
      toast.error("حدث خطأ أثناء إضافة التعديل");
    } finally {
      setActionLoading(false);
    }
  };

  const handlePaySalary = async (employee: Employee) => {
    const confirmed = window.confirm(
      `هل أنت متأكد من صرف راتب ${employee.fullName} لشهر ${formatMonth(selectedMonth)}؟`,
    );
    if (!confirmed) return;

    try {
      setActionLoading(true);
      await SalaryServices.paySalary(employee.id, monthDate);
      toast.success("تم صرف الراتب بنجاح وإضافته إلى المصروفات");

      if (showDetailsModal) setShowDetailsModal(false);
      await loadEmployees();
    } catch (error: any) {
      console.error(error);
      toast.error(error?.response?.data?.message || "حدث خطأ أثناء صرف الراتب");
    } finally {
      setActionLoading(false);
    }
  };

  const getAdjustmentType = (type: string) => {
    if (type === "Bouns" || type === "Bonus" || type === "0") return "مكافأة";
    return "خصم";
  };

  const totalBasic = employees.reduce((sum, emp) => sum + emp.basicSalary, 0);

  return (
    <div className="capPage">
      <div className="capHeader">
        <div>
          <h1 className="capTitle">إدارة رواتب الموظفين</h1>
          <p className="capSub">إدارة الرواتب والمكافآت والخصومات</p>
        </div>
        <label className="salMonthPicker">
          الشهر
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          />
        </label>
      </div>

      <div className="capStatsRow">
        <div className="capStatCard">
          <span className="capStatLabel">عدد الموظفين</span>
          <span className="capStatNum">
            {employees.length.toLocaleString("ar-EG")}
          </span>
        </div>
        <div className="capStatCard">
          <span className="capStatLabel">إجمالي الرواتب الأساسية</span>
          <span className="capStatNum">{formatMoney(totalBasic)}</span>
        </div>
        <div className="capStatCard">
          <span className="capStatLabel">الشهر الحالي</span>
          <span className="capStatNum">{formatMonth(selectedMonth)}</span>
        </div>
      </div>

      {loading ? (
        <p className="capEmpty">جاري التحميل...</p>
      ) : employees.length === 0 ? (
        <div className="capEmptyCard">
          <Banknote size={28} />
          <p className="capEmpty">لا يوجد موظفين</p>
        </div>
      ) : (
        <div className="capTableWrap">
          <table className="capTable">
            <thead>
              <tr>
                <th>الموظف</th>
                <th>الوظيفة</th>
                <th>الراتب الأساسي</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp.id}>
                  <td className="capTableName">{emp.fullName}</td>
                  <td className="capTableMuted">{emp.type}</td>
                  <td className="capTableName">
                    {formatMoney(emp.basicSalary)}
                  </td>
                  <td style={{ width: "100px", display: "flex", gap: "10px" }}>
                    <button
                      type="button"
                      className="salIconBtn"
                      onClick={() => loadEmployeeDetails(emp)}
                      title="تفاصيل الراتب"
                    >
                      <Eye size={14} />
                    </button>
                    <button
                      type="button"
                      className="salIconBtn bonus"
                      title="إضافة مكافأة"
                      onClick={() => openAdjustmentModal(emp, "Bouns")}
                    >
                      <Plus size={14} />
                    </button>
                    <button
                      type="button"
                      className="salIconBtn deduct"
                      title="إضافة خصم"
                      onClick={() => openAdjustmentModal(emp, "Discount")}
                    >
                      <Minus size={14} />
                    </button>
                    <button
                      type="button"
                      className="salIconBtn"
                      onClick={() => handlePaySalary(emp)}
                      title="صرف الراتب"
                    >
                      <Check size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* مودال إضافة مكافأة / خصم */}
      {showAdjustmentModal && selectedEmployee && (
        <div
          className="capModalOverlay"
          onClick={() => setShowAdjustmentModal(false)}
        >
          <form
            className="capModal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAddAdjustment}
          >
            <div className="capModalHeader">
              <h3>
                {adjustmentType === "Bouns" ? "إضافة مكافأة" : "إضافة خصم"}
              </h3>
              <button
                type="button"
                onClick={() => setShowAdjustmentModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="machFormBody">
              <p className="salEmployeeName">
                الموظف: <strong>{selectedEmployee.fullName}</strong>
              </p>

              <label className="machLabel">
                الشهر
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                />
              </label>

              <label className="machLabel">
                المبلغ
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </label>

              <label className="machLabel">
                السبب
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                />
              </label>
            </div>

            <div className="capSaveRow">
              <button
                type="button"
                className="capSaveBtn"
                onClick={() => setShowAdjustmentModal(false)}
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="capPublishBtn"
                disabled={actionLoading}
              >
                {actionLoading ? "جاري الحفظ..." : "حفظ"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* مودال تفاصيل الراتب */}
      {showDetailsModal && selectedEmployee && (
        <div
          className="capModalOverlay"
          onClick={() => setShowDetailsModal(false)}
        >
          <div
            className="capModal salDetailsModal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="capModalHeader">
              <h3>تفاصيل راتب {selectedEmployee.fullName}</h3>
              <button type="button" onClick={() => setShowDetailsModal(false)}>
                <X size={18} />
              </button>
            </div>

            {!salary ? (
              <p className="capEmpty">جاري تحميل البيانات...</p>
            ) : (
              <>
                <div className="capProfileStats" style={{ marginBottom: 18 }}>
                  <div className="capProfileStat">
                    <span className="capStatLabel">الراتب الأساسي</span>
                    <span className="capStatNum">
                      {formatMoney(salary.basicSalary)}
                    </span>
                  </div>
                  <div className="capProfileStat">
                    <span className="capStatLabel">صافي الراتب</span>
                    <span className="capStatNum">
                      {formatMoney(salary.netSalary)}
                    </span>
                  </div>
                </div>

                <h3 className="salSectionTitle">سجل المكافآت والخصومات</h3>

                {adjustments.length === 0 ? (
                  <p className="capEmpty">
                    لا توجد مكافآت أو خصومات لهذا الشهر
                  </p>
                ) : (
                  <div className="capTableWrap" style={{ marginBottom: 16 }}>
                    <table className="capTable">
                      <thead>
                        <tr>
                          <th>النوع</th>
                          <th>السبب</th>
                          <th>المبلغ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {adjustments.map((item) => (
                          <tr key={item.id}>
                            <td>
                              <span
                                className={`capPill ${getAdjustmentType(item.type) === "مكافأة" ? "ok" : "danger"}`}
                              >
                                {getAdjustmentType(item.type)}
                              </span>
                            </td>
                            <td className="capTableMuted">{item.reason}</td>
                            <td className="capTableName">
                              {formatMoney(item.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="salSummary">
                  <div className="salSummaryRow">
                    <span>إجمالي المكافآت</span>
                    <strong className="salPlus">
                      + {formatMoney(salary.totalBonuses)}
                    </strong>
                  </div>
                  <div className="salSummaryRow">
                    <span>إجمالي الخصومات</span>
                    <strong className="salMinus">
                      - {formatMoney(salary.totalDeductions)}
                    </strong>
                  </div>
                  <div className="salSummaryRow total">
                    <strong>صافي الراتب</strong>
                    <strong>{formatMoney(salary.netSalary)}</strong>
                  </div>
                </div>
              </>
            )}

            <div className="capSaveRow">
              <button
                type="button"
                className="capSaveBtn"
                onClick={() => setShowDetailsModal(false)}
              >
                إغلاق
              </button>
              <button
                type="button"
                className="capPublishBtn"
                disabled={actionLoading || !salary}
                onClick={() => handlePaySalary(selectedEmployee)}
              >
                {actionLoading ? "جاري الصرف..." : "صرف الراتب"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalaryManagement;
