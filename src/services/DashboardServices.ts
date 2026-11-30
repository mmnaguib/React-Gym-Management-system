import axiosInstance from "./axiosInstance";
import { RenewalRow } from "./Subscrioption";
import { SourceTotal } from "../utils/revenueUtils";

export interface DashboardSummary {
  reminderDays: number;
  todayAttendance: number;
  activeMembers: number;
  expiringSoonCount: number;
  expiredCount: number;
  newTraineesThisMonth: number;
  monthRevenue: number;
  monthBySource: SourceTotal[];
  prevMonthToDateRevenue: number;
  // null لو الشهر اللي فات مفيهوش إيراد
  revenueGrowth: number | null;
  lowStockCount: number;
  // null لو المستخدم ملوش صلاحية يشوف المصروفات/التقارير
  monthExpenses: number | null;
  netProfit: number | null;
  expiring: RenewalRow[];
  staffCounts: number;
  captainCounts: number;
  // ===== مؤشرات المقارنة (% — null لو مفيش أساس للمقارنة) =====
  attendanceLastWeek: number;
  attendanceGrowth: number | null;
  activeMembersMonthAgo: number;
  activeMembersGrowth: number | null;
  newTraineesPrev: number;
  newTraineesGrowth: number | null;
  todayRevenue: number;
  yesterdayRevenue: number;
  todayRevenueGrowth: number | null;
  prevMonthExpenses: number | null;
  expensesGrowth: number | null;
  prevNetProfit: number | null;
  netProfitGrowth: number | null;
}

const DashboardServices = {
  getSummary: async (): Promise<DashboardSummary> => {
    const res = await axiosInstance.get("dashboard");
    return res.data;
  },
};

export default DashboardServices;
