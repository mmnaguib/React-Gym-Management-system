import axiosInstance from "./axiosInstance";

export interface PaymentRefundInfo {
    payment: {
        id: number
        date: string
        amount: number
        refundedAmount: number
        refundable: number
        paymentMethod: string | null
        subscriptionId: number
        traineeName: string
        planName: string
        startDate: string
        endDate: string
        subscriptionPrice: number
        subscriptionNetPaid: number
    }
    canRefund: boolean
    reason: string | null
}

export interface SaleRefundInfo {
    sale: {
        id: number
        date: string
        totalAmount: number
        paymentMethod: string
        staffName: string
        items: {
            id: number
            productId: number
            productName: string
            quantity: number
            refundedQuantity: number
            refundable: number
            unitPrice: number
        }[]
    }
    canRefund: boolean
    reason: string | null
}

const RefundServices = {
    getPaymentInfo: async (paymentId: number): Promise<PaymentRefundInfo> =>
        (await axiosInstance.get(`Refunds/payment/${paymentId}`)).data,
    refundPayment: async (
        paymentId: number,
        body: { amount: number; reason: string; paymentMethod?: string; cancelSubscription: boolean },
    ) => (await axiosInstance.post(`Refunds/payment/${paymentId}`, body)).data,

    getSaleInfo: async (saleId: number): Promise<SaleRefundInfo> =>
        (await axiosInstance.get(`Refunds/sale/${saleId}`)).data,
    refundSale: async (
        saleId: number,
        body: { items: { saleItemId: number; quantity: number }[]; reason: string; paymentMethod?: string; restock: boolean },
    ) => (await axiosInstance.post(`Refunds/sale/${saleId}`, body)).data,
};

export default RefundServices;
