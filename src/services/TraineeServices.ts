import { AvailableCaptain, IntakeData, IntakeSubmit, MyProfileData } from "../utils/myProfileUtils";
import axiosInstance from "./axiosInstance";
export interface ICreateTraineeDto {
  firstName: string;
  lastName: string;
  phone?: string | null;
  gender: number;
  cardNumber?: string | null;
  birthDate: string; // ISO format (YYYY-MM-DD)
  address?: string | null;
  parentId?: number | null;
}
const TraineeServices = {
  getTrainees: async (params?: any) => {
    const res = await axiosInstance.get('trainees', { params });
    return res.data;
  },
  saveTainee: async (data: ICreateTraineeDto) => {
    const res = await axiosInstance.post('trainees', data);
    return res;

  },
  searchTrainees: async (q: string) => {
    const res = await axiosInstance.get('trainees/search', { params: { q } });
    return res.data;
  },
  // رقم الكارت اللي هيتولّد (للعرض في فورم التسجيل)
  getNextCardNumber: async (): Promise<string> => {
    const res = await axiosInstance.get('trainees/next-card-number')
    return res.data.cardNumber
  },
  // يدّي رقم كارت لعضو مالوش رقم
  assignCardNumber: async (id: number): Promise<string> => {
    const res = await axiosInstance.post(`trainees/${id}/card-number`)
    return res.data.cardNumber
  },
  // صورة العضو (ملف أو لقطة من الكاميرا)
  uploadPhoto: async (id: number, file: Blob): Promise<string> => {
    const form = new FormData()
    form.append('file', file, (file as File).name || 'photo.jpg')
    const res = await axiosInstance.post(`trainees/${id}/photo`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data.photoUrl
  },
  deletePhoto: async (id: number) => {
    await axiosInstance.delete(`trainees/${id}/photo`)
  },
  getTrainee: async (id: number) => {
    const res = await axiosInstance.get(`trainees/${id}`)
    return res.data
  },
  getMyProfile: async (): Promise<MyProfileData> => {
    const res = await axiosInstance.get('trainees/me')
    return res.data
  },
  getAvailableCaptains: async (): Promise<AvailableCaptain[]> => {
    const res = await axiosInstance.get('Trainees/available-captains')
    return res.data
  },
  chooseCaptain: async (captainId: number) => {
    const res = await axiosInstance.post(`trainees/me/choose-captain/${captainId}`)
    return res.data
  },
  getIntake: async (): Promise<IntakeData | null> => {
    const res = await axiosInstance.get('trainees/me/intake')
    return res.data
  },
  submitIntake: async (data: IntakeSubmit) => {
    const res = await axiosInstance.post('trainees/me/intake', data)
    return res.data
  },
  toggleExerciseComplete: async (exerciseId: number): Promise<{ completed: boolean }> => {
    const res = await axiosInstance.post(`trainees/me/exercises/${exerciseId}/complete`)
    return res.data
  },
}

export default TraineeServices