export interface IUpdateSettingDto {
    gymName: string;
    gymAddress: string;
    gymPhone: string;
    primaryColor:string;
    subscriptionReminderDays: number
    gymAbout?: string;
    workingHours?: string;
    whatsAppNumber?: string;
    facebookUrl?: string;
    instagramUrl?: string;
}