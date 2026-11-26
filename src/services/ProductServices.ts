import axiosInstance from "./axiosInstance"

export interface IProduct {
    id: number
    name: string
    purchasePrice: number
    salePrice: number
    avaliableQuantity: number
    minStock: number
}

export interface ISaleItem {
    productId: number
    quantity: number
}

const ProductServices = {
    getAll: (): Promise<IProduct[]> => axiosInstance.get('/products').then((r) => r.data),
    create: (data: Omit<IProduct, 'id'>) => axiosInstance.post('/products', data).then((r) => r.data),
    update: (id: number, data: Omit<IProduct, 'id'>) => axiosInstance.put(`/products/${id}`, data).then((r) => r.data),
    sell: (items: ISaleItem[], paymentMethod = 'Cash', notes?: string) =>
        axiosInstance.post('/products/sell', { items, paymentMethod, notes }).then((r) => r.data),
    getSales: (from?: string, to?: string) =>
        axiosInstance.get('/products/sales', { params: { from, to } }).then((r) => r.data),
}

export default ProductServices