import axiosInstance from "./axiosInstance";

const AttendanceServices = {

    scanCard: async (cardNumber: string) => {
        const res = await axiosInstance.post('Attendances/scan', { cardNumber });
        return res.data;
    },

    manualCheckIn: async (traineeId: number) => {
        const res = await axiosInstance.post('Attendances/manual', { traineeId });
        return res.data;
    },

    getToday: async () => {
        const res = await axiosInstance.get('Attendances/today');
        return res.data;
    },

    cancel: async (id: number) => {
        const res = await axiosInstance.delete(`Attendances/${id}`);
        return res.data;
    },
    getTraineeAttendance: async (traineeId: number, year: number, month: number) => {
  const res = await axiosInstance.get(`Attendances/trainee/${traineeId}`, { params: { year, month } })
  return res.data
},
}

export default AttendanceServices